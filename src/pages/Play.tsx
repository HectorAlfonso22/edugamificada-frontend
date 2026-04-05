import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import type { InputChangeEventDetail } from "@ionic/core";

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonIcon,
  IonSpinner,
  IonText,
  IonToast,
  IonInput,
  IonSkeletonText,
} from "@ionic/react";
import { checkmarkDoneOutline, refreshOutline, arrowBackOutline } from "ionicons/icons";
import { useHistory, useLocation } from "react-router-dom";
import {
  api,
  getDailyProgress,
  getProgress,
  DailyProgress,
} from "../lib/api";
import ProgressBar from "../components/ProgressBar"; 
import StudentMenu from "../components/StudentMenu";
import { useSession } from "../store/session";

type Subject = "matematica" | "castellano";

type RawItem = {
  id: number | string;
  subject?: Subject;
  unit_key?: unknown;
  unit_name?: unknown;
  evaluation_mode?: unknown;
  accepted_answers?: unknown;
  rubric?: unknown;
  prompt?: unknown;
  stem?: unknown;
  enunciado?: unknown;
  question?: unknown;
  options?: unknown;
  correct_answer?: unknown;
  answer?: unknown;
  solution?: unknown;
  correct?: unknown;
  correctOption?: unknown;
  [key: string]: unknown;
};

type Item = {
  id: number;
  subject: Subject;
  stem: string;
  options: string[];
  correctAnswer: string;
  unitKey?: string;
  unitName?: string;
  evaluationMode?: string;
  acceptedAnswers?: string[];
  rubric?: string;
  reason?: string;
};

function getSubjectFromLocation(search: string): Subject {
  try {
    const params = new URLSearchParams(search);
    const s = params.get("subject");
    if (s === "castellano") return "castellano";
    if (s === "matematica") return "matematica";
  } catch (e) {
    // ignorar y usar default
  }
  // valor por defecto
  return "matematica";
}

/**
 * Normaliza el item tal como viene del backend a un formato fijo
 * que el frontend pueda usar sin problemas.
 */
function normalizeItem(raw: RawItem): Item {
  const stemSource =
    raw.prompt ||
    raw.stem ||
    raw.enunciado ||
    raw.question ||
    "Ejercicio";
  const stem = typeof stemSource === "string" ? stemSource : "Ejercicio";

  let opts: string[] = [];
  const rawOptions = raw.options;
  if (Array.isArray(rawOptions)) {
    opts = rawOptions.map((o) => String(o ?? ""));
  } else if (typeof rawOptions === "string") {
    try {
      const parsed = JSON.parse(rawOptions);
      if (Array.isArray(parsed)) {
        opts = parsed.map((o) => String(o ?? ""));
      }
    } catch {
      opts = [];
    }
  }

  const correctSource =
    raw.correct_answer ??
    raw.answer ??
    raw.solution ??
    raw.correct ??
    raw.correctOption ??
    "";
  const correctValue =
    typeof correctSource === "string" || typeof correctSource === "number"
      ? String(correctSource)
      : "";

  return {
    id: Number(raw.id),
    subject: raw.subject || "matematica",
    stem,
    options: opts,
    correctAnswer: correctValue,
    unitKey: typeof raw.unit_key === "string" ? raw.unit_key : undefined,
    unitName: typeof raw.unit_name === "string" ? raw.unit_name : undefined,
    evaluationMode: typeof raw.evaluation_mode === "string" ? raw.evaluation_mode : undefined,
    acceptedAnswers: Array.isArray(raw.accepted_answers)
      ? raw.accepted_answers.map((value) => String(value ?? ""))
      : [],
    rubric: typeof raw.rubric === "string" ? raw.rubric : undefined,
  };
}

/**
 * Compara la opción elegida con la correcta.
 * Se hace comparación texto y numérica, ignorando mayúsculas/minúsculas.
 */
const Play: React.FC = () => {
  const location = useLocation();
  const history = useHistory();
  const { hydrate, hydrated, user } = useSession();
  const subject = getSubjectFromLocation(location.search);


  const [items, setItems] = useState<Item[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [loadingItems, setLoadingItems] = useState(false);
  const [feedback, setFeedback] = useState<null | { ok: boolean; msg: string }>(
    null
  );
  const [awaitingNext, setAwaitingNext] = useState(false);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const loadingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const nextTimeoutRef = useRef<number | null>(null);

  // 🔹 Estados para la barra de progreso / gamificación
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [mode, setMode] = useState<"adaptive" | "random">("adaptive");
  const [daily, setDaily] = useState<DailyProgress | null>(null);
  const [toast, setToast] = useState<{ open: boolean; message: string }>({
    open: false,
    message: "",
  });
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && (!user || user.role !== "student")) {
      history.replace("/login");
    }
  }, [hydrated, user, history]);

  const current = items[currentIndex] || null;
  const multiplier = currentStreak >= 5 ? 1.25 : currentStreak >= 3 ? 1.1 : 1;

  const loadItems = useCallback(async () => {
    if (!hydrated || !user || user.role !== "student") return;
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoadingItems(true);
    setFeedback(null);
    setSelectedOption("");
    setStartTime(Date.now());

    try {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const res = await api.get("/next-items", {
        params: {
          student_id: user.id,
          subject,
          k: 5,
          mode,
        },
        signal: controller.signal,
      });

      const raw = Array.isArray(res.data) ? res.data : res.data.items ?? [];
      const normalized: Item[] = raw.map((r: RawItem) => normalizeItem(r));

      setItems(normalized);
      setCurrentIndex(0);

      if (Array.isArray(res.data) && res.data.length === 0) {
        setToast({
          open: true,
          message:
            "No se pudieron cargar ejercicios. Intenta nuevamente o prueba cambiando de materia.",
        });
      } else if (res.data?.error) {
        setToast({
          open: true,
          message: `Error: ${res.data.error}`,
        });
      }
    } catch (err: unknown) {
      type AxiosResponseLike = { data?: { detail?: string } };
      type AxiosErrorLike = {
        response?: AxiosResponseLike;
        message?: string;
        name?: string;
      };
      const maybeAxiosError = err as AxiosErrorLike;
      if (axios.isCancel(err)) {
        // petición cancelada por el usuario (cambio de materia / recarga)
        return;
      }

      const msg =
        maybeAxiosError?.response?.data?.detail ||
        maybeAxiosError?.message ||
        "Error al cargar ejercicios";
      setToast({ open: true, message: msg });
      setItems([]);
    } finally {
      setLoadingItems(false);
      loadingRef.current = false;
      abortControllerRef.current = null;
    }
  }, [hydrated, user, subject, mode]);

  const loadProgress = useCallback(async () => {
    if (!hydrated || !user || user.role !== "student") return;
    try {
      const progress = await getProgress(user.id, subject);
      setXp(progress.xp);
      setLevel(progress.level);
      setTotalAnswered(progress.total_attempts);
      setTotalCorrect(progress.correct_attempts);
      setCurrentStreak(progress.current_streak);
      setBestStreak(progress.best_streak);
    } catch {
      // ignorar, no hay progreso guardado aún
    }
  }, [hydrated, user, subject]);

  useEffect(() => {
    if (!hydrated || !user || user.role !== "student") {
      return;
    }
    getDailyProgress(user.id, subject)
      .then((res) => setDaily(res))
      .catch(() => setDaily(null));
    loadProgress();
    loadItems();

    return () => {
      // aseguramos cancelar transiciones pendientes al salir
      if (nextTimeoutRef.current) {
        window.clearTimeout(nextTimeoutRef.current);
        nextTimeoutRef.current = null;
      }
    };
  }, [hydrated, user, user?.role, subject, loadItems, loadProgress]);

  const clearNextTimeout = () => {
    if (nextTimeoutRef.current) {
      window.clearTimeout(nextTimeoutRef.current);
      nextTimeoutRef.current = null;
    }
  };

  const advanceToNext = () => {
    clearNextTimeout();
    const nextIndex = currentIndex + 1;
    if (nextIndex < items.length) {
      setCurrentIndex(nextIndex);
      setSelectedOption("");
      setFeedback(null);
      setStartTime(Date.now());
      setAwaitingNext(false);
    } else {
      setAwaitingNext(false);
      loadItems();
    }
  };

  async function handleAnswer() {
    if (!current || !selectedOption || !user || loading || awaitingNext) return;

    const timeMs = Date.now() - startTime;

    setLoading(true);
    setFeedback(null);
    setAwaitingNext(false);
    clearNextTimeout();

    // 🔹 Dejamos que el servidor gestione XP, nivel y racha.
    // Esto asegura que no se pierda al recargar o cambiar de sección.

    try {
      const { data } = await api.post("/attempts", {
        item_id: current.id,
        subject: current.subject || subject,
        unit_key: current.unitKey,
        response: selectedOption,
        time_ms: timeMs,
        hints_used: 0,
        prompt: current.stem,
        correct_answer: current.correctAnswer,
        options: current.options,
        evaluation_mode: current.evaluationMode,
        accepted_answers: current.acceptedAnswers,
        rubric: current.rubric,
      });
      const isCorrect = Boolean((data as { is_correct?: boolean }).is_correct);

      const prog = data?.progress;
      if (prog) {
        setXp(prog.xp ?? 0);
        setLevel(prog.level ?? 1);
        setTotalAnswered(prog.total_attempts ?? 0);
        setTotalCorrect(prog.correct_attempts ?? 0);
        setCurrentStreak(prog.current_streak ?? 0);
        setBestStreak(prog.best_streak ?? 0);
      }

      const unlocked = (data?.achievements_unlocked as { title: string }[] | undefined) || [];
      const unitProgress = data?.unit_progress as
        | { unit_name?: string; previous_p_mastery?: number; p_mastery?: number }
        | undefined;
      const milestone =
        isCorrect && unitProgress
          ? [0.5, 0.8, 0.999].find((threshold) => {
              const previous = Number(unitProgress.previous_p_mastery ?? 0);
              const currentValue = Number(unitProgress.p_mastery ?? 0);
              return previous < threshold && currentValue >= threshold;
            })
          : undefined;
      const toastMessages: string[] = [];
      if (milestone) {
        const label =
          milestone >= 0.999 ? "100%" : milestone >= 0.8 ? "80%" : "50%";
        toastMessages.push(
          `${unitProgress?.unit_name || "Esta unidad"} llegó al ${label} de dominio`
        );
      }
      if (unlocked.length) {
        toastMessages.push(`Nuevo logro: ${unlocked.map((a) => a.title).join(", ")}`);
      }
      if (toastMessages.length) {
        setToast({
          open: true,
          message: toastMessages.join(" · "),
        });
      }

      getDailyProgress(user.id, subject)
        .then((res) => setDaily(res))
        .catch(() => setDaily(null));

      // Siempre mostramos la respuesta correcta, acierte o no
      const serverFeedback = (data as { feedback?: string }).feedback;
      setFeedback({
        ok: isCorrect,
        msg: isCorrect
          ? `¡Correcto! 🎉 La respuesta era: ${current.correctAnswer}`
          : serverFeedback
          ? serverFeedback
          : `Incorrecto. La respuesta correcta es: ${current.correctAnswer}`,
      });

      setAwaitingNext(true);
      if (isCorrect) {
        nextTimeoutRef.current = window.setTimeout(() => {
          advanceToNext();
        }, 1400);
      }
    } catch (_err) {
      setFeedback({
        ok: false,
        msg: "Ocurrió un error al guardar tu respuesta. Intenta de nuevo.",
      });
    } finally {
      setLoading(false);
    }
  }

  const accuracy =
    totalAnswered > 0
      ? Math.round((totalCorrect / totalAnswered) * 100)
      : 0;

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>
            {subject === "matematica" ? "Matemática" : "Castellano"} - Juego
          </IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="app-background">
        {!hydrated || !user || user.role !== "student" ? (
          <div className="auth-layout">
            <IonSpinner />
            <p>Preparando tu sesión...</p>
          </div>
        ) : (
          <div className="app-shell question-layout">
            <StudentMenu />
            <ProgressBar
              xp={xp}
              level={level}
              accuracy={accuracy}
              currentStreak={currentStreak}
              bestStreak={bestStreak}
            />

            {daily && (
              <div className="daily-goal-card">
                <div className="daily-goal-header">
                  <p className="eyebrow">Meta diaria</p>
                  <span className="stat-pill">Racha: {daily.streak_days} días</span>
                </div>

                <div className="daily-goal-body">
                  <strong>
                    {daily.attempts_today}/{daily.goal} ejercicios
                  </strong>
                  <span className="stat-pill">Multiplicador: x{multiplier.toFixed(2)}</span>
                </div>

                <div className="daily-goal-bar">
                  <div
                    className="daily-goal-bar-fill"
                    style={{
                      width: `${Math.min(
                        (daily.attempts_today / daily.goal) * 100,
                        100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {loadingItems && (
              <div className="question-card">
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <IonSkeletonText animated style={{ width: 160, height: 20 }} />
                  <IonSkeletonText animated style={{ width: 100, height: 20 }} />
                </div>
                <div style={{ marginTop: 18 }}>
                  <IonSkeletonText animated style={{ width: "100%", height: 18 }} />
                  <IonSkeletonText animated style={{ width: "100%", height: 18, marginTop: 10 }} />
                  <IonSkeletonText animated style={{ width: "70%", height: 18, marginTop: 10 }} />
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: 12,
                    flexWrap: "wrap",
                    marginTop: 20,
                  }}
                >
                  <IonSkeletonText animated style={{ width: 120, height: 44 }} />
                  <IonSkeletonText animated style={{ width: 120, height: 44 }} />
                </div>
              </div>
            )}

            {!loadingItems && !current && (
              <div className="question-card">
                <IonText>No hay ejercicios disponibles ahora mismo.</IonText>
                <br />
                <IonButton onClick={loadItems}>Recargar</IonButton>
              </div>
            )}

            {!loadingItems && current && (
              <div className="question-card">
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span className="question-card__subject">
                    {current.subject === "matematica" ? "Matemática" : "Castellano"}
                  </span>
                  {current.unitName && (
                    <span className="reason-chip">{current.unitName}</span>
                  )}
                  {current.reason && (
                    <span className="reason-chip">
                      {current.reason === "refuerzo" && "Refuerzo"}
                      {current.reason === "aleatorio" && "Aleatorio"}
                      {current.reason === "custom" && "Docente"}
                      {!["refuerzo", "aleatorio", "custom"].includes(current.reason || "")
                        && current.reason}
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                  <IonButton
                    size="small"
                    fill={mode === "adaptive" ? "solid" : "outline"}
                    onClick={() => setMode("adaptive")}
                  >
                    Adaptativo
                  </IonButton>
                  <IonButton
                    size="small"
                    fill={mode === "random" ? "solid" : "outline"}
                    onClick={() => setMode("random")}
                  >
                    Aleatorio
                  </IonButton>
                </div>
                {typeof current.id === "number" && current.id > 0 ? (
                  <h2>Ejercicio #{current.id}</h2>
                ) : (
                  <h2>Ejercicio</h2>
                )}
                <p style={{ fontSize: 18, lineHeight: 1.5 }}>{current.stem}</p>

                {current.options.length === 0 ? (
                  <div style={{ marginTop: 16 }}>
                    <IonInput
                      placeholder="Escribe tu respuesta"
                      value={selectedOption}
                      onIonInput={(e: CustomEvent<InputChangeEventDetail>) =>
                        setSelectedOption(e.detail.value ?? "")
                      }
                    />
                  </div>
                ) : (
                  <div className="option-grid">
                    {current.options.map((opt) => (
                      <button
                        key={opt}
                        className={`option-button ${
                          selectedOption === opt ? "is-selected" : ""
                        }`}
                        onClick={() => setSelectedOption(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: 20, display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <IonButton
                    onClick={handleAnswer}
                    disabled={loading || loadingItems || !selectedOption || awaitingNext}
                  >
                    {loading ? (
                      <IonSpinner />
                    ) : (
                      <>
                        <IonIcon icon={checkmarkDoneOutline} slot="start" />
                        Comprobar
                      </>
                    )}
                  </IonButton>
                  <IonButton
                    color="medium"
                    fill="outline"
                    onClick={async () => {
                      await loadItems();
                    }}
                  >
                    <IonIcon icon={refreshOutline} slot="start" />
                    Cambiar ejercicios
                  </IonButton>
                </div>

                {feedback && (
                  <div
                    className={`feedback-banner ${
                      feedback.ok ? "success" : "error"
                    }`}
                  >
                    {feedback.msg}
                    {awaitingNext && (
                      <div style={{ marginTop: 10 }}>
                        <IonButton size="small" onClick={advanceToNext}>
                          Siguiente pregunta
                        </IonButton>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <IonButton
              expand="block"
              fill="outline"
              color="medium"
              onClick={() => history.push("/")}
            >
              <IonIcon icon={arrowBackOutline} slot="start" />
              Volver al inicio
            </IonButton>
          </div>
        )}
      </IonContent>
      <IonToast
        isOpen={toast.open}
        message={toast.message}
        duration={2000}
        color="success"
        onDidDismiss={() => setToast({ open: false, message: "" })}
      />
    </IonPage>
  );
};

export default Play;


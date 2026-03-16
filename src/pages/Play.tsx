import React, { useCallback, useEffect, useRef, useState } from "react";
import type { InputChangeEventDetail } from "@ionic/core";

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonSpinner,
  IonText,
  IonToast,
  IonInput,
} from "@ionic/react";
import { useHistory, useLocation } from "react-router-dom";
import { api, getDailyProgress, DailyProgress } from "../lib/api";
import ProgressBar from "../components/ProgressBar"; 
import { useSession } from "../store/session";

type Subject = "matematica" | "castellano";

type RawItem = {
  id: number | string;
  subject?: Subject;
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
  };
}

/**
 * Compara la opción elegida con la correcta.
 * Se hace comparación texto y numérica, ignorando mayúsculas/minúsculas.
 */
function checkIsCorrect(item: Item, chosen: string): boolean {
  if (!chosen) return false;

  const given = chosen.trim().toLowerCase();
  const correct = item.correctAnswer.trim().toLowerCase();

  const givenNum = Number(given);
  const correctNum = Number(correct);

  if (!Number.isNaN(givenNum) && !Number.isNaN(correctNum)) {
    return givenNum === correctNum;
  }

  return given === correct;
}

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
  const [startTime, setStartTime] = useState<number>(Date.now());
  const loadingRef = useRef(false);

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
      const res = await api.get("/next-items", {
        params: {
          student_id: user.id,
          subject,
          k: 5,
          mode,
        },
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
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Error al cargar ejercicios";
      setToast({ open: true, message: msg });
      setItems([]);
    } finally {
      setLoadingItems(false);
      loadingRef.current = false;
    }
  }, [hydrated, user, subject, mode]);

  useEffect(() => {
    if (!hydrated || !user || user.role !== "student") {
      return;
    }
    getDailyProgress(user.id)
      .then((res) => setDaily(res))
      .catch(() => setDaily(null));
    loadItems();
  }, [hydrated, user, user?.role, subject, loadItems]);

  async function handleAnswer() {
    if (!current || !selectedOption || !user || loading) return;

    const isCorrect = checkIsCorrect(current, selectedOption);
    const timeMs = Date.now() - startTime;

    setLoading(true);
    setFeedback(null);

    // 🔹 Actualizamos métricas locales (para la barra de progreso)
    setTotalAnswered((prev) => prev + 1);

    if (isCorrect) {
      setTotalCorrect((prev) => prev + 1);

      setCurrentStreak((prev) => {
        const newStreak = prev + 1;
        setBestStreak((best) => Math.max(best, newStreak));
        return newStreak;
      });

      setXp((prev) => {
        const gained = Math.round(10 * multiplier);
        const newXp = prev + gained;
        setLevel(1 + Math.floor(newXp / 100));
        return newXp;
      });
    } else {
      setCurrentStreak(0);
    }

    try {
      const { data } = await api.post("/attempts", {
        item_id: current.id,
        subject: current.subject || subject,
        is_correct: isCorrect,
        response: selectedOption,
        time_ms: timeMs,
        hints_used: 0,
      });

      const unlocked = (data?.achievements_unlocked as { title: string }[] | undefined) || [];
      if (unlocked.length) {
        setToast({
          open: true,
          message: `Nuevo logro: ${unlocked.map((a) => a.title).join(", ")}`,
        });
      }
      getDailyProgress(user.id)
        .then((res) => setDaily(res))
        .catch(() => setDaily(null));

      // Siempre mostramos la respuesta correcta, acierte o no
      setFeedback({
        ok: isCorrect,
        msg: isCorrect
          ? `¡Correcto! 🎉 La respuesta era: ${current.correctAnswer}`
          : `Incorrecto. La respuesta correcta es: ${current.correctAnswer}`,
      });

      const nextIndex = currentIndex + 1;

      if (nextIndex < items.length) {
        setTimeout(() => {
          setCurrentIndex(nextIndex);
          setSelectedOption("");
          setFeedback(null);
          setStartTime(Date.now());
        }, 1200); // pequeño delay para que vea el feedback
      } else {
        setTimeout(() => {
          loadItems();
        }, 1200);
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
            <ProgressBar
              xp={xp}
              level={level}
              accuracy={accuracy}
              currentStreak={currentStreak}
              bestStreak={bestStreak}
            />

            {daily && (
              <div className="question-card" style={{ padding: 16 }}>
                <p className="eyebrow">Meta diaria</p>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                  <strong>
                    {daily.attempts_today}/{daily.goal} ejercicios
                  </strong>
                  <span className="stat-pill">Racha: {daily.streak_days} días</span>
                  <span className="stat-pill">Multiplicador: x{multiplier.toFixed(2)}</span>
                </div>
                <div
                  style={{
                    marginTop: 10,
                    height: 10,
                    width: "100%",
                    background: "#edf2f7",
                    borderRadius: 999,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(
                        (daily.attempts_today / daily.goal) * 100,
                        100
                      )}%`,
                      height: "100%",
                      background: "linear-gradient(90deg,#22c55e,#4ade80)",
                      transition: "width 200ms ease",
                    }}
                  />
                </div>
              </div>
            )}

            {loadingItems && (
              <div className="question-card">
                <IonSpinner />
                <p style={{ marginTop: 12 }}>Cargando ejercicios...</p>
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
                <h2>Ejercicio #{current.id}</h2>
                <p style={{ fontSize: 18, lineHeight: 1.5 }}>{current.stem}</p>

                {current.options.length === 0 ? (
                  <div style={{ marginTop: 16 }}>
                    <IonInput
                      placeholder="Escribe tu respuesta"
                      value={selectedOption}
                      onIonChange={(e: CustomEvent<InputChangeEventDetail>) =>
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
                    disabled={loading || !selectedOption}
                  >
                    {loading ? <IonSpinner /> : "Comprobar"}
                  </IonButton>
                  <IonButton
                    color="medium"
                    fill="outline"
                    onClick={async () => {
                      await loadItems();
                    }}
                  >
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

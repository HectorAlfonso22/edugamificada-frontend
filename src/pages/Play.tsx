import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonButton,
  IonSpinner,
  IonText,
} from "@ionic/react";
import { useHistory, useLocation } from "react-router-dom";
import { api } from "../lib/api";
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
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && (!user || user.role !== "student")) {
      history.replace("/login");
    }
  }, [hydrated, user, history]);

  const current = items[currentIndex] || null;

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
        },
      });

      const raw = Array.isArray(res.data) ? res.data : res.data.items ?? [];
      const normalized: Item[] = raw.map((r: RawItem) => normalizeItem(r));

      setItems(normalized);
      setCurrentIndex(0);
    } catch (_err) {
      setItems([]);
    } finally {
      setLoadingItems(false);
      loadingRef.current = false;
    }
  }, [hydrated, user, subject]);

  useEffect(() => {
    if (!hydrated || !user || user.role !== "student") {
      return;
    }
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
        const newXp = prev + 10; // por ejemplo, 10 XP por respuesta correcta
        setLevel(1 + Math.floor(newXp / 100));
        return newXp;
      });
    } else {
      setCurrentStreak(0);
    }

    try {
      await api.post("/attempts", {
        item_id: current.id,
        subject: current.subject || subject,
        is_correct: isCorrect,
        response: selectedOption,
        time_ms: timeMs,
        hints_used: 0,
      });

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

      <IonContent className="ion-padding">
        {!hydrated || !user || user.role !== "student" ? (
          <div className="ion-text-center">
            <IonSpinner />
            <p>Preparando tu sesión...</p>
          </div>
        ) : (
          <>
            {/* 🔹 Barra de progreso gamificada */}
            <ProgressBar
              xp={xp}
              level={level}
              accuracy={accuracy}
              currentStreak={currentStreak}
              bestStreak={bestStreak}
            />

            {loadingItems && (
              <div className="ion-text-center">
                <IonSpinner />
                <p>Cargando ejercicios...</p>
              </div>
            )}

            {!loadingItems && !current && (
              <div className="ion-text-center">
                <IonText>No hay ejercicios disponibles ahora mismo.</IonText>
                <br />
                <IonButton onClick={loadItems}>Recargar</IonButton>
              </div>
            )}

            {!loadingItems && current && (
              <IonCard>
                <IonCardHeader>
                  <IonCardTitle>Ejercicio #{current.id}</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>
                  <p style={{ marginBottom: "1rem" }}>{current.stem}</p>

                  {/* Opciones de elección múltiple */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {current.options.map((opt) => (
                      <IonButton
                        key={opt}
                        expand="block"
                        fill={selectedOption === opt ? "solid" : "outline"}
                        color={selectedOption === opt ? "primary" : "medium"}
                        onClick={() => setSelectedOption(opt)}
                      >
                        {opt}
                      </IonButton>
                    ))}
                  </div>

                  <div style={{ marginTop: "1rem", display: "flex", gap: 8 }}>
                    <IonButton
                      expand="block"
                      onClick={handleAnswer}
                      disabled={loading || !selectedOption}
                    >
                      {loading ? <IonSpinner /> : "Responder"}
                    </IonButton>
                    <IonButton
                      expand="block"
                      color="medium"
                      onClick={async () => {
                        await loadItems();
                      }}
                    >
                      Cambiar ejercicios
                    </IonButton>
                  </div>

                  {feedback && (
                    <div style={{ marginTop: "1rem" }}>
                      <IonText color={feedback.ok ? "success" : "danger"}>
                        {feedback.msg}
                      </IonText>
                    </div>
                  )}
                </IonCardContent>
              </IonCard>
            )}
          </>
        )}
      </IonContent>
    </IonPage>
  );
};

export default Play;

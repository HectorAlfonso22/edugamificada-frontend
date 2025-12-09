import React, { useEffect, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { api, getReportSummary, getProgress, listStudents, AuthUser, getDailyProgress } from "../lib/api";
import { useSession } from "../store/session";
import { useHistory } from "react-router-dom";

type ReportData = {
  attempts: number;
  accuracy: number;
  time_avg_ms: number;
  weak_skills?: { name: string; p: number }[];
};

type SummaryPayload = {
  overview?: string;
  strengths?: string[];
  focus?: string[];
};

export default function Report() {
  const { user, hydrate, hydrated, xp } = useSession();
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<SummaryPayload | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [totalXp, setTotalXp] = useState<number | null>(null);
  const [students, setStudents] = useState<AuthUser[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<AuthUser | null>(null);
  const [daily, setDaily] = useState<{
    attempts_today: number;
    goal: number;
    streak_days: number;
    history: { date: string; attempts: number }[];
  } | null>(null);
  const history = useHistory();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && !user) {
      history.replace("/login");
    }
  }, [hydrated, user, history]);

  useEffect(() => {
    if (!user || user.role !== "teacher") return;
    listStudents().then(setStudents).catch(() => setStudents([]));
  }, [user]);

  useEffect(() => {
    const target = user?.role === "teacher" ? selectedStudent || students[0] : user;
    if (!target) return;

    setLoading(true);
    api
      .get(`/reports/student/${target.id}`)
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));

    setLoadingSummary(true);
    getReportSummary(target.id)
      .then((res) => setSummary(res))
      .catch(() => setSummary(null))
      .finally(() => setLoadingSummary(false));

    // XP acumulado por materia (matematica + castellano)
    Promise.allSettled([
      getProgress(target.id, "matematica"),
      getProgress(target.id, "castellano"),
    ]).then((results) => {
      const xpSum = results.reduce((acc, res) => {
        if (res.status === "fulfilled" && typeof res.value?.xp === "number") {
          return acc + res.value.xp;
        }
        return acc;
      }, 0);
      setTotalXp(xpSum);
    });

    // Meta diaria / racha
    getDailyProgress(target.id)
      .then(setDaily)
      .catch(() => setDaily(null));
  }, [user, selectedStudent, students]);

  const accuracyPercent = Math.round((data?.accuracy || 0) * 100);
  const avgTime = Math.round((data?.time_avg_ms || 0) / 1000);
  const weakSkills = data?.weak_skills || [];
  // Fusiona habilidades débiles con los focos sugeridos (evita duplicados)
  const focusRaw = summary?.focus || [];
  const focusSet = new Map<string, number | null>();
  weakSkills.forEach((w) => focusSet.set(w.name.toLowerCase(), w.p));
  focusRaw.forEach((name) => {
    const key = name.toLowerCase();
    if (!focusSet.has(key)) {
      focusSet.set(key, null);
    }
  });
  const nextStepsDetailed = Array.from(focusSet.entries()).map(([key, p]) => ({
    name: focusRaw.find((n) => n.toLowerCase() === key) ||
      weakSkills.find((w) => w.name.toLowerCase() === key)?.name ||
      key,
    p,
  }));

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Mi progreso</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="app-background">
        {!hydrated || !user ? (
          <div className="auth-layout">
            <IonSpinner />
          </div>
        ) : (
          <div className="app-shell">
            <section className="hero-card">
              <div>
                <p className="eyebrow">Resumen general</p>
                <h1>Tu viaje de aprendizaje</h1>
                <p>
                  Revisa tus métricas y descubre en qué habilidades puedes seguir creciendo.
                </p>
                <div className="stat-pill">
                  XP acumulado: {totalXp !== null ? totalXp : xp}
                </div>
                {daily && (
                  <div className="stat-pill" style={{ marginTop: 8 }}>
                    Meta diaria: {daily.attempts_today}/{daily.goal} | Racha: {daily.streak_days} días
                  </div>
                )}
                {user.role === "teacher" && students.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <p className="eyebrow">Seleccionar alumno</p>
                    <select
                      value={selectedStudent?.id || students[0]?.id || ""}
                      onChange={(e) => {
                        const st = students.find((s) => s.id === e.target.value);
                        setSelectedStudent(st || null);
                      }}
                      style={{
                        padding: "10px 12px",
                        borderRadius: 12,
                        border: "1px solid var(--edu-border)",
                        width: "100%",
                        maxWidth: 320,
                        fontFamily: "inherit",
                      }}
                    >
                      {students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.display_name || st.email}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </section>

            {loading ? (
              <div className="question-card">
                <IonSpinner />
              </div>
            ) : !data ? (
              <div className="question-card">
                Aún no registramos datos suficientes. Responde algunos ejercicios para ver tu informe.
              </div>
            ) : (
              <>
                <div className="report-grid">
                  <div className="report-card">
                    <p className="eyebrow">Intentos</p>
                    <h2>{data.attempts}</h2>
                    <p style={{ color: "var(--edu-muted)" }}>
                      Actividad total en todas las materias.
                    </p>
                  </div>
                  <div className="report-card">
                    <p className="eyebrow">Precisión</p>
                    <h2>{accuracyPercent}%</h2>
                    <p>Porcentaje de respuestas correctas.</p>
                  </div>
                  <div className="report-card">
                    <p className="eyebrow">Tiempo promedio</p>
                    <h2>{avgTime}s</h2>
                    <p>Tiempo que tardas en resolver cada reto.</p>
                  </div>
                </div>

                <div className="question-card">
                  <h2>Oportunidades de mejora</h2>
                  <p>
                    Refuerza estas habilidades para subir tu nivel más rápido.
                  </p>
                <div className="weak-list">
                    {weakSkills.map((skill) => (
                      <div key={skill.name} className="weak-item">
                        <strong>{skill.name}</strong>
                        <span>{Math.round(skill.p * 100)}%</span>
                      </div>
                    ))}
                    {(!data.weak_skills || data.weak_skills.length === 0) && (
                      <div className="weak-item">
                        ¡Gran trabajo! No detectamos debilidades por ahora.
                      </div>
                    )}
                  </div>
                </div>

                <div className="question-card">
                  <h2>Resumen inteligente</h2>
                  {loadingSummary ? (
                    <IonSpinner />
                  ) : !summary ? (
                    "No pudimos generar un resumen en este momento."
                  ) : (
                    <>
                      <p>{summary.overview}</p>
                      {summary.strengths?.length ? (
                        <div style={{ marginTop: 12 }}>
                          <p className="eyebrow">Fortalezas</p>
                          <ul style={{ paddingLeft: 18, margin: 0 }}>
                            {summary.strengths.map((s: string, idx: number) => (
                              <li key={idx}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {nextStepsDetailed.length ? (
                        <div style={{ marginTop: 12 }}>
                          <p className="eyebrow">Próximos pasos</p>
                          <ul style={{ paddingLeft: 18, margin: 0 }}>
                            {nextStepsDetailed.map((item, idx) => (
                              <li key={idx}>
                                {item.name}
                                {item.p !== null && (
                                  <span style={{ color: "var(--edu-muted)" }}>
                                    {" "}({Math.round(item.p * 100)}% dominio)
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              </>
            )}

            <IonButton expand="block" onClick={() => history.push("/")}>
              Volver a inicio
            </IonButton>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
}

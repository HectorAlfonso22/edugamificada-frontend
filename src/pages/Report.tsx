import React, { useEffect, useMemo, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { calendarClearOutline, checkmarkCircleOutline, flameOutline, ribbonOutline, starOutline, trophyOutline } from "ionicons/icons";
import {
  api,
  getAchievements,
  getDailyProgress,
  getProgress,
  getReportSummary,
  getStudentMissions,
  getStudentUnitProgressForUser,
  listStudents,
  Achievement,
  AuthUser,
  StudentMission,
  UnitProgressRow,
} from "../lib/api";
import { useSession } from "../store/session";
import { useHistory } from "react-router-dom";
import StudentMenu from "../components/StudentMenu";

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

type BadgeMeta = {
  title: string;
  description: string;
  icon: string;
  tone: "orange" | "green" | "blue" | "gold" | "teal";
};

const ACHIEVEMENT_META: Record<string, BadgeMeta> = {
  streak_5: {
    title: "Racha 5",
    description: "Alcanza 5 respuestas correctas seguidas.",
    icon: flameOutline,
    tone: "orange",
  },
  accuracy_80: {
    title: "Precisión 80%",
    description: "Mantiene una precisión general igual o superior al 80%.",
    icon: trophyOutline,
    tone: "green",
  },
  daily_goal: {
    title: "Meta diaria",
    description: "Completa la meta diaria de ejercicios.",
    icon: calendarClearOutline,
    tone: "blue",
  },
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
  const [unitProgress, setUnitProgress] = useState<UnitProgressRow[]>([]);
  const [missions, setMissions] = useState<StudentMission[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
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

    Promise.all([
      getStudentUnitProgressForUser(target.id),
      getStudentMissions(target.id, "matematica"),
      getStudentMissions(target.id, "castellano"),
      getAchievements(target.id),
    ])
      .then(([units, mathMissions, languageMissions, unlocked]) => {
        setUnitProgress(units);
        setMissions([...mathMissions, ...languageMissions]);
        setAchievements(unlocked);
      })
      .catch(() => {
        setUnitProgress([]);
        setMissions([]);
        setAchievements([]);
      });
  }, [user, selectedStudent, students]);

  const accuracyPercent = Math.round((data?.accuracy || 0) * 100);
  const avgTime = Math.round((data?.time_avg_ms || 0) / 1000);
  const weakSkills = data?.weak_skills || [];
  // Fusiona habilidades dÃƒÂ©biles con los focos sugeridos (evita duplicados)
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
  const unlockedCodes = useMemo(() => new Set(achievements.map((item) => item.code)), [achievements]);
  const unlockedBadges = useMemo(
    () =>
      achievements.map((achievement) => ({
        code: achievement.code,
        title: ACHIEVEMENT_META[achievement.code]?.title || achievement.title,
        description: ACHIEVEMENT_META[achievement.code]?.description || achievement.description,
        icon: ACHIEVEMENT_META[achievement.code]?.icon || ribbonOutline,
        tone: ACHIEVEMENT_META[achievement.code]?.tone || "gold",
        earned_at: achievement.earned_at || null,
      })),
    [achievements]
  );
  const upcomingBadges = useMemo(() => {
    const staticLocked = Object.entries(ACHIEVEMENT_META)
      .filter(([code]) => !unlockedCodes.has(code))
      .map(([code, meta]) => ({
        code,
        title: meta.title,
        description: meta.description,
        icon: meta.icon,
        tone: meta.tone,
      }));
    const unitLocked = unitProgress.flatMap((unit) => {
      const items = [];
      const progressCode = `unit_progress_${unit.subject}_${unit.unit_key}`;
      const masteryCode = `unit_mastery_${unit.subject}_${unit.unit_key}`;
      if (!unlockedCodes.has(progressCode) && unit.p_mastery < 0.55) {
        items.push({
          code: progressCode,
          title: `Avance en ${unit.unit_name}`,
          description: `Lleva ${unit.unit_name} al menos al 50% de dominio.`,
          icon: checkmarkCircleOutline,
          tone: "teal" as const,
        });
      }
      if (!unlockedCodes.has(masteryCode) && unit.p_mastery < 0.8) {
        items.push({
          code: masteryCode,
          title: `Dominio de ${unit.unit_name}`,
          description: `Alcanza un dominio alto en ${unit.unit_name}.`,
          icon: starOutline,
          tone: "gold" as const,
        });
      }
      return items;
    });
    return [...staticLocked, ...unitLocked].slice(0, 8);
  }, [unitProgress, unlockedCodes]);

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
            {user.role === "student" && <StudentMenu />}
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
                    Meta diaria: {daily.attempts_today}/{daily.goal} | Racha: {daily.streak_days} dÃƒÂ­as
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
                  <h2>Mapa por unidades</h2>
                  <div className="weak-list">
                    {unitProgress.map((item) => (
                      <div key={`${item.subject}-${item.unit_key}`} className="weak-item weak-item--stacked">
                        <div className="weak-item__meta">
                          <strong>{item.unit_name}</strong>
                          <span>{item.subject}</span>
                        </div>
                        <span className="weak-item__value">{Math.round(item.p_mastery * 100)}% {item.status}</span>
                      </div>
                    ))}
                    {!unitProgress.length && (
                      <div className="weak-item">Aún no hay progreso por unidades registrado.</div>
                    )}
                  </div>
                </div>

                <div className="question-card">
                  <h2>Misiones activas</h2>
                  <div className="mission-list">
                    {missions.map((mission) => {
                      const progressPct =
                        mission.metric === "mastery"
                          ? Math.min((mission.progress / Math.max(mission.target, 0.0001)) * 100, 100)
                          : Math.min((mission.progress / Math.max(mission.target, 1)) * 100, 100);
                      return (
                        <div key={`${mission.subject}-${mission.code}`} className="mission-item">
                          <div className="mission-item__head">
                            <strong>{mission.title}</strong>
                            <span className="reason-chip">{mission.subject}</span>
                          </div>
                          <p>{mission.description}</p>
                          <div className="daily-goal-bar">
                            <div className="daily-goal-bar-fill" style={{ width: `${progressPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                    {!missions.length && <div className="weak-item">No hay misiones disponibles por ahora.</div>}
                  </div>
                                </div>

                <div className="question-card">
                  <h2>Insignias conseguidas</h2>
                  <div className="badge-grid">
                    {unlockedBadges.map((badge) => (
                      <div key={badge.code} className={`badge-card badge-card--${badge.tone}`}>
                        <div className="badge-card__icon">
                          <IonIcon icon={badge.icon} />
                        </div>
                        <strong>{badge.title}</strong>
                        <p>{badge.description}</p>
                        <span>{badge.earned_at ? `Desbloqueada: ${new Date(badge.earned_at).toLocaleDateString("es-PY")}` : "Desbloqueada"}</span>
                      </div>
                    ))}
                    {!unlockedBadges.length && <div className="weak-item">Todavía no hay insignias desbloqueadas.</div>}
                  </div>
                  <div style={{ marginTop: 18 }}>
                    <p className="eyebrow">Próximas insignias</p>
                    <div className="badge-grid">
                      {upcomingBadges.map((badge) => (
                        <div key={badge.code} className={`badge-card badge-card--locked badge-card--${badge.tone}`}>
                          <div className="badge-card__icon">
                            <IonIcon icon={badge.icon} />
                          </div>
                          <strong>{badge.title}</strong>
                          <p>{badge.description}</p>
                          <span>Por conseguir</span>
                        </div>
                      ))}
                      {!upcomingBadges.length && <div className="weak-item">No hay insignias pendientes por mostrar.</div>}
                    </div>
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
                          <p className="eyebrow">PrÃƒÂ³ximos pasos</p>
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

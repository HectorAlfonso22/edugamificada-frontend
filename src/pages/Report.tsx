import React, { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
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
import {
  calendarClearOutline,
  checkmarkCircleOutline,
  downloadOutline,
  ribbonOutline,
  starOutline,
  trophyOutline,
} from "ionicons/icons";
import { useHistory } from "react-router-dom";
import StudentMenu from "../components/StudentMenu";
import {
  Achievement,
  AuthUser,
  StudentMission,
  UnitProgressRow,
  api,
  getAchievements,
  getDailyProgress,
  getProgress,
  getReportSummary,
  getStudentMissions,
  getStudentUnitProgressForUser,
  listStudents,
} from "../lib/api";
import { useSession } from "../store/session";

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
    icon: ribbonOutline,
    tone: "orange",
  },
  accuracy_80: {
    title: "Precision 80%",
    description: "Mantiene una precision general igual o superior al 80%.",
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
  const { user, xp } = useSession();
  const history = useHistory();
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
      .then((response) => setData(response.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));

    setLoadingSummary(true);
    getReportSummary(target.id)
      .then((response) => setSummary(response))
      .catch(() => setSummary(null))
      .finally(() => setLoadingSummary(false));

    Promise.allSettled([getProgress(target.id, "matematica"), getProgress(target.id, "castellano")]).then(
      (results) => {
        const xpSum = results.reduce((acc, result) => {
          if (result.status === "fulfilled" && typeof result.value?.xp === "number") {
            return acc + result.value.xp;
          }
          return acc;
        }, 0);
        setTotalXp(xpSum);
      }
    );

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

  const focusRaw = summary?.focus || [];
  const focusSet = new Map<string, number | null>();
  weakSkills.forEach((item) => focusSet.set(item.name.toLowerCase(), item.p));
  focusRaw.forEach((item) => {
    const key = item.toLowerCase();
    if (!focusSet.has(key)) {
      focusSet.set(key, null);
    }
  });

  const nextStepsDetailed = Array.from(focusSet.entries()).map(([key, p]) => ({
    name:
      focusRaw.find((item) => item.toLowerCase() === key) ||
      weakSkills.find((item) => item.name.toLowerCase() === key)?.name ||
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

  const reportTarget = user?.role === "teacher" ? selectedStudent || students[0] : user;
  const reportDate = new Date().toLocaleDateString("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const formatSubject = (subject?: string | null) => {
    if (subject === "matematica") return "Matematica";
    if (subject === "castellano") return "Castellano";
    return subject || "Materia";
  };

  const reportFileBaseName = () => {
    const safeName = (reportTarget?.display_name || reportTarget?.email || "alumno")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return `reporte-alumno-${safeName || "alumno"}-${reportDate.replace(/\//g, "-")}`;
  };

  const exportStudentReportPdf = () => {
    if (!data || !reportTarget) return;

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 44;
    const contentWidth = pageWidth - margin * 2;
    let y = margin;

    const ensureSpace = (height: number) => {
      if (y + height <= pageHeight - margin) return;
      doc.addPage();
      y = margin;
    };

    const addText = (
      text: string,
      options: { size?: number; style?: "normal" | "bold"; color?: [number, number, number]; gap?: number } = {}
    ) => {
      const size = options.size || 10;
      const gap = options.gap ?? 6;
      doc.setFont("helvetica", options.style || "normal");
      doc.setFontSize(size);
      doc.setTextColor(...(options.color || [15, 23, 42]));
      const lines = doc.splitTextToSize(text || "-", contentWidth);
      ensureSpace(lines.length * (size + 4) + gap);
      doc.text(lines, margin, y);
      y += lines.length * (size + 4) + gap;
    };

    const addSection = (title: string) => {
      ensureSpace(34);
      y += 8;
      doc.setDrawColor(219, 226, 234);
      doc.line(margin, y, pageWidth - margin, y);
      y += 22;
      addText(title, { size: 14, style: "bold", gap: 10 });
    };

    const addRow = (label: string, value: string) => {
      ensureSpace(30);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(label, margin, y);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      const lines = doc.splitTextToSize(value || "-", contentWidth - 150);
      doc.text(lines, margin + 150, y);
      y += Math.max(20, lines.length * 14);
    };

    const studentName = reportTarget.display_name || reportTarget.email || "Alumno";

    doc.setFillColor(30, 64, 175);
    doc.rect(0, 0, pageWidth, 116, "F");
    doc.setTextColor(239, 246, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("Reporte de progreso del alumno", margin, 48);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Alumno: ${studentName}`, margin, 74);
    doc.text(`Fecha: ${reportDate}`, margin, 94);
    y = 146;

    addSection("Resumen general");
    addRow("XP acumulado", String(totalXp !== null ? totalXp : xp));
    addRow("Intentos", String(data.attempts));
    addRow("Precision", `${accuracyPercent}%`);
    addRow("Tiempo promedio", `${avgTime}s`);
    if (daily) {
      addRow("Meta diaria", `${daily.attempts_today}/${daily.goal} ejercicios`);
      addRow("Racha", `${daily.streak_days} dias`);
    }

    addSection("Oportunidades de mejora");
    if (weakSkills.length) {
      weakSkills.forEach((skill) => {
        addText(`${skill.name}: ${Math.round(skill.p * 100)}% dominio`);
      });
    } else {
      addText("No se detectan debilidades importantes por ahora.");
    }

    addSection("Mapa de dominio");
    if (unitProgress.length) {
      unitProgress.forEach((item) => {
        addText(
          `${item.unit_name} | ${formatSubject(item.subject)} | Dominio: ${Math.round(
            item.p_mastery * 100
          )}% | Estado: ${item.status}`,
          { gap: 8 }
        );
      });
    } else {
      addText("Aun no hay progreso por unidades disponible.");
    }

    addSection("Misiones activas");
    if (missions.length) {
      missions.forEach((mission) => {
        addText(
          `${mission.title} | ${formatSubject(mission.subject)} | Avance: ${mission.progress}/${mission.target}`,
          { style: "bold", gap: 2 }
        );
        addText(mission.description, { gap: 10 });
      });
    } else {
      addText("No hay objetivos disponibles por ahora.");
    }

    addSection("Insignias");
    if (unlockedBadges.length) {
      unlockedBadges.forEach((badge) => addText(`Desbloqueada: ${badge.title} - ${badge.description}`));
    } else {
      addText("Aun no hay insignias desbloqueadas.");
    }
    upcomingBadges.slice(0, 8).forEach((badge) => addText(`Por conseguir: ${badge.title} - ${badge.description}`));

    addSection("Resumen inteligente");
    if (summary) {
      addText(summary.overview || "Sin resumen disponible.");
      (summary.strengths || []).forEach((item) => addText(`Fortaleza: ${item}`));
      nextStepsDetailed.forEach((item) => {
        addText(`Proximo paso: ${item.name}${item.p !== null ? ` (${Math.round(item.p * 100)}% dominio)` : ""}`);
      });
    } else {
      addText("No hay resumen inteligente disponible en este momento.");
    }

    doc.save(`${reportFileBaseName()}.pdf`);
  };

  if (!user) {
    return null;
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Mi progreso</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="app-background">
        <div className="app-shell">
          {user.role === "student" ? <StudentMenu /> : null}

          <section className="page-hero page-hero--compact">
            <div className="page-hero__copy">
              <p className="eyebrow">Resumen general</p>
              <h1>Tu progreso por secciones</h1>
              <p>Consulta actividad, unidades, misiones e insignias desde una vista mas clara.</p>
              <div className="metric-strip">
                <div className="metric-tile">
                  <span>XP acumulado</span>
                  <strong>{totalXp !== null ? totalXp : xp}</strong>
                </div>
                {daily ? (
                  <div className="metric-tile">
                    <span>Meta diaria</span>
                    <strong>
                      {daily.attempts_today}/{daily.goal} · {daily.streak_days} dias
                    </strong>
                  </div>
                ) : null}
              </div>
            </div>

            {(user.role === "teacher" && students.length) || data ? (
              <div className="page-hero__aside">
                {user.role === "teacher" && students.length ? (
                  <div className="hero-note hero-note--stacked">
                    <strong>Alumno seleccionado</strong>
                    <select
                      value={selectedStudent?.id || students[0]?.id || ""}
                      onChange={(event) => {
                        const nextStudent = students.find((student) => student.id === event.target.value);
                        setSelectedStudent(nextStudent || null);
                      }}
                      className="section-select"
                    >
                      {students.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.display_name || student.email}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
                {data ? (
                  <IonButton expand="block" fill="outline" onClick={exportStudentReportPdf} disabled={!reportTarget}>
                    <IonIcon icon={downloadOutline} slot="start" />Descargar PDF
                  </IonButton>
                ) : null}
              </div>
            ) : null}
          </section>

          {loading ? (
            <div className="section-block section-block--centered">
              <IonSpinner />
            </div>
          ) : !data ? (
            <section className="section-block">
              <div className="panel-list">
                <div className="panel-row">
                  <div>
                    <strong>Sin datos suficientes</strong>
                    <p>Responde algunos ejercicios para habilitar este informe.</p>
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <>
              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Indicadores</p>
                    <h2 className="section-title">Resumen de actividad</h2>
                  </div>
                </div>
                <div className="metric-strip metric-strip--dense">
                  <div className="metric-tile">
                    <span>Intentos</span>
                    <strong>{data.attempts}</strong>
                  </div>
                  <div className="metric-tile">
                    <span>Precision</span>
                    <strong>{accuracyPercent}%</strong>
                  </div>
                  <div className="metric-tile">
                    <span>Tiempo promedio</span>
                    <strong>{avgTime}s</strong>
                  </div>
                </div>
              </section>

              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Refuerzo</p>
                    <h2 className="section-title">Oportunidades de mejora</h2>
                  </div>
                </div>
                <div className="panel-list">
                  {weakSkills.length ? (
                    weakSkills.map((skill) => (
                      <div key={skill.name} className="panel-row">
                        <div>
                          <strong>{skill.name}</strong>
                          <p>Conviene reforzar esta habilidad en la siguiente sesion.</p>
                        </div>
                        <span className="reason-chip">{Math.round(skill.p * 100)}% dominio</span>
                      </div>
                    ))
                  ) : (
                    <div className="panel-row">
                      <div>
                        <strong>Sin alertas activas</strong>
                        <p>No detectamos debilidades importantes por ahora.</p>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Unidades</p>
                    <h2 className="section-title">Mapa de dominio</h2>
                  </div>
                </div>
                <div className="panel-list">
                  {unitProgress.length ? (
                    unitProgress.map((item) => (
                      <div key={`${item.subject}-${item.unit_key}`} className="panel-row panel-row--stacked">
                        <div>
                          <strong>{item.unit_name}</strong>
                          <p>{item.subject}</p>
                        </div>
                        <div className="panel-row__meta">
                          <span className="reason-chip">{Math.round(item.p_mastery * 100)}% dominio</span>
                          <span className="reason-chip reason-chip--muted">{item.status}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="panel-row">
                      <div>
                        <strong>Sin unidades registradas</strong>
                        <p>Aun no hay progreso por unidades disponible.</p>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Misiones</p>
                    <h2 className="section-title">Objetivos activos</h2>
                  </div>
                </div>
                <div className="panel-list">
                  {missions.length ? (
                    missions.map((mission) => {
                      const progressPct =
                        mission.metric === "mastery"
                          ? Math.min((mission.progress / Math.max(mission.target, 0.0001)) * 100, 100)
                          : Math.min((mission.progress / Math.max(mission.target, 1)) * 100, 100);
                      return (
                        <div key={`${mission.subject}-${mission.code}`} className="panel-row panel-row--stacked">
                          <div>
                            <strong>{mission.title}</strong>
                            <p>{mission.description}</p>
                          </div>
                          <div style={{ width: "100%" }}>
                            <div className="panel-row__meta" style={{ marginBottom: 10 }}>
                              <span className="reason-chip">{mission.subject}</span>
                              <span className="reason-chip reason-chip--muted">
                                {mission.progress}/{mission.target}
                              </span>
                            </div>
                            <div className="daily-goal-bar">
                              <div className="daily-goal-bar-fill" style={{ width: `${progressPct}%` }} />
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="panel-row">
                      <div>
                        <strong>Sin misiones activas</strong>
                        <p>No hay objetivos disponibles por ahora.</p>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Insignias</p>
                    <h2 className="section-title">Desbloqueadas y por conseguir</h2>
                  </div>
                </div>
                <div className="badge-grid">
                  {unlockedBadges.map((badge) => (
                    <div key={badge.code} className={`badge-card badge-card--${badge.tone}`}>
                      <div className="badge-card__icon">
                        <IonIcon icon={badge.icon} />
                      </div>
                      <strong>{badge.title}</strong>
                      <p>{badge.description}</p>
                      <span>
                        {badge.earned_at
                          ? `Desbloqueada: ${new Date(badge.earned_at).toLocaleDateString("es-PY")}`
                          : "Desbloqueada"}
                      </span>
                    </div>
                  ))}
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
                </div>
              </section>

              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Resumen inteligente</p>
                    <h2 className="section-title">Lectura rapida del progreso</h2>
                  </div>
                </div>
                {loadingSummary ? (
                  <div className="section-block section-block--centered">
                    <IonSpinner />
                  </div>
                ) : summary ? (
                  <div className="panel-list">
                    <div className="panel-row panel-row--stacked">
                      <div>
                        <strong>Resumen</strong>
                        <p>{summary.overview}</p>
                      </div>
                    </div>
                    {(summary.strengths || []).map((item, index) => (
                      <div key={`strength-${index}`} className="panel-row">
                        <div>
                          <strong>Fortaleza</strong>
                          <p>{item}</p>
                        </div>
                      </div>
                    ))}
                    {nextStepsDetailed.map((item, index) => (
                      <div key={`focus-${index}`} className="panel-row">
                        <div>
                          <strong>Proximo paso</strong>
                          <p>{item.name}</p>
                        </div>
                        {item.p !== null ? (
                          <span className="reason-chip reason-chip--muted">
                            {Math.round(item.p * 100)}% dominio
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="panel-list">
                    <div className="panel-row">
                      <div>
                        <strong>Sin resumen disponible</strong>
                        <p>No pudimos generar un resumen inteligente en este momento.</p>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}

          <IonButton expand="block" onClick={() => history.push("/")}>
            Volver a inicio
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
}

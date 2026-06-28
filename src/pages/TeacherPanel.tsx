import React, { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { arrowBackOutline, createOutline, printOutline, refreshOutline, sparklesOutline, trashOutline } from "ionicons/icons";
import { useHistory } from "react-router-dom";
import {
  AuthUser,
  Subject,
  TeacherAssignment,
  TeacherDashboard,
  TeacherNote,
  TeacherQuestion,
  StudentError,
  UnitProgressRow,
  createTeacherAssignment,
  createTeacherNote,
  createTeacherQuestion,
  deleteTeacherQuestion,
  getStudentErrors,
  getStudentUnitProgress,
  getTeacherDashboard,
  listStudents,
  listTeacherAssignments,
  listTeacherNotes,
  listTeacherQuestions,
  suggestTeacherQuestions,
  updateTeacherQuestion,
} from "../lib/api";
import { useSession } from "../store/session";

const UNITS: Record<Subject, { key: string; name: string }[]> = {
  matematica: [
    { key: "operaciones_naturales", name: "Operaciones Naturales" },
    { key: "geometria_y_medida", name: "Geometría y Medida" },
    { key: "estadistica", name: "Estadística" },
  ],
  castellano: [
    { key: "comprension_oral", name: "Comprensión Oral" },
    { key: "expresion_oral", name: "Expresión Oral" },
    { key: "comprension_escrita", name: "Comprensión Escrita" },
    { key: "expresion_escrita", name: "Expresión Escrita" },
  ],
};

export default function TeacherPanel() {
  const history = useHistory();
  const { user } = useSession();
  const [dashboard, setDashboard] = useState<TeacherDashboard | null>(null);
  const [students, setStudents] = useState<AuthUser[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [unitProgress, setUnitProgress] = useState<UnitProgressRow[]>([]);
  const [errors, setErrors] = useState<StudentError[]>([]);
  const [questions, setQuestions] = useState<TeacherQuestion[]>([]);
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [notes, setNotes] = useState<TeacherNote[]>([]);
  const [suggestions, setSuggestions] = useState<TeacherQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [question, setQuestion] = useState({
    subject: "matematica" as Subject,
    unit_key: "operaciones_naturales",
    difficulty: "B",
    prompt: "",
    optionsText: "",
    answer: "",
    evaluation_mode: "exact",
    accepted_answers: "",
    rubric: "",
  });
  const [assignment, setAssignment] = useState({
    student_id: "",
    subject: "matematica" as Subject,
    unit_key: "operaciones_naturales",
    title: "",
    target_attempts: 5,
    difficulty: "B",
    notes: "",
  });
  const [noteDraft, setNoteDraft] = useState("");
  const [suggestionObjective, setSuggestionObjective] = useState("");

  const selectedStudent = useMemo(
    () => students.find((student) => student.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );
  const maxActivity = Math.max(...(dashboard?.activity_last_7_days || []).map((item) => item.attempts), 1);
  const topUnitsBySubject = useMemo(() => {
    const items = dashboard?.units_summary || [];
    return {
      matematica: items.filter((item) => item.subject === "matematica").slice(0, 3),
      castellano: items.filter((item) => item.subject === "castellano").slice(0, 3),
    };
  }, [dashboard]);
  const reportDate = new Date().toLocaleDateString("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const escapeHtml = (value?: string | null) =>
    String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const formatSubject = (subject?: string | null) => {
    if (subject === "matematica") return "Matemática";
    if (subject === "castellano") return "Castellano";
    return subject || "Materia";
  };

  const formatPercent = (value?: number | null) => `${Math.round((value || 0) * 100)}%`;

  const formatDateValue = (value?: string | null) =>
    value ? new Date(value).toLocaleDateString("es-PY") : "Sin fecha";

  const reportFileBaseName = () => {
    const safeName = (selectedStudent?.display_name || selectedStudent?.email || "alumno")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return `reporte-${safeName || "alumno"}-${reportDate.replace(/\//g, "-")}`;
  };

  const generateReportHtml = () => {
    const reportStudentName = selectedStudent?.display_name || selectedStudent?.email || "Sin selección";
    const activeAssignments = assignments.filter((item) => item.status === "active");
    const recommendations = dashboard?.recommendations || [];
    const summaryCards = [
      { label: "Alumno", value: reportStudentName },
      { label: "Unidades registradas", value: String(unitProgress.length) },
      { label: "Errores recientes", value: String(errors.length) },
      { label: "Asignaciones activas", value: String(activeAssignments.length) },
    ];

    return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Reporte - ${escapeHtml(reportStudentName)}</title>
    <style>
      :root {
        color-scheme: light;
        --ink: #0f172a;
        --muted: #64748b;
        --line: #dbe2ea;
        --surface: #ffffff;
        --soft: #f8fafc;
        --accent: #16a34a;
        --accent-soft: #dcfce7;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: "Segoe UI", Arial, sans-serif;
        color: var(--ink);
        background: #eef4f7;
        line-height: 1.45;
      }
      .report {
        width: min(980px, calc(100% - 32px));
        margin: 24px auto;
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 20px;
        padding: 28px;
      }
      .cover {
        display: flex;
        justify-content: space-between;
        gap: 20px;
        padding-bottom: 18px;
        border-bottom: 2px solid var(--line);
      }
      .eyebrow {
        margin: 0 0 8px;
        color: var(--muted);
        text-transform: uppercase;
        letter-spacing: .08em;
        font-size: 12px;
        font-weight: 700;
      }
      h1 {
        margin: 0 0 8px;
        font-size: 34px;
        line-height: 1.1;
      }
      h2 {
        margin: 0 0 12px;
        font-size: 20px;
      }
      p { margin: 0; }
      .badges {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-width: 240px;
      }
      .badge {
        border: 1px solid var(--line);
        background: var(--soft);
        border-radius: 999px;
        padding: 10px 14px;
        font-size: 14px;
        font-weight: 600;
      }
      .summary {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 12px;
        margin-top: 20px;
      }
      .summary-card {
        border: 1px solid var(--line);
        background: var(--soft);
        border-radius: 16px;
        padding: 14px;
      }
      .summary-card strong {
        display: block;
        font-size: 24px;
        margin-top: 6px;
      }
      .section {
        margin-top: 26px;
        page-break-inside: auto;
      }
      .section-title {
        font-size: 18px;
        margin: 0 0 12px;
      }
      .recommendations {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 12px;
      }
      .recommendation {
        border-left: 4px solid var(--accent);
        background: var(--soft);
        border-radius: 14px;
        padding: 14px;
      }
      .units {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 12px;
      }
      .unit, .list-item {
        border: 1px solid var(--line);
        background: var(--surface);
        border-radius: 14px;
        padding: 14px;
        page-break-inside: avoid;
      }
      .unit span, .list-item span {
        display: block;
        color: var(--muted);
        margin-top: 4px;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .empty {
        border: 1px dashed var(--line);
        background: var(--soft);
        border-radius: 14px;
        padding: 14px;
        color: var(--muted);
      }
      .footer {
        margin-top: 28px;
        padding-top: 16px;
        border-top: 1px solid var(--line);
        display: flex;
        justify-content: space-between;
        gap: 20px;
        color: var(--muted);
        font-size: 13px;
      }
      @media print {
        @page { size: A4; margin: 14mm 12mm; }
        body { background: #fff; }
        .report {
          width: 100%;
          margin: 0;
          border: none;
          border-radius: 0;
          padding: 0;
        }
      }
    </style>
  </head>
  <body>
    <main class="report">
      <section class="cover">
        <div>
          <p class="eyebrow">EduGamificada</p>
          <h1>Informe pedagógico del alumno</h1>
          <p>Reporte consolidado de seguimiento docente con progreso por unidades, errores observados, asignaciones y notas.</p>
        </div>
        <div class="badges">
          <div class="badge">Fecha: ${escapeHtml(reportDate)}</div>
          <div class="badge">Docente: ${escapeHtml(user?.display_name || user?.email || "Profesor")}</div>
        </div>
      </section>

      <section class="summary">
        ${summaryCards
          .map(
            (item) => `<article class="summary-card">
              <p class="eyebrow">${escapeHtml(item.label)}</p>
              <strong>${escapeHtml(item.value)}</strong>
            </article>`
          )
          .join("")}
      </section>

      <section class="section">
        <h2 class="section-title">Resumen ejecutivo</h2>
        <div class="recommendations">
          ${
            recommendations.length
              ? recommendations.map((item) => `<article class="recommendation">${escapeHtml(item)}</article>`).join("")
              : `<div class="empty">No hay recomendaciones disponibles para este alumno.</div>`
          }
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">Progreso por unidades</h2>
        <div class="units">
          ${
            unitProgress.length
              ? unitProgress
                  .map(
                    (item) => `<article class="unit">
                      <strong>${escapeHtml(item.unit_name)}</strong>
                      <span>${escapeHtml(formatSubject(item.subject))}</span>
                      <span>Intentos: ${item.total_attempts}</span>
                      <span>Precisión: ${escapeHtml(formatPercent(item.accuracy))}</span>
                      <span>Dominio: ${escapeHtml(formatPercent(item.p_mastery))}</span>
                      <span>Estado: ${escapeHtml(item.status)}</span>
                    </article>`
                  )
                  .join("")
              : `<div class="empty">No hay progreso por unidades registrado.</div>`
          }
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">Errores recientes a revisar</h2>
        <div class="list">
          ${
            errors.length
              ? errors
                  .map(
                    (item) => `<article class="list-item">
                      <strong>${escapeHtml(formatSubject(item.subject))}</strong>
                      <span>Fecha: ${escapeHtml(formatDateValue(item.created_at))}</span>
                      <p>${escapeHtml(item.prompt || "Sin enunciado")}</p>
                      <span>Respuesta del alumno: ${escapeHtml(item.answer_text || "sin respuesta")}</span>
                    </article>`
                  )
                  .join("")
              : `<div class="empty">Sin errores recientes registrados.</div>`
          }
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">Asignaciones activas</h2>
        <div class="list">
          ${
            activeAssignments.length
              ? activeAssignments
                  .map(
                    (item) => `<article class="list-item">
                      <strong>${escapeHtml(item.title)}</strong>
                      <span>${escapeHtml(formatSubject(item.subject))} · ${escapeHtml(item.unit_name)}</span>
                      <span>Avance: ${item.completed_attempts}/${item.target_attempts}</span>
                      <span>Dificultad: ${escapeHtml(item.difficulty || "No indicada")}</span>
                      <span>Notas: ${escapeHtml(item.notes || "Sin notas")}</span>
                    </article>`
                  )
                  .join("")
              : `<div class="empty">No hay asignaciones activas.</div>`
          }
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">Observaciones del docente</h2>
        <div class="list">
          ${
            notes.length
              ? notes
                  .map(
                    (item) => `<article class="list-item">
                      <strong>${escapeHtml(formatDateValue(item.created_at))}</strong>
                      <p>${escapeHtml(item.note)}</p>
                    </article>`
                  )
                  .join("")
              : `<div class="empty">Sin notas registradas.</div>`
          }
        </div>
      </section>

      <footer class="footer">
        <span>EduGamificada · Reporte generado automáticamente</span>
        <span>Alumno: ${escapeHtml(reportStudentName)}</span>
      </footer>
    </main>
  </body>
</html>`;
  };

  // Kept private while PDF export replaces the previous downloadable HTML flow.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const exportReport = () => {
    if (!selectedStudent) {
      setError("Selecciona un alumno para generar el reporte.");
      return;
    }
    const blob = new Blob([generateReportHtml()], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${reportFileBaseName()}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const exportReportPdf = () => {
    if (!selectedStudent) {
      setError("Selecciona un alumno para generar el reporte.");
      return;
    }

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
      ensureSpace(32);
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

    const reportStudentName = selectedStudent.display_name || selectedStudent.email || "Sin seleccion";
    const activeAssignments = assignments.filter((item) => item.status === "active");

    doc.setFillColor(22, 101, 52);
    doc.rect(0, 0, pageWidth, 116, "F");
    doc.setTextColor(240, 253, 244);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("Informe pedagogico del alumno", margin, 48);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Alumno: ${reportStudentName}`, margin, 74);
    doc.text(`Fecha: ${reportDate}`, margin, 94);
    y = 146;

    addSection("Resumen ejecutivo");
    addRow("Docente", user?.display_name || user?.email || "Profesor");
    addRow("Unidades registradas", String(unitProgress.length));
    addRow("Errores recientes", String(errors.length));
    addRow("Asignaciones activas", String(activeAssignments.length));
    (dashboard?.recommendations || []).slice(0, 6).forEach((item) => addText(`- ${item}`));

    addSection("Progreso por unidades");
    if (unitProgress.length) {
      unitProgress.forEach((item) => {
        addText(
          `${item.unit_name} | ${formatSubject(item.subject)} | Intentos: ${item.total_attempts} | Precision: ${formatPercent(item.accuracy)} | Dominio: ${formatPercent(item.p_mastery)} | Estado: ${item.status}`,
          { gap: 8 }
        );
      });
    } else {
      addText("No hay progreso por unidades registrado.");
    }

    addSection("Errores recientes a revisar");
    if (errors.length) {
      errors.slice(0, 12).forEach((item) => {
        addText(`${formatSubject(item.subject)} - ${formatDateValue(item.created_at)}`, { style: "bold", gap: 2 });
        addText(`Pregunta: ${item.prompt || "Sin enunciado"}`, { gap: 2 });
        addText(`Respuesta del alumno: ${item.answer_text || "sin respuesta"}`, { gap: 10 });
      });
    } else {
      addText("Sin errores recientes registrados.");
    }

    addSection("Asignaciones activas");
    if (activeAssignments.length) {
      activeAssignments.forEach((item) => {
        addText(
          `${item.title} | ${formatSubject(item.subject)} | ${item.unit_name} | Avance: ${item.completed_attempts}/${item.target_attempts} | Dificultad: ${item.difficulty || "No indicada"} | Notas: ${item.notes || "Sin notas"}`,
          { gap: 10 }
        );
      });
    } else {
      addText("No hay asignaciones activas.");
    }

    addSection("Observaciones del docente");
    if (notes.length) {
      notes.forEach((item) => {
        addText(`${formatDateValue(item.created_at)} - ${item.note}`);
      });
    } else {
      addText("Sin notas registradas.");
    }

    doc.save(`${reportFileBaseName()}.pdf`);
  };

  const refreshAll = async (studentId?: string) => {
    setLoading(true);
    try {
      setError(null);
      const [dashboardData, studentsData, questionsData] = await Promise.all([
        getTeacherDashboard(),
        listStudents(),
        listTeacherQuestions(),
      ]);
      setDashboard(dashboardData);
      setStudents(studentsData);
      setQuestions(questionsData);
      const nextStudentId = studentId || selectedStudentId || studentsData[0]?.id || "";
      setSelectedStudentId(nextStudentId);
      setAssignment((prev) => ({ ...prev, student_id: nextStudentId }));
      if (nextStudentId) {
        const [units, errs, ass, nts] = await Promise.all([
          getStudentUnitProgress(nextStudentId),
          getStudentErrors(nextStudentId),
          listTeacherAssignments(nextStudentId),
          listTeacherNotes(nextStudentId),
        ]);
        setUnitProgress(units);
        setErrors(errs);
        setAssignments(ass);
        setNotes(nts);
      }
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String((err as { message?: string }).message || "")
          : "";
      setError(message || "No se pudo cargar el panel docente.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== "teacher") return;
    refreshAll();
  }, [user]);

  useEffect(() => {
    if (!selectedStudentId) return;
    Promise.all([
      getStudentUnitProgress(selectedStudentId).then(setUnitProgress),
      getStudentErrors(selectedStudentId).then(setErrors),
      listTeacherAssignments(selectedStudentId).then(setAssignments),
      listTeacherNotes(selectedStudentId).then(setNotes),
    ]).catch(() => undefined);
    setAssignment((prev) => ({ ...prev, student_id: selectedStudentId }));
  }, [selectedStudentId]);

  const saveQuestion = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload = {
      subject: question.subject,
      unit_key: question.unit_key,
      difficulty: question.difficulty,
      prompt: question.prompt,
      options: question.optionsText.split("\n").map((item) => item.trim()).filter(Boolean),
      answer: question.answer,
      evaluation_mode: question.evaluation_mode,
      accepted_answers: question.accepted_answers.split(",").map((item) => item.trim()).filter(Boolean),
      rubric: question.rubric,
    };
    if (editingId) await updateTeacherQuestion(editingId, payload);
    else await createTeacherQuestion(payload);
    setEditingId(null);
    setQuestion({
      subject: "matematica", unit_key: "operaciones_naturales", difficulty: "B",
      prompt: "", optionsText: "", answer: "", evaluation_mode: "exact", accepted_answers: "", rubric: "",
    });
    setQuestions(await listTeacherQuestions());
  };

  const createAssignment = async (event: React.FormEvent) => {
    event.preventDefault();
    await createTeacherAssignment({
      student_id: assignment.student_id,
      subject: assignment.subject,
      unit_key: assignment.unit_key,
      title: assignment.title,
      target_attempts: Number(assignment.target_attempts),
      difficulty: assignment.difficulty,
      notes: assignment.notes,
    });
    setAssignments(await listTeacherAssignments(selectedStudentId));
    setDashboard(await getTeacherDashboard());
  };

  const saveNote = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedStudentId || !noteDraft.trim()) return;
    await createTeacherNote(selectedStudentId, noteDraft.trim());
    setNotes(await listTeacherNotes(selectedStudentId));
    setDashboard(await getTeacherDashboard());
    setNoteDraft("");
  };

  const generateSuggestions = async () => {
    const result = await suggestTeacherQuestions({
      subject: question.subject,
      unit_key: question.unit_key,
      difficulty: question.difficulty,
      objective: suggestionObjective,
      count: 3,
    });
    setSuggestions(result);
  };

  return (
    <IonPage>
      <IonHeader><IonToolbar><IonTitle>Panel docente</IonTitle></IonToolbar></IonHeader>
      <IonContent className="app-background">
        {!user || user.role !== "teacher" || loading ? (
          <div className="auth-layout"><IonSpinner /></div>
        ) : (
          <div className="app-shell teacher-panel-shell">
            {error && (
              <div className="question-card">
                <IonLabel color="danger">{error}</IonLabel>
              </div>
            )}
            <section className="page-hero page-hero--compact">
              <div>
                <p className="eyebrow">Vista docente</p>
                <h1>Seguimiento, intervención y diseño</h1>
                <p>Gestiona el aula, crea preguntas mejores y asigna práctica enfocada.</p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
                  <div className="stat-pill">Alumnos: {dashboard?.overview.total_students || 0}</div>
                  <div className="stat-pill">Asignaciones activas: {dashboard?.overview.active_assignments || 0}</div>
                  <div className="stat-pill">Notas: {dashboard?.overview.teacher_notes || 0}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <IonButton fill="outline" onClick={() => refreshAll()}>
                  <IonIcon icon={refreshOutline} slot="start" />Actualizar
                </IonButton>
                <IonButton fill="outline" onClick={exportReportPdf}>
                  <IonIcon icon={printOutline} slot="start" />Descargar PDF
                </IonButton>
              </div>
            </section>

            <section className="section-block teacher-workspace-section">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Panorama del grupo</p>
                  <h2 className="section-title">Alertas, recomendaciones y actividad</h2>
                </div>
              </div>

            <div className="teacher-grid">
              <div className="teacher-card">
                <h3>Alertas</h3>
                <div className="weak-list">
                  {(dashboard?.alerts.at_risk || []).map((item) => (
                    <div key={item.student_id} className="weak-item"><strong>{item.student_name}</strong><span>{item.subjects.join(", ")}</span></div>
                  ))}
                  {(dashboard?.alerts.inactive || []).map((item) => (
                    <div key={item.student_id} className="weak-item"><strong>{item.student_name}</strong><span>{item.reason}</span></div>
                  ))}
                </div>
              </div>
              <div className="teacher-card">
                <h3>Recomendaciones</h3>
                <div className="weak-list">
                  {(dashboard?.recommendations || []).map((item, index) => (
                    <div key={index} className="weak-item">{item}</div>
                  ))}
                </div>
              </div>
            </div>

            <div className="teacher-grid">
              <div className="teacher-card teacher-card--wide">
                <h3>Actividad de los últimos 7 días</h3>
                <div className="chart-bars">
                  {(dashboard?.activity_last_7_days || []).map((item) => (
                    <div key={item.date} className="chart-bars__item">
                      <div
                        className="chart-bars__bar"
                        style={{ height: `${Math.max(18, (item.attempts / maxActivity) * 180)}px` }}
                        title={`${item.date}: ${item.attempts} intentos`}
                      />
                      <strong>{item.attempts}</strong>
                      <span>{item.date.slice(5)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="teacher-card">
                <h3>Unidades más sensibles del grupo</h3>
                <div className="chart-subjects">
                  <div className="chart-subjects__col">
                    <p className="eyebrow">Matemática</p>
                    <div className="chart-list">
                      {topUnitsBySubject.matematica.map((item) => (
                        <div key={`${item.subject}-${item.unit_key}`} className="chart-list__row">
                          <div className="chart-list__meta">
                            <strong>{item.unit_name}</strong>
                            <span>{item.students} alumnos</span>
                          </div>
                          <div className="chart-list__track">
                            <div
                              className="chart-list__fill"
                              style={{ width: `${Math.max(8, item.mastery_avg * 100)}%` }}
                            />
                          </div>
                          <strong className="chart-list__value">{Math.round(item.mastery_avg * 100)}%</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="chart-subjects__col">
                    <p className="eyebrow">Castellano</p>
                    <div className="chart-list">
                      {topUnitsBySubject.castellano.map((item) => (
                        <div key={`${item.subject}-${item.unit_key}`} className="chart-list__row">
                          <div className="chart-list__meta">
                            <strong>{item.unit_name}</strong>
                            <span>{item.students} alumnos</span>
                          </div>
                          <div className="chart-list__track">
                            <div
                              className="chart-list__fill"
                              style={{ width: `${Math.max(8, item.mastery_avg * 100)}%` }}
                            />
                          </div>
                          <strong className="chart-list__value">{Math.round(item.mastery_avg * 100)}%</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            </section>

            <section className="section-block teacher-workspace-section">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Seguimiento individual</p>
                  <h2 className="section-title">Alumno, progreso y errores recientes</h2>
                </div>
              </div>

            <div className="teacher-card">
              <h3>Alumno seleccionado</h3>
              <select
                value={selectedStudentId}
                onChange={(event) => setSelectedStudentId(event.target.value)}
                style={{
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: "1px solid var(--edu-border)",
                  width: "100%",
                  maxWidth: 360,
                  color: "var(--edu-ink)",
                  background: "var(--edu-card)",
                }}
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>{student.display_name || student.email}</option>
                ))}
              </select>
              <p style={{ marginTop: 12 }}>{selectedStudent?.display_name || selectedStudent?.email || "Sin selección"}</p>
            </div>

            <div className="teacher-grid">
              <div className="teacher-card">
                <h3>Progreso por unidades</h3>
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
                </div>
              </div>
              <div className="teacher-card">
                <h3>Errores recientes</h3>
                <div className="weak-list">
                  {errors.slice(0, 6).map((item, index) => (
                    <div key={index} className="weak-item" style={{ display: "block" }}>
                      <strong>{item.subject || "Materia"}</strong>
                      <p style={{ margin: "6px 0" }}>{item.prompt || "Sin enunciado"}</p>
                      <span style={{ color: "var(--edu-muted)" }}>Respuesta: {item.answer_text || "sin respuesta"}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            </section>

            <section className="section-block teacher-workspace-section">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Documento docente</p>
                  <h2 className="section-title">Informe imprimible del alumno</h2>
                </div>
              </div>

            <div className="teacher-card teacher-card--printable">
              <h3>Resumen del alumno</h3>
              <div className="print-report">
                <div className="print-report__cover">
                  <div>
                    <p className="eyebrow">EduGamificada</p>
                    <h2>Informe pedagógico del alumno</h2>
                    <p>Documento de seguimiento docente con foco en progreso, refuerzo y observaciones.</p>
                  </div>
                  <div className="print-report__badge-group">
                    <div className="stat-pill">Fecha: {reportDate}</div>
                    <div className="stat-pill">Docente: {user?.display_name || user?.email || "Profesor"}</div>
                  </div>
                </div>
                <div className="print-report__header">
                  <div>
                    <p className="eyebrow">Alumno</p>
                    <strong>{selectedStudent?.display_name || selectedStudent?.email || "Sin selección"}</strong>
                  </div>
                  <div>
                    <p className="eyebrow">Unidades registradas</p>
                    <strong>{unitProgress.length}</strong>
                  </div>
                  <div>
                    <p className="eyebrow">Asignaciones activas</p>
                    <strong>{assignments.filter((item) => item.status === "active").length}</strong>
                  </div>
                </div>
                <div className="print-report__section">
                  <h4>Resumen ejecutivo</h4>
                  <div className="print-report__summary">
                    {(dashboard?.recommendations || []).slice(0, 4).map((item, index) => (
                      <div key={index} className="print-report__summary-item">{item}</div>
                    ))}
                  </div>
                </div>
                <div className="print-report__section">
                  <h4>Progreso por unidades</h4>
                  <div className="print-report__grid">
                    {unitProgress.map((item) => (
                      <div key={`${item.subject}-${item.unit_key}`} className="print-report__unit">
                        <strong>{item.unit_name}</strong>
                        <span>{item.subject}</span>
                        <span>Precisión: {Math.round(item.accuracy * 100)}%</span>
                        <span>Dominio: {Math.round(item.p_mastery * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="print-report__section">
                  <h4>Errores recientes a revisar</h4>
                  <div className="print-report__list">
                    {errors.map((item, index) => (
                      <div key={index} className="print-report__list-item">
                        <strong>{item.subject || "Materia"}</strong>
                        <p>{item.prompt || "Sin enunciado"}</p>
                        <span>Respuesta del alumno: {item.answer_text || "sin respuesta"}</span>
                      </div>
                    ))}
                    {!errors.length && <p>Sin errores recientes registrados.</p>}
                  </div>
                </div>
                <div className="print-report__section">
                  <h4>Asignaciones activas</h4>
                  <div className="print-report__list">
                    {assignments.filter((item) => item.status === "active").map((item) => (
                      <div key={item.id} className="print-report__list-item">
                        <strong>{item.title}</strong>
                        <span>{item.unit_name} · {item.completed_attempts}/{item.target_attempts}</span>
                      </div>
                    ))}
                    {!assignments.filter((item) => item.status === "active").length && <p>No hay asignaciones activas.</p>}
                  </div>
                </div>
                <div className="print-report__section">
                  <h4>Observaciones del docente</h4>
                  <div className="print-report__list">
                    {notes.map((item) => (
                      <div key={item.id} className="print-report__list-item">
                        <strong>{item.created_at ? new Date(item.created_at).toLocaleDateString("es-PY") : "Nota"}</strong>
                        <p>{item.note}</p>
                      </div>
                    ))}
                  </div>
                  {!notes.length && <p>Sin notas registradas.</p>}
                </div>
              </div>
            </div>
            </section>

            <section className="section-block teacher-workspace-section">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Creacion y gestion</p>
                  <h2 className="section-title">Preguntas, asignaciones y notas</h2>
                </div>
              </div>

            <div className="teacher-grid">
              <div className="teacher-card">
                <h3>Banco de preguntas</h3>
                <form onSubmit={saveQuestion} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <IonItem><IonLabel position="stacked">Materia</IonLabel><IonSelect value={question.subject} onIonChange={(e) => setQuestion((p) => ({ ...p, subject: e.detail.value, unit_key: UNITS[e.detail.value as Subject][0].key }))}><IonSelectOption value="matematica">Matemática</IonSelectOption><IonSelectOption value="castellano">Castellano</IonSelectOption></IonSelect></IonItem>
                  <IonItem><IonLabel position="stacked">Unidad</IonLabel><IonSelect value={question.unit_key} onIonChange={(e) => setQuestion((p) => ({ ...p, unit_key: e.detail.value }))}>{UNITS[question.subject].map((unit) => <IonSelectOption key={unit.key} value={unit.key}>{unit.name}</IonSelectOption>)}</IonSelect></IonItem>
                  <IonItem><IonLabel position="stacked">Dificultad</IonLabel><IonSelect value={question.difficulty} onIonChange={(e) => setQuestion((p) => ({ ...p, difficulty: e.detail.value }))}><IonSelectOption value="A">A</IonSelectOption><IonSelectOption value="B">B</IonSelectOption><IonSelectOption value="C">C</IonSelectOption></IonSelect></IonItem>
                  <IonItem><IonLabel position="stacked">Enunciado</IonLabel><IonTextarea rows={3} value={question.prompt} onIonChange={(e) => setQuestion((p) => ({ ...p, prompt: e.detail.value || "" }))} /></IonItem>
                  <IonItem><IonLabel position="stacked">Opciones</IonLabel><IonTextarea rows={4} value={question.optionsText} onIonChange={(e) => setQuestion((p) => ({ ...p, optionsText: e.detail.value || "" }))} placeholder={"Una opción por línea"} /></IonItem>
                  <IonItem><IonLabel position="stacked">Respuesta</IonLabel><IonInput value={question.answer} onIonChange={(e) => setQuestion((p) => ({ ...p, answer: e.detail.value || "" }))} /></IonItem>
                  <IonItem><IonLabel position="stacked">Evaluación</IonLabel><IonSelect value={question.evaluation_mode} onIonChange={(e) => setQuestion((p) => ({ ...p, evaluation_mode: e.detail.value }))}><IonSelectOption value="exact">Exacta</IonSelectOption><IonSelectOption value="accepted_answers">Aceptadas</IonSelectOption><IonSelectOption value="ai_judge">Juez IA</IonSelectOption></IonSelect></IonItem>
                  <IonItem><IonLabel position="stacked">Respuestas aceptadas</IonLabel><IonInput value={question.accepted_answers} onIonChange={(e) => setQuestion((p) => ({ ...p, accepted_answers: e.detail.value || "" }))} /></IonItem>
                  <IonItem><IonLabel position="stacked">Rúbrica</IonLabel><IonTextarea rows={2} value={question.rubric} onIonChange={(e) => setQuestion((p) => ({ ...p, rubric: e.detail.value || "" }))} /></IonItem>
                  <IonButton type="submit"><IonIcon icon={createOutline} slot="start" />{editingId ? "Actualizar" : "Guardar"} pregunta</IonButton>
                </form>
              </div>

              <div className="teacher-card">
                <h3>Asistente IA</h3>
                <IonItem><IonLabel position="stacked">Objetivo</IonLabel><IonInput value={suggestionObjective} onIonChange={(e) => setSuggestionObjective(e.detail.value || "")} /></IonItem>
                <IonButton expand="block" onClick={generateSuggestions}><IonIcon icon={sparklesOutline} slot="start" />Generar sugerencias</IonButton>
                <div className="weak-list">
                  {suggestions.map((item, index) => (
                    <div key={index} className="weak-item" style={{ display: "block" }}>
                      <strong>{item.prompt}</strong>
                      <p style={{ margin: "6px 0" }}>Respuesta: {item.answer}</p>
                      <IonButton size="small" onClick={() => setQuestion((prev) => ({
                        ...prev,
                        subject: item.subject,
                        unit_key: item.unit_key || prev.unit_key,
                        difficulty: item.difficulty || prev.difficulty,
                        prompt: item.prompt,
                        optionsText: (item.options || []).join("\n"),
                        answer: item.answer,
                        evaluation_mode: item.evaluation_mode || "exact",
                        accepted_answers: (item.accepted_answers || []).join(", "),
                        rubric: item.rubric || "",
                      }))}>Usar</IonButton>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="teacher-grid">
              <div className="teacher-card">
                <h3>Asignaciones</h3>
                <form onSubmit={createAssignment} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <IonItem><IonLabel position="stacked">Alumno</IonLabel><IonSelect value={assignment.student_id} onIonChange={(e) => setAssignment((p) => ({ ...p, student_id: e.detail.value }))}>{students.map((student) => <IonSelectOption key={student.id} value={student.id}>{student.display_name || student.email}</IonSelectOption>)}</IonSelect></IonItem>
                  <IonItem><IonLabel position="stacked">Materia</IonLabel><IonSelect value={assignment.subject} onIonChange={(e) => setAssignment((p) => ({ ...p, subject: e.detail.value, unit_key: UNITS[e.detail.value as Subject][0].key }))}><IonSelectOption value="matematica">Matemática</IonSelectOption><IonSelectOption value="castellano">Castellano</IonSelectOption></IonSelect></IonItem>
                  <IonItem><IonLabel position="stacked">Unidad</IonLabel><IonSelect value={assignment.unit_key} onIonChange={(e) => setAssignment((p) => ({ ...p, unit_key: e.detail.value }))}>{UNITS[assignment.subject].map((unit) => <IonSelectOption key={unit.key} value={unit.key}>{unit.name}</IonSelectOption>)}</IonSelect></IonItem>
                  <IonItem><IonLabel position="stacked">Título</IonLabel><IonInput value={assignment.title} onIonChange={(e) => setAssignment((p) => ({ ...p, title: e.detail.value || "" }))} /></IonItem>
                  <IonItem><IonLabel position="stacked">Intentos meta</IonLabel><IonInput type="number" value={assignment.target_attempts} onIonChange={(e) => setAssignment((p) => ({ ...p, target_attempts: Number(e.detail.value || 5) }))} /></IonItem>
                  <IonButton type="submit">Crear asignación</IonButton>
                </form>
                <div className="weak-list">
                  {assignments.map((item) => (
                    <div key={item.id} className="weak-item"><strong>{item.title}</strong><span>{item.completed_attempts}/{item.target_attempts}</span></div>
                  ))}
                </div>
              </div>

              <div className="teacher-card">
                <h3>Notas del docente</h3>
                <form onSubmit={saveNote} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <IonTextarea rows={4} value={noteDraft} onIonChange={(e) => setNoteDraft(e.detail.value || "")} />
                  <IonButton type="submit">Guardar nota</IonButton>
                </form>
                <div className="weak-list">
                  {notes.map((item) => (
                    <div key={item.id} className="weak-item" style={{ display: "block" }}>
                      <strong>{item.student_name}</strong>
                      <p style={{ margin: "6px 0" }}>{item.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="teacher-card">
              <h3>Preguntas creadas</h3>
              <div className="questions-table"><ul>
                {questions.map((item) => (
                  <li key={item.id}>
                    <div>
                      <p className="eyebrow">{item.subject} · {item.unit_key || "sin unidad"} · {item.difficulty || "sin nivel"}</p>
                      <strong>{item.prompt}</strong>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <IonButton size="small" onClick={() => {
                        setEditingId(item.id);
                        setQuestion({
                          subject: item.subject,
                          unit_key: item.unit_key || UNITS[item.subject][0].key,
                          difficulty: item.difficulty || "B",
                          prompt: item.prompt,
                          optionsText: (item.options || []).join("\n"),
                          answer: item.answer,
                          evaluation_mode: item.evaluation_mode || "exact",
                          accepted_answers: (item.accepted_answers || []).join(", "),
                          rubric: item.rubric || "",
                        });
                      }}>Editar</IonButton>
                      <IonButton size="small" color="danger" fill="outline" onClick={async () => { await deleteTeacherQuestion(item.id); setQuestions(await listTeacherQuestions()); }}>
                        <IonIcon icon={trashOutline} slot="start" />Eliminar
                      </IonButton>
                    </div>
                  </li>
                ))}
              </ul></div>
            </div>
            </section>

            <IonButton expand="block" fill="outline" onClick={() => history.push("/report")}>Ver reporte detallado</IonButton>
            <IonButton expand="block" onClick={() => history.push("/")}><IonIcon icon={arrowBackOutline} slot="start" />Volver al inicio</IonButton>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
}

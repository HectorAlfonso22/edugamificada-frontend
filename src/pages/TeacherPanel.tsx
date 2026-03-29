import React, { useEffect, useMemo, useState } from "react";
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
  const { user, hydrate, hydrated } = useSession();
  const [dashboard, setDashboard] = useState<TeacherDashboard | null>(null);
  const [students, setStudents] = useState<AuthUser[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [unitProgress, setUnitProgress] = useState<UnitProgressRow[]>([]);
  const [errors, setErrors] = useState<{ prompt?: string | null; answer_text?: string | null; subject?: string | null }[]>([]);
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

  useEffect(() => { hydrate(); }, [hydrate]);
  useEffect(() => {
    if (!hydrated) return;
    if (!user) return history.replace("/login");
    if (user.role !== "teacher") return history.replace("/");
    refreshAll();
  }, [hydrated, user]);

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
        {!hydrated || !user || user.role !== "teacher" || loading ? (
          <div className="auth-layout"><IonSpinner /></div>
        ) : (
          <div className="app-shell">
            {error && (
              <div className="question-card">
                <IonLabel color="danger">{error}</IonLabel>
              </div>
            )}
            <section className="hero-card">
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
                <IonButton fill="outline" onClick={() => window.print()}>
                  <IonIcon icon={printOutline} slot="start" />Exportar
                </IonButton>
              </div>
            </section>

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
                    <div key={`${item.subject}-${item.unit_key}`} className="weak-item">
                      <strong>{item.unit_name}</strong>
                      <span>{Math.round(item.p_mastery * 100)}% {item.status}</span>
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

            <IonButton expand="block" fill="outline" onClick={() => history.push("/report")}>Ver reporte detallado</IonButton>
            <IonButton expand="block" onClick={() => history.push("/")}><IonIcon icon={arrowBackOutline} slot="start" />Volver al inicio</IonButton>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
}

import React, { useCallback, useEffect, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { arrowBackOutline, addCircleOutline, trashOutline, createOutline } from "ionicons/icons";
import { useHistory } from "react-router-dom";
import {
  createTeacherQuestion,
  listTeacherQuestions,
  Subject,
  TeacherQuestion,
  updateTeacherQuestion,
  deleteTeacherQuestion,
} from "../lib/api";
import { useSession } from "../store/session";

const TeacherPanel: React.FC = () => {
  const history = useHistory();
  const { user, hydrate, hydrated } = useSession();
  const [form, setForm] = useState({
    subject: "matematica" as Subject,
    prompt: "",
    options: ["", ""],
    answer: "",
  });
  const [questions, setQuestions] = useState<TeacherQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listTeacherQuestions();
      setQuestions(data);
      setListError(null);
    } catch (err) {
      setListError("No pudimos cargar tus preguntas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      history.replace("/login");
      return;
    }
    if (user.role !== "teacher") {
      history.replace("/");
      return;
    }
    fetchQuestions();
  }, [hydrated, user, fetchQuestions, history]);

  const updateOption = (index: number, value: string) => {
    setForm((prev) => {
      const options = [...prev.options];
      options[index] = value;
      return { ...prev, options };
    });
  };

  const addOptionField = () => {
    setForm((prev) => ({ ...prev, options: [...prev.options, ""] }));
  };

  const resetForm = () => {
    setForm({
      subject: "matematica",
      prompt: "",
      options: ["", ""],
      answer: "",
    });
    setEditingId(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const cleanOptions = form.options.map((o) => o.trim()).filter(Boolean);
    if (cleanOptions.length < 2) {
      setError("Agrega al menos dos opciones");
      return;
    }
    if (!form.prompt.trim() || !form.answer.trim()) {
      setError("Completa el enunciado y la respuesta correcta");
      return;
    }
    try {
      setSaving(true);
      const payload = {
        subject: form.subject,
        prompt: form.prompt,
        options: cleanOptions,
        answer: form.answer,
      };

      if (editingId) {
        await updateTeacherQuestion(editingId, payload);
      } else {
        await createTeacherQuestion(payload);
      }

      resetForm();
      fetchQuestions();
    } catch (_err) {
      setError("No se pudo guardar la pregunta");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (question: TeacherQuestion) => {
    const opts = [...question.options];
    if (opts.length < 2) {
      opts.push("");
    }
    setEditingId(question.id);
    setForm({
      subject: question.subject,
      prompt: question.prompt,
      options: opts,
      answer: question.answer,
    });
  };

  const handleDelete = async (id: number) => {
    const ok = window.confirm("¿Eliminar esta pregunta? Esta acción no se puede deshacer.");
    if (!ok) return;
    setDeletingId(id);
    try {
      await deleteTeacherQuestion(id);
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      if (editingId === id) {
        resetForm();
      }
    } catch (_err) {
      setListError("No se pudo eliminar la pregunta.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Panel docente</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="app-background">
        {!hydrated || !user || user.role !== "teacher" ? (
          <div className="auth-layout">
            <IonSpinner />
          </div>
        ) : (
          <div className="app-shell">
            <section className="hero-card">
              <div>
                <p className="eyebrow">Hola, profe</p>
                <h1>Diseña retos memorables</h1>
                <p>
                  Centraliza tus preguntas y comparte contenido fresco con tus estudiantes.
                </p>
                <div className="stat-pill">
                  Preguntas creadas: {questions.length}
                </div>
              </div>
            </section>

            <div className="teacher-grid">
              <div className="teacher-card">
                <h3>{editingId ? "Editar pregunta" : "Nueva pregunta"}</h3>
                <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <IonList lines="none">
                    <IonItem>
                      <IonLabel position="stacked">Materia</IonLabel>
                      <IonSelect
                        value={form.subject}
                        interface="popover"
                        onIonChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            subject: e.detail.value,
                          }))
                        }
                      >
                        <IonSelectOption value="matematica">
                          Matemática
                        </IonSelectOption>
                        <IonSelectOption value="castellano">
                          Castellano
                        </IonSelectOption>
                      </IonSelect>
                    </IonItem>
                    <IonItem>
                      <IonLabel position="stacked">Enunciado</IonLabel>
                      <IonTextarea
                        required
                        value={form.prompt}
                        rows={4}
                        onIonChange={(e) =>
                          setForm((prev) => ({ ...prev, prompt: e.detail.value || "" }))
                        }
                      />
                    </IonItem>
                    <IonItem>
                      <IonLabel position="stacked">Respuesta correcta</IonLabel>
                      <IonInput
                        required
                        value={form.answer}
                        onIonChange={(e) =>
                          setForm((prev) => ({ ...prev, answer: e.detail.value || "" }))
                        }
                      />
                    </IonItem>
                    <IonListHeader>Opciones</IonListHeader>
                    {form.options.map((opt, index) => (
                      <IonItem key={index}>
                        <IonLabel position="stacked">Opción {index + 1}</IonLabel>
                        <IonInput
                          value={opt}
                          onIonChange={(e) => updateOption(index, e.detail.value || "")}
                        />
                      </IonItem>
                    ))}
                  </IonList>
                  <IonButton expand="block" fill="outline" type="button" onClick={addOptionField}>
                    <IonIcon icon={addCircleOutline} slot="start" />
                    Agregar opción
                  </IonButton>
                  {error && (
                    <IonText color="danger">
                      <p>{error}</p>
                    </IonText>
                  )}
                  <IonButton type="submit" expand="block" disabled={saving}>
                    {saving ? (
                      "Guardando..."
                    ) : editingId ? (
                      <>
                        <IonIcon icon={createOutline} slot="start" />
                        Actualizar pregunta
                      </>
                    ) : (
                      <>
                        <IonIcon icon={createOutline} slot="start" />
                        Guardar pregunta
                      </>
                    )}
                  </IonButton>
                  {editingId && (
                    <IonButton type="button" expand="block" fill="clear" color="medium" onClick={resetForm}>
                      <IonIcon icon={arrowBackOutline} slot="start" />
                      Cancelar edición
                    </IonButton>
                  )}
                </form>
              </div>

              <div className="teacher-card">
                <h3>Mis preguntas</h3>
                {loading ? (
                  <IonSpinner />
                ) : listError ? (
                  <IonText color="danger">{listError}</IonText>
                ) : questions.length === 0 ? (
                  <IonText>No has creado preguntas todavía.</IonText>
                ) : (
                  <div className="questions-table">
                    <ul>
                      {questions.map((q) => (
                        <li key={q.id}>
                          <div>
                            <p className="eyebrow">
                              {q.subject === "matematica" ? "Matemática" : "Castellano"}
                            </p>
                            <strong>{q.prompt}</strong>
                            <p style={{ color: "var(--edu-muted)", margin: 0 }}>
                              Respuesta: {q.answer}
                            </p>
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <IonButton size="small" onClick={() => handleEdit(q)}>
                              <IonIcon icon={createOutline} slot="start" />
                              Editar
                            </IonButton>
                            <IonButton
                              size="small"
                              color="danger"
                              fill="outline"
                              disabled={deletingId === q.id}
                              onClick={() => handleDelete(q.id)}
                            >
                              {deletingId === q.id ? (
                                "Eliminando..."
                              ) : (
                                <>
                                  <IonIcon icon={trashOutline} slot="start" />
                                  Eliminar
                                </>
                              )}
                            </IonButton>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <IonButton expand="block" onClick={() => history.push("/")}>
              <IonIcon icon={arrowBackOutline} slot="start" />
              Volver al inicio
            </IonButton>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default TeacherPanel;

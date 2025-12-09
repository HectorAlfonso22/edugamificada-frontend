import React, { useEffect, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonToolbar,
} from "@ionic/react";
import { useHistory } from "react-router-dom";
import { useSession } from "../store/session";
import SelectAgeModal from "../components/SelectAgeModal";
import { updateStudentAge } from "../lib/api";

export default function Home() {
  const history = useHistory();
  const { hydrate, hydrated, user, logout, updateUser } = useSession();
  const [savingAge, setSavingAge] = useState(false);
  const [showAgeModal, setShowAgeModal] = useState(false);
  const [ageError, setAgeError] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    setShowAgeModal(Boolean(user && user.role === "student" && !user.age));
  }, [user]);

  const handleSelectSubject = (subject: "matematica" | "castellano") => {
    history.push(`/play?subject=${subject}`);
  };

  const handleAgeSave = async (age: number) => {
    try {
      setSavingAge(true);
      const updated = await updateStudentAge(age);
      updateUser(updated);
      setShowAgeModal(false);
      setAgeError(null);
    } catch (err) {
      setAgeError("No pudimos guardar la edad, intenta nuevamente.");
    } finally {
      setSavingAge(false);
    }
  };

  const SubjectCard = ({
    emoji,
    title,
    subject,
  }: {
    emoji: string;
    title: string;
    subject: "matematica" | "castellano";
  }) => (
    <button
      className="subject-card"
      onClick={() => handleSelectSubject(subject)}
    >
      <span>{emoji}</span>
      <strong>{title}</strong>
      <p className="eyebrow">Empezar lección</p>
    </button>
  );

  return (
    <IonPage>
      <IonHeader translucent={true}>
        <IonToolbar>
          <div style={{ padding: "12px 16px", fontWeight: 700 }}>EduGamificada</div>
        </IonToolbar>
      </IonHeader>
      <IonContent className="app-background" fullscreen>
        {!hydrated ? (
          <div className="auth-layout">
            <IonSpinner />
          </div>
        ) : (
          <div className="app-shell">
            <section className="hero-card">
              <div>
                <p className="eyebrow">
                  {user ? (user.role === "student" ? "Alumno activo" : "Panel docente") : "Bienvenido"}
                </p>
                <h1>
                  {user
                    ? `Hola ${user.display_name || user.email.split("@")[0]}`
                    : "Aprender nunca fue tan divertido"}
                </h1>
                <p>
                  Practica habilidades, desbloquea logros y comparte retos.
                </p>
                {user ? (
                  <div className="stat-pill">
                    {user.role === "student" ? "📚 Alumno" : "🧑‍🏫 Profesor"}
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 12, marginTop: 18 }}>
                    <IonButton onClick={() => history.push("/register")}>Crear cuenta</IonButton>
                    <IonButton fill="outline" onClick={() => history.push("/login")}>
                      Iniciar sesión
                    </IonButton>
                  </div>
                )}
              </div>
              <div>
                <div className="stat-pill">⭐ Más de 120 retos interactivos</div>
                <div className="stat-pill">🗓️ Sesiones diarias personalizadas</div>
              </div>
            </section>

            {user?.role === "student" && (
              <>
                <div>
                  <p className="eyebrow">Tu próxima misión</p>
                  <h2 className="section-title">Elige una materia para continuar</h2>
                </div>
                <div className="subject-grid">
                  <SubjectCard emoji="🧮" title="Matemática" subject="matematica" />
                  <SubjectCard emoji="📚" title="Castellano" subject="castellano" />
                  <button
                    className="subject-card"
                    onClick={() => history.push("/report")}
                  >
                    <span>📈</span>
                    <strong>Ver mi progreso</strong>
                    <p className="eyebrow">Revisa tus logros</p>
                  </button>
                </div>
              </>
            )}

            {user?.role === "teacher" && (
              <>
                <div className="subject-card" style={{ cursor: "pointer" }} onClick={() => history.push("/teacher")}>
                  <span>🧑‍🏫</span>
                  <strong>Panel docente</strong>
                  <p>Diseña preguntas, sigue el avance y comparte desafíos.</p>
                </div>
                <IonButton expand="block" onClick={() => history.push("/report")}>
                  Ver reportes de alumnos
                </IonButton>
              </>
            )}

            {user && (
              <IonButton
                expand="block"
                fill="outline"
                color="medium"
                onClick={logout}
              >
                Cerrar sesión
              </IonButton>
            )}
          </div>
        )}

        <SelectAgeModal
          isOpen={showAgeModal}
          loading={savingAge}
          error={ageError}
          onSave={handleAgeSave}
        />
      </IonContent>
    </IonPage>
  );
}

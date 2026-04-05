import React, { useEffect, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonSpinner,
  IonToolbar,
} from "@ionic/react";
import { barChartOutline, bookOutline, calculatorOutline, personCircleOutline } from "ionicons/icons";
import { useHistory } from "react-router-dom";
import { useSession } from "../store/session";
import SelectAgeModal from "../components/SelectAgeModal";
import StudentMenu from "../components/StudentMenu";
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
    icon,
    title,
    subject,
  }: {
    icon: string;
    title: string;
    subject: "matematica" | "castellano";
  }) => (
    <IonButton
      className="subject-card"
      routerLink={`/play?subject=${subject}`}
      fill="outline"
    >
      <IonIcon icon={icon} className="subject-card__icon" />
      <strong>{title}</strong>
      <p className="eyebrow">Empezar lección</p>
    </IonButton>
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
            {user?.role === "student" && <StudentMenu />}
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
                  <SubjectCard icon={calculatorOutline} title="Matemática" subject="matematica" />
                  <SubjectCard icon={bookOutline} title="Castellano" subject="castellano" />
                  <button
                    className="subject-card"
                    onClick={() => history.push("/report")}
                  >
                    <IonIcon icon={barChartOutline} className="subject-card__icon" />
                    <strong>Ver mi progreso</strong>
                    <p className="eyebrow">Revisa tus logros</p>
                  </button>
                  <button
                    className="subject-card"
                    onClick={() => history.push("/profile")}
                  >
                    <IonIcon icon={personCircleOutline} className="subject-card__icon" />
                    <strong>Mi perfil</strong>
                    <p className="eyebrow">Amigos, insignias y rachas</p>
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

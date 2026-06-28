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
import {
  barChartOutline,
  bookOutline,
  calculatorOutline,
  personCircleOutline,
  schoolOutline,
  sparklesOutline,
} from "ionicons/icons";
import { useHistory } from "react-router-dom";
import SelectAgeModal from "../components/SelectAgeModal";
import StudentMenu from "../components/StudentMenu";
import SubjectActionCard from "../components/SubjectActionCard";
import { updateStudentAge } from "../lib/api";
import { useSession } from "../store/session";

export default function Home() {
  const history = useHistory();
  const { bootstrapping, user, logout, updateUser } = useSession();
  const [savingAge, setSavingAge] = useState(false);
  const [showAgeModal, setShowAgeModal] = useState(false);
  const [ageError, setAgeError] = useState<string | null>(null);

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
    } catch {
      setAgeError("No pudimos guardar la edad. Intenta nuevamente.");
    } finally {
      setSavingAge(false);
    }
  };

  if (bootstrapping) {
    return (
      <IonPage>
        <IonContent className="app-background">
          <div className="auth-layout">
            <IonSpinner />
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader translucent>
        <IonToolbar>
          <div style={{ padding: "12px 16px", fontWeight: 700 }}>EduGamificada</div>
        </IonToolbar>
      </IonHeader>
      <IonContent className="app-background" fullscreen>
        <div className="app-shell">
          {user?.role === "student" ? <StudentMenu /> : null}

          <section className="page-hero">
            <div className="page-hero__copy">
              <p className="eyebrow">
                {user ? (user.role === "teacher" ? "Panel docente" : "Alumno activo") : "Aprendizaje gamificado"}
              </p>
              <h1>
                {user
                  ? `Hola ${user.display_name || user.email.split("@")[0]}`
                  : "Practica, sigue tu progreso y vuelve a clase con una app mas clara"}
              </h1>
              <p>
                {user
                  ? "Continua tus misiones, revisa tu avance y entra rapido a la siguiente actividad."
                  : "Una experiencia educativa con retos, seguimiento y herramientas para alumnos y docentes."}
              </p>
              {user ? (
                <div className="metric-strip">
                  <div className="metric-tile">
                    <span>Rol</span>
                    <strong>{user.role === "teacher" ? "Profesor" : "Alumno"}</strong>
                  </div>
                  <div className="metric-tile">
                    <span>Modo</span>
                    <strong>{user.role === "teacher" ? "Gestion del aula" : "Practica guiada"}</strong>
                  </div>
                </div>
              ) : (
                <div className="hero-actions">
                  <IonButton onClick={() => history.push("/register")}>Crear cuenta</IonButton>
                  <IonButton fill="outline" onClick={() => history.push("/login")}>
                    Iniciar sesion
                  </IonButton>
                </div>
              )}
            </div>

            <div className="page-hero__aside">
              <div className="hero-note">
                <IonIcon icon={sparklesOutline} />
                <div>
                  <strong>Rutas claras</strong>
                  <p>Menos bloques repetidos, mas foco en acciones y seguimiento.</p>
                </div>
              </div>
              <div className="hero-note">
                <IonIcon icon={schoolOutline} />
                <div>
                  <strong>Trabajo diario</strong>
                  <p>Sesiones por materia, progreso por unidades y herramientas docentes.</p>
                </div>
              </div>
            </div>
          </section>

          {user?.role === "student" ? (
            <>
              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Siguiente paso</p>
                    <h2 className="section-title">Elige una materia para continuar</h2>
                  </div>
                </div>
                <div className="action-grid">
                  <SubjectActionCard
                    icon={calculatorOutline}
                    title="Matematica"
                    description="Numeros, medida, logica y resolucion de ejercicios."
                    eyebrow="Practica guiada"
                    accent="math"
                    onClick={() => history.push("/play?subject=matematica")}
                  />
                  <SubjectActionCard
                    icon={bookOutline}
                    title="Castellano"
                    description="Lectura, escritura, comprension y expresion."
                    eyebrow="Practica guiada"
                    accent="language"
                    onClick={() => history.push("/play?subject=castellano")}
                  />
                  <SubjectActionCard
                    icon={barChartOutline}
                    title="Ver mi progreso"
                    description="Consulta fortalezas, unidades y metas activas."
                    eyebrow="Seguimiento"
                    onClick={() => history.push("/report")}
                  />
                  <SubjectActionCard
                    icon={personCircleOutline}
                    title="Mi perfil"
                    description="Administra insignias, amigos, rachas y tu presentacion."
                    eyebrow="Cuenta"
                    onClick={() => history.push("/profile")}
                  />
                </div>
              </section>

              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Atajos utiles</p>
                    <h2 className="section-title">Acciones rapidas</h2>
                  </div>
                </div>
                <div className="panel-list">
                  <div className="panel-row">
                    <div>
                      <strong>Ir al selector de juego</strong>
                      <p>Entra desde una vista dedicada para comenzar una nueva leccion.</p>
                    </div>
                    <IonButton fill="outline" onClick={() => history.push("/play-select")}>
                      Abrir selector
                    </IonButton>
                  </div>
                  <div className="panel-row">
                    <div>
                      <strong>Cerrar sesion</strong>
                      <p>Termina la sesion actual y limpia los datos locales del dispositivo.</p>
                    </div>
                    <IonButton fill="outline" color="medium" onClick={logout}>
                      Cerrar sesion
                    </IonButton>
                  </div>
                </div>
              </section>
            </>
          ) : null}

          {user?.role === "teacher" ? (
            <>
              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Gestion docente</p>
                    <h2 className="section-title">Trabaja el aula por secciones</h2>
                  </div>
                </div>
                <div className="panel-list">
                  <div className="panel-row">
                    <div>
                      <strong>Panel docente</strong>
                      <p>Crea preguntas, revisa alertas, asigna actividades y exporta reportes.</p>
                    </div>
                    <IonButton onClick={() => history.push("/teacher")}>Abrir panel</IonButton>
                  </div>
                  <div className="panel-row">
                    <div>
                      <strong>Reportes de alumnos</strong>
                      <p>Consulta el resumen por alumno con progreso, misiones e insignias.</p>
                    </div>
                    <IonButton fill="outline" onClick={() => history.push("/report")}>
                      Ver reportes
                    </IonButton>
                  </div>
                  <div className="panel-row">
                    <div>
                      <strong>Salir de la cuenta</strong>
                      <p>Limpia la sesion actual para evitar estados inconsistentes en el navegador.</p>
                    </div>
                    <IonButton fill="outline" color="medium" onClick={logout}>
                      Cerrar sesion
                    </IonButton>
                  </div>
                </div>
              </section>
            </>
          ) : null}
        </div>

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

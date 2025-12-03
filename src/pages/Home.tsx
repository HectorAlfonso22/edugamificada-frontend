import React, { useEffect, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
  IonText,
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

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>EduGamificada</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        {!hydrated ? (
          <div className="ion-text-center">
            <IonSpinner />
          </div>
        ) : (
          <>
            {user ? (
              <>
                <IonText>
                  Hola{" "}
                  <strong>{user.display_name || user.email}</strong>
                </IonText>
                <p>Rol: {user.role === "student" ? "Alumno" : "Profesor"}</p>
              </>
            ) : (
              <IonText>
                Inicia sesión para guardar tu progreso y poder jugar.
              </IonText>
            )}

            {!user && (
              <>
                <IonButton expand="block" onClick={() => history.push("/login")}>
                  Iniciar sesión
                </IonButton>
                <IonButton
                  expand="block"
                  fill="outline"
                  onClick={() => history.push("/register")}
                >
                  Crear cuenta
                </IonButton>
              </>
            )}

            {user?.role === "student" && (
              <>
                <h2>Elegí la materia</h2>
                <IonButton expand="block" onClick={() => handleSelectSubject("matematica")}>
                  Matemática
                </IonButton>
                <IonButton expand="block" onClick={() => handleSelectSubject("castellano")}>
                  Castellano
                </IonButton>
                <IonButton
                  expand="block"
                  color="medium"
                  onClick={() => history.push("/report")}
                >
                  Ver mi reporte
                </IonButton>
              </>
            )}

            {user?.role === "teacher" && (
              <IonButton expand="block" onClick={() => history.push("/teacher")}>
                Ir al panel docente
              </IonButton>
            )}

            {user && (
              <IonButton
                expand="block"
                color="danger"
                fill="outline"
                onClick={logout}
              >
                Cerrar sesión
              </IonButton>
            )}
          </>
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

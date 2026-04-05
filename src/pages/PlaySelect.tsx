import React, { useEffect } from "react";
import { IonContent, IonHeader, IonIcon, IonPage, IonSpinner, IonTitle, IonToolbar } from "@ionic/react";
import { bookOutline, calculatorOutline } from "ionicons/icons";
import { useHistory } from "react-router-dom";
import StudentMenu from "../components/StudentMenu";
import { useSession } from "../store/session";

export default function PlaySelect() {
  const history = useHistory();
  const { hydrate, hydrated, user } = useSession();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && (!user || user.role !== "student")) {
      history.replace("/login");
    }
  }, [hydrated, user, history]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Jugar</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="app-background">
        {!hydrated || !user || user.role !== "student" ? (
          <div className="auth-layout"><IonSpinner /></div>
        ) : (
          <div className="app-shell">
            <StudentMenu />
            <section className="hero-card">
              <div>
                <p className="eyebrow">Elegir materia</p>
                <h1>¿Qué quieres practicar hoy?</h1>
                <p>Selecciona una materia para iniciar una nueva lección.</p>
              </div>
            </section>

            <div className="subject-grid">
              <button className="subject-card" onClick={() => history.push("/play?subject=matematica")}>
                <IonIcon icon={calculatorOutline} className="subject-card__icon" />
                <strong>Matemática</strong>
                <p className="eyebrow">Números, medida y datos</p>
              </button>
              <button className="subject-card" onClick={() => history.push("/play?subject=castellano")}>
                <IonIcon icon={bookOutline} className="subject-card__icon" />
                <strong>Castellano</strong>
                <p className="eyebrow">Lectura, escritura y comprensión</p>
              </button>
            </div>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
}

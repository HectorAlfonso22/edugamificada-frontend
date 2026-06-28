import React from "react";
import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from "@ionic/react";
import { bookOutline, calculatorOutline } from "ionicons/icons";
import { useHistory } from "react-router-dom";
import StudentMenu from "../components/StudentMenu";
import SubjectActionCard from "../components/SubjectActionCard";

export default function PlaySelect() {
  const history = useHistory();

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Jugar</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="app-background">
        <div className="app-shell">
          <StudentMenu />

          <section className="page-hero page-hero--compact">
            <div className="page-hero__copy">
              <p className="eyebrow">Elegir materia</p>
              <h1>Que quieres practicar hoy?</h1>
              <p>Selecciona una materia para iniciar una nueva leccion con ejercicios adaptativos.</p>
            </div>
          </section>

          <section className="section-block">
            <div className="section-head">
              <div>
                <p className="eyebrow">Materias</p>
                <h2 className="section-title">Comienza desde una accion clara</h2>
              </div>
            </div>
            <div className="action-grid action-grid--large">
              <SubjectActionCard
                icon={calculatorOutline}
                title="Matematica"
                description="Practica numeros, operaciones, medida y datos con una ruta guiada."
                eyebrow="Leccion activa"
                accent="math"
                onClick={() => history.push("/play?subject=matematica")}
              />
              <SubjectActionCard
                icon={bookOutline}
                title="Castellano"
                description="Trabaja lectura, escritura y comprension con ejercicios del dia."
                eyebrow="Leccion activa"
                accent="language"
                onClick={() => history.push("/play?subject=castellano")}
              />
            </div>
          </section>
        </div>
      </IonContent>
    </IonPage>
  );
}

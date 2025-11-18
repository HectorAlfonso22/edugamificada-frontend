import React, { useEffect } from "react";
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton } from "@ionic/react";
import { useHistory } from "react-router-dom"; // v5
import { useSession } from "../store/session";

export default function Home(){
  const history = useHistory();
  const { hydrate } = useSession();
  useEffect(()=>{ hydrate(); },[]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>EduGamificada</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        <h2>Elegí la materia</h2>
        <IonButton expand="block" onClick={()=> history.push("/play?subject=matematica")}>Matemática</IonButton>
        <IonButton expand="block" onClick={()=> history.push("/play?subject=castellano")}>Castellano</IonButton>
        <IonButton expand="block" color="medium" onClick={()=> history.push("/report")}>Ver mi reporte</IonButton>
      </IonContent>
    </IonPage>
  );
}

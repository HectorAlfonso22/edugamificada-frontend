import React, { useEffect, useState } from "react";
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton } from "@ionic/react";
import { api } from "../lib/api";
import { useSession } from "../store/session";
import { useHistory } from "react-router-dom"; // v5

export default function Report(){
  const { studentId, hydrate, xp } = useSession();
  const [data, setData] = useState<any>(null);
  const history = useHistory();

  useEffect(()=>{ hydrate(); },[]);
  useEffect(()=>{
    if(!studentId) return;
    api.get(`/reports/student/${studentId}`).then(r=> setData(r.data)).catch(()=> setData(null));
  },[studentId]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Mi progreso</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        <p><b>XP:</b> {xp}</p>
        {!data ? "Cargando…" : (
          <>
            <p><b>Intentos:</b> {data.attempts}</p>
            <p><b>Exactitud:</b> {Math.round((data.accuracy||0)*100)}%</p>
            <p><b>Tiempo promedio:</b> {Math.round((data.time_avg_ms||0)/1000)}s</p>
          </>
        )}
        <IonButton expand="block" onClick={()=> history.push("/")}>Volver a inicio</IonButton>
      </IonContent>
    </IonPage>
  );
}

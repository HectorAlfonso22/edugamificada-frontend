import React, { useEffect, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { api } from "../lib/api";
import { useSession } from "../store/session";
import { useHistory } from "react-router-dom";

type ReportData = {
  attempts: number;
  accuracy: number;
  time_avg_ms: number;
  weak_skills?: { name: string; p: number }[];
};

export default function Report() {
  const { user, hydrate, hydrated, xp } = useSession();
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const history = useHistory();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && !user) {
      history.replace("/login");
    }
  }, [hydrated, user, history]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api
      .get(`/reports/student/${user.id}`)
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Mi progreso</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        {!hydrated || !user ? (
          <div className="ion-text-center">
            <IonSpinner />
          </div>
        ) : (
          <>
            <p>
              <b>XP:</b> {xp}
            </p>
            {loading ? (
              <IonSpinner />
            ) : !data ? (
              "No hay datos todavía."
            ) : (
              <>
                <p>
                  <b>Intentos:</b> {data.attempts}
                </p>
                <p>
                  <b>Exactitud:</b> {Math.round((data.accuracy || 0) * 100)}%
                </p>
                <p>
                  <b>Tiempo promedio:</b> {Math.round((data.time_avg_ms || 0) / 1000)}s
                </p>
              </>
            )}
            <IonButton expand="block" onClick={() => history.push("/")}>
              Volver a inicio
            </IonButton>
          </>
        )}
      </IonContent>
    </IonPage>
  );
}

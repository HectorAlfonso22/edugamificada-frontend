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

  const accuracyPercent = Math.round((data?.accuracy || 0) * 100);
  const avgTime = Math.round((data?.time_avg_ms || 0) / 1000);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Mi progreso</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="app-background">
        {!hydrated || !user ? (
          <div className="auth-layout">
            <IonSpinner />
          </div>
        ) : (
          <div className="app-shell">
            <section className="hero-card">
              <div>
                <p className="eyebrow">Resumen general</p>
                <h1>Tu viaje de aprendizaje</h1>
                <p>
                  Revisa tus métricas y descubre en qué habilidades puedes seguir creciendo.
                </p>
                <div className="stat-pill">XP acumulado: {xp}</div>
              </div>
            </section>

            {loading ? (
              <div className="question-card">
                <IonSpinner />
              </div>
            ) : !data ? (
              <div className="question-card">
                Aún no registramos datos suficientes. Responde algunos ejercicios para ver tu informe.
              </div>
            ) : (
              <>
                <div className="report-grid">
                  <div className="report-card">
                    <p className="eyebrow">Intentos</p>
                    <h2>{data.attempts}</h2>
                    <p style={{ color: "var(--edu-muted)" }}>
                      Actividad total en todas las materias.
                    </p>
                  </div>
                  <div className="report-card">
                    <p className="eyebrow">Precisión</p>
                    <h2>{accuracyPercent}%</h2>
                    <p>Porcentaje de respuestas correctas.</p>
                  </div>
                  <div className="report-card">
                    <p className="eyebrow">Tiempo promedio</p>
                    <h2>{avgTime}s</h2>
                    <p>Tiempo que tardas en resolver cada reto.</p>
                  </div>
                </div>

                <div className="question-card">
                  <h2>Oportunidades de mejora</h2>
                  <p>
                    Refuerza estas habilidades para subir tu nivel más rápido.
                  </p>
                  <div className="weak-list">
                    {(data.weak_skills || []).map((skill) => (
                      <div key={skill.name} className="weak-item">
                        <strong>{skill.name}</strong>
                        <span>{Math.round(skill.p * 100)}%</span>
                      </div>
                    ))}
                    {(!data.weak_skills || data.weak_skills.length === 0) && (
                      <div className="weak-item">
                        ¡Gran trabajo! No detectamos debilidades por ahora.
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            <IonButton expand="block" onClick={() => history.push("/")}>
              Volver a inicio
            </IonButton>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
}

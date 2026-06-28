import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { arrowBackOutline, logInOutline } from "ionicons/icons";
import { useHistory, Link } from "react-router-dom";
import { loginUser } from "../lib/api";
import { useSession } from "../store/session";

const Login: React.FC = () => {
  const history = useHistory();
  const { hydrate, hydrated, user, setSession } = useSession();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && user) {
      history.replace(user.role === "teacher" ? "/teacher" : "/");
    }
  }, [hydrated, user, history]);

  const handleChange = (field: "email" | "password", value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await loginUser(form);
      setSession(data);
      history.replace(data.user.role === "teacher" ? "/teacher" : "/");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        const detail = err.response?.data?.detail;
        if (status === 401) {
          setError("Credenciales inválidas");
        } else if (typeof detail === "string" && detail.trim()) {
          setError(detail);
        } else {
          setError("No se pudo iniciar sesión. Revisa el backend.");
        }
      } else {
        setError("No se pudo iniciar sesión. Revisa el backend.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Iniciar sesión</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="app-background">
        <div className="auth-layout">
          <div className="auth-card">
            <h1>Bienvenido de nuevo</h1>
            <p>Continúa tus misiones personalizadas con un solo click.</p>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <IonList lines="none">
                <IonItem>
                  <IonLabel position="stacked">Email</IonLabel>
                  <IonInput
                    type="email"
                    value={form.email}
                    required
                    onIonChange={(e) => handleChange("email", e.detail.value || "")}
                  />
                </IonItem>
                <IonItem>
                  <IonLabel position="stacked">Contraseña</IonLabel>
                  <IonInput
                    type="password"
                    value={form.password}
                    required
                    onIonChange={(e) => handleChange("password", e.detail.value || "")}
                  />
                </IonItem>
              </IonList>

              {error && (
                <IonText color="danger">
                  <p>{error}</p>
                </IonText>
              )}

              <IonButton
                type="submit"
                expand="block"
                disabled={loading || !form.email || !form.password}
              >
                {loading ? (
                  "Ingresando..."
                ) : (
                  <>
                    <IonIcon icon={logInOutline} slot="start" />
                    Entrar
                  </>
                )}
              </IonButton>
            </form>

            <IonText>
              ¿Aún no tienes cuenta? <Link to="/register">Crea una</Link>
            </IonText>

            <IonButton expand="block" fill="clear" onClick={() => history.push("/")}>
              <IonIcon icon={arrowBackOutline} slot="start" />
              Volver
            </IonButton>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Login;

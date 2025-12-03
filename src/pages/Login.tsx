import React, { useEffect, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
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
    } catch (_err) {
      setError("Credenciales inválidas");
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
      <IonContent className="ion-padding">
        <form onSubmit={handleSubmit}>
          <IonList>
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
            {loading ? "Ingresando..." : "Ingresar"}
          </IonButton>
        </form>

        <IonText>
          ¿No tienes cuenta? <Link to="/register">Regístrate aquí</Link>
        </IonText>

        <IonButton expand="block" fill="clear" onClick={() => history.push("/")}>
          Volver
        </IonButton>
      </IonContent>
    </IonPage>
  );
};

export default Login;

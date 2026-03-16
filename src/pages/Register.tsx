import React, { useEffect, useState } from "react";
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
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { personAddOutline, arrowBackOutline } from "ionicons/icons";
import { useHistory, Link } from "react-router-dom";
import { registerUser } from "../lib/api";
import { useSession } from "../store/session";

const Register: React.FC = () => {
  const history = useHistory();
  const { hydrate, hydrated, user, setSession } = useSession();
  const [form, setForm] = useState({
    email: "",
    password: "",
    display_name: "",
    role: "student",
    age: "",
  });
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

  const handleChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload = {
        email: form.email.trim(),
        password: form.password,
        display_name: form.display_name.trim() || undefined,
        role: form.role as "student" | "teacher",
        age:
          form.role === "student" && form.age
            ? Number(form.age)
            : undefined,
      };
      const data = await registerUser(payload);
      setSession(data);
      history.replace(data.user.role === "teacher" ? "/teacher" : "/");
    } catch (_err) {
      setError("No se pudo crear la cuenta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Crear cuenta</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="app-background">
        <div className="auth-layout">
          <div className="auth-card">
            <h1>Únete a EduGamificada</h1>
            <p>Elige tu rol y comienza a aprender o crear contenido de inmediato.</p>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <IonList lines="none">
                <IonItem>
                  <IonLabel position="stacked">Email</IonLabel>
                  <IonInput
                    type="email"
                    required
                    value={form.email}
                    onIonChange={(e) => handleChange("email", e.detail.value || "")}
                  />
                </IonItem>
                <IonItem>
                  <IonLabel position="stacked">Contraseña</IonLabel>
                  <IonInput
                    type="password"
                    required
                    value={form.password}
                    onIonChange={(e) => handleChange("password", e.detail.value || "")}
                  />
                </IonItem>
                <IonItem>
                  <IonLabel position="stacked">Nombre a mostrar</IonLabel>
                  <IonInput
                    value={form.display_name}
                    onIonChange={(e) =>
                      handleChange("display_name", e.detail.value || "")
                    }
                  />
                </IonItem>
                <IonItem>
                  <IonLabel position="stacked">Rol</IonLabel>
                  <IonSelect
                    value={form.role}
                    interface="popover"
                    onIonChange={(e) => handleChange("role", e.detail.value)}
                  >
                    <IonSelectOption value="student">Alumno</IonSelectOption>
                    <IonSelectOption value="teacher">Profesor</IonSelectOption>
                  </IonSelect>
                </IonItem>
                {form.role === "student" && (
                  <IonItem>
                    <IonLabel position="stacked">Edad</IonLabel>
                    <IonInput
                      type="number"
                      min="5"
                      max="99"
                      value={form.age}
                      placeholder="Puedes completarla luego"
                      onIonChange={(e) => handleChange("age", e.detail.value || "")}
                    />
                  </IonItem>
                )}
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
                  "Creando..."
                ) : (
                  <>
                    <IonIcon icon={personAddOutline} slot="start" />
                    Crear cuenta
                  </>
                )}
              </IonButton>
            </form>

            <IonText>
              ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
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

export default Register;

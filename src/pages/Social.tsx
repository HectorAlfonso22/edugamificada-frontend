import React, { useEffect, useMemo, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToast,
  IonToolbar,
} from "@ionic/react";
import { copyOutline, peopleOutline, personAddOutline, personCircleOutline } from "ionicons/icons";
import { useHistory } from "react-router-dom";
import StudentMenu from "../components/StudentMenu";
import {
  FriendItem,
  FriendRequest,
  SharedStreak,
  acceptFriendRequest,
  createFriendRequest,
  createSharedStreak,
  getMyProfile,
  listMyFriendRequests,
  listMyFriends,
  listMySharedStreaks,
  rejectFriendRequest,
} from "../lib/api";
import { useSession } from "../store/session";

export default function Social() {
  const history = useHistory();
  const { hydrate, hydrated, user } = useSession();
  const [loading, setLoading] = useState(true);
  const [friendCode, setFriendCode] = useState("");
  const [myCode, setMyCode] = useState("");
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [streaks, setStreaks] = useState<SharedStreak[]>([]);
  const [toast, setToast] = useState({ open: false, message: "" });
  const streakByFriendId = useMemo(
    () => new Map(streaks.map((streak) => [streak.friend_id, streak])),
    [streaks]
  );

  const refresh = async () => {
    if (!user || user.role !== "student") return;
    setLoading(true);
    try {
      const [profile, nextRequests, nextFriends, nextStreaks] = await Promise.all([
        getMyProfile(),
        listMyFriendRequests(),
        listMyFriends(),
        listMySharedStreaks(),
      ]);
      setMyCode(profile.profile.friend_code || "");
      setRequests(nextRequests);
      setFriends(nextFriends);
      setStreaks(nextStreaks);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && (!user || user.role !== "student")) {
      history.replace("/login");
    }
  }, [hydrated, user, history]);

  useEffect(() => {
    if (!hydrated || !user || user.role !== "student") return;
    refresh().catch(() => {
      setToast({ open: true, message: "No se pudo cargar Social." });
      setLoading(false);
    });
  }, [hydrated, user]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(myCode);
      setToast({ open: true, message: "Código copiado." });
    } catch {
      setToast({ open: true, message: "No se pudo copiar." });
    }
  };

  const sendRequest = async () => {
    if (!friendCode.trim()) return;
    try {
      await createFriendRequest(friendCode.trim());
      setFriendCode("");
      await refresh();
      setToast({ open: true, message: "Solicitud enviada." });
    } catch {
      setToast({ open: true, message: "No se pudo enviar la solicitud." });
    }
  };

  const respondRequest = async (requestId: number, accept: boolean) => {
    try {
      if (accept) await acceptFriendRequest(requestId);
      else await rejectFriendRequest(requestId);
      await refresh();
      setToast({ open: true, message: accept ? "Solicitud aceptada." : "Solicitud rechazada." });
    } catch {
      setToast({ open: true, message: "No se pudo actualizar la solicitud." });
    }
  };

  const startSharedStreak = async (friendId: string, friendName: string) => {
    try {
      await createSharedStreak({ friend_id: friendId, title: `Racha con ${friendName}` });
      await refresh();
      setToast({ open: true, message: `Racha creada con ${friendName}.` });
    } catch {
      setToast({ open: true, message: "No se pudo crear la racha." });
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Social</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="app-background">
        {!hydrated || !user || user.role !== "student" || loading ? (
          <div className="auth-layout"><IonSpinner /></div>
        ) : (
          <div className="app-shell">
            <StudentMenu />
            <section className="hero-card">
              <div>
                <p className="eyebrow">Comunidad</p>
                <h1>Amigos y rachas</h1>
                <p>Agrega compañeros, revisa solicitudes y construyan rachas juntos.</p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
                  <div className="stat-pill">Amigos: {friends.length}</div>
                  <div className="stat-pill">Solicitudes: {requests.length}</div>
                  <div className="stat-pill">Rachas activas: {streaks.length}</div>
                </div>
              </div>
            </section>

            <div className="teacher-grid">
              <div className="teacher-card">
                <h3>Tu código de amigo</h3>
                <div className="friend-code-card">
                  <strong>{myCode || "Sin código"}</strong>
                  <IonButton fill="outline" onClick={copyCode}>
                    <IonIcon icon={copyOutline} slot="start" />
                    Copiar
                  </IonButton>
                </div>
                <IonInput
                  label="Enviar solicitud"
                  labelPlacement="stacked"
                  placeholder="Ej. EDU-123456"
                  value={friendCode}
                  onIonInput={(e) => setFriendCode(e.detail.value || "")}
                />
                <IonButton onClick={sendRequest}>
                  <IonIcon icon={personAddOutline} slot="start" />
                  Enviar solicitud
                </IonButton>
              </div>

              <div className="teacher-card">
                <h3>Solicitudes recibidas</h3>
                <div className="social-card-grid">
                  {requests.map((requestItem) => (
                    <div key={requestItem.id} className="social-person-card">
                      <div className="social-person-card__avatar">
                        <IonIcon icon={personCircleOutline} />
                      </div>
                      <strong>{requestItem.display_name}</strong>
                      <p>Código: {requestItem.friend_code || "Sin código"}</p>
                      <div className="social-person-card__actions">
                        <IonButton size="small" onClick={() => respondRequest(requestItem.id, true)}>Aceptar</IonButton>
                        <IonButton size="small" fill="outline" color="medium" onClick={() => respondRequest(requestItem.id, false)}>Rechazar</IonButton>
                      </div>
                    </div>
                  ))}
                  {!requests.length && <div className="weak-item">No hay solicitudes pendientes.</div>}
                </div>
              </div>
            </div>

            <div className="teacher-card">
              <h3>Amigos</h3>
              <div className="social-card-grid">
                {friends.map((friend) => {
                  const streak = streakByFriendId.get(friend.friend_id);
                  return (
                    <div key={friend.friend_id} className="social-person-card">
                      <div className="social-person-card__avatar">
                        <IonIcon icon={personCircleOutline} />
                      </div>
                      <strong>{friend.friend_name}</strong>
                      <p>Código: {friend.friend_code || "Sin código"}</p>
                      {streak && (
                        <div className="social-person-card__streak">
                          Racha actual: {streak.current_streak} días
                        </div>
                      )}
                      <div className="social-person-card__actions">
                        <IonButton size="small" fill="outline" onClick={() => history.push(`/profile?student=${friend.friend_id}`)}>
                          <IonIcon icon={personCircleOutline} slot="start" />
                          Ver perfil
                        </IonButton>
                        {!streak ? (
                          <IonButton size="small" onClick={() => startSharedStreak(friend.friend_id, friend.friend_name)}>
                            <IonIcon icon={peopleOutline} slot="start" />
                            Crear racha
                          </IonButton>
                        ) : (
                          <span className="reason-chip">En racha juntos</span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {!friends.length && <div className="weak-item">Todavía no tienes amigos agregados.</div>}
              </div>
            </div>
          </div>
        )}
        <IonToast
          isOpen={toast.open}
          message={toast.message}
          duration={2200}
          color="success"
          onDidDismiss={() => setToast({ open: false, message: "" })}
        />
      </IonContent>
    </IonPage>
  );
}

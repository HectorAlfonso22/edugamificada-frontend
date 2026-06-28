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
  const { user } = useSession();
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
    if (!user || user.role !== "student") return;
    refresh().catch(() => {
      setToast({ open: true, message: "No se pudo cargar Social." });
      setLoading(false);
    });
  }, [user]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(myCode);
      setToast({ open: true, message: "Codigo copiado." });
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

  if (!user) {
    return null;
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Social</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="app-background">
        {loading ? (
          <div className="auth-layout">
            <IonSpinner />
          </div>
        ) : (
          <div className="app-shell">
            <StudentMenu />

            <section className="page-hero page-hero--compact">
              <div className="page-hero__copy">
                <p className="eyebrow">Comunidad</p>
                <h1>Amigos y rachas compartidas</h1>
                <p>Agrega companeros, responde solicitudes y crea retos sociales con menos ruido visual.</p>
              </div>
              <div className="page-hero__aside">
                <div className="metric-strip metric-strip--stacked">
                  <div className="metric-tile">
                    <span>Amigos</span>
                    <strong>{friends.length}</strong>
                  </div>
                  <div className="metric-tile">
                    <span>Solicitudes</span>
                    <strong>{requests.length}</strong>
                  </div>
                  <div className="metric-tile">
                    <span>Rachas activas</span>
                    <strong>{streaks.length}</strong>
                  </div>
                </div>
              </div>
            </section>

            <section className="section-block">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Conexion</p>
                  <h2 className="section-title">Codigo y solicitudes</h2>
                </div>
              </div>
              <div className="teacher-grid">
                <div className="teacher-card">
                  <h3>Tu codigo de amigo</h3>
                  <div className="friend-code-card">
                    <strong>{myCode || "Sin codigo"}</strong>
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
                  <div className="panel-list">
                    {requests.map((requestItem) => (
                      <div key={requestItem.id} className="panel-row panel-row--stacked">
                        <div>
                          <strong>{requestItem.display_name}</strong>
                          <p>Codigo: {requestItem.friend_code || "Sin codigo"}</p>
                        </div>
                        <div className="panel-row__meta">
                          <IonButton size="small" onClick={() => respondRequest(requestItem.id, true)}>
                            Aceptar
                          </IonButton>
                          <IonButton size="small" fill="outline" color="medium" onClick={() => respondRequest(requestItem.id, false)}>
                            Rechazar
                          </IonButton>
                        </div>
                      </div>
                    ))}
                    {!requests.length ? <div className="panel-row">No hay solicitudes pendientes.</div> : null}
                  </div>
                </div>
              </div>
            </section>

            <section className="section-block">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Red social</p>
                  <h2 className="section-title">Amigos activos</h2>
                </div>
              </div>
              <div className="social-card-grid">
                {friends.map((friend) => {
                  const streak = streakByFriendId.get(friend.friend_id);
                  return (
                    <div key={friend.friend_id} className="social-person-card">
                      <div className="social-person-card__avatar">
                        <IonIcon icon={personCircleOutline} />
                      </div>
                      <strong>{friend.friend_name}</strong>
                      <p>Codigo: {friend.friend_code || "Sin codigo"}</p>
                      {streak ? (
                        <div className="social-person-card__streak">Racha actual: {streak.current_streak} dias</div>
                      ) : null}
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
                {!friends.length ? <div className="panel-row">Todavia no tienes amigos agregados.</div> : null}
              </div>
            </section>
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

import React, { useEffect, useMemo, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonPage,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToast,
  IonToolbar,
} from "@ionic/react";
import {
  arrowBackOutline,
  checkmarkOutline,
  copyOutline,
  flashOutline,
  flowerOutline,
  heartOutline,
  leafOutline,
  peopleOutline,
  personAddOutline,
  personCircleOutline,
  rocketOutline,
  starOutline,
  sunnyOutline,
} from "ionicons/icons";
import { useHistory, useLocation } from "react-router-dom";
import StudentMenu from "../components/StudentMenu";
import {
  Achievement,
  FriendItem,
  FriendRequest,
  SharedStreak,
  StudentMission,
  StudentProfile,
  acceptFriendRequest,
  createFriendRequest,
  createSharedStreak,
  getAchievements,
  getMyProfile,
  getStudentMissions,
  getStudentProfile,
  listMyFriendRequests,
  listMyFriends,
  listMySharedStreaks,
  rejectFriendRequest,
  updateMyProfile,
} from "../lib/api";
import { useSession } from "../store/session";

const AVATAR_OPTIONS = ["star", "planet", "rocket", "heart", "flash", "leaf", "sunny", "paw"];
const AVATAR_ICONS: Record<string, string> = {
  star: starOutline,
  planet: personCircleOutline,
  rocket: rocketOutline,
  heart: heartOutline,
  flash: flashOutline,
  leaf: leafOutline,
  sunny: sunnyOutline,
  paw: flowerOutline,
};

export default function Profile() {
  const history = useHistory();
  const location = useLocation();
  const { user, updateUser } = useSession();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [missions, setMissions] = useState<StudentMission[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [streaks, setStreaks] = useState<SharedStreak[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [friendCodeInput, setFriendCodeInput] = useState("");
  const [toast, setToast] = useState({ open: false, message: "" });
  const [form, setForm] = useState({ display_name: "", avatar: "star", bio: "" });

  const viewedStudentId = useMemo(
    () => new URLSearchParams(location.search).get("student") || "",
    [location.search]
  );
  const isOwnProfile = !viewedStudentId || viewedStudentId === user?.id;
  const streakByFriendId = useMemo(
    () => new Map(streaks.map((streak) => [streak.friend_id, streak])),
    [streaks]
  );

  const refresh = async () => {
    if (!user || user.role !== "student") return;

    setLoading(true);
    setAchievements([]);
    setMissions([]);
    setRequests([]);
    setFriends([]);
    setStreaks([]);

    try {
      const profileData = isOwnProfile ? await getMyProfile() : await getStudentProfile(viewedStudentId);
      setProfile(profileData);
      setForm({
        display_name: profileData.user.display_name || "",
        avatar: profileData.profile.avatar || "star",
        bio: profileData.profile.bio || "",
      });

      const achievementTargetId = profileData.user.id;
      const achievementData = await getAchievements(achievementTargetId);
      setAchievements(achievementData);

      if (isOwnProfile) {
        const [mathMissions, languageMissions, myRequests, myFriends, myStreaks] = await Promise.all([
          getStudentMissions(user.id, "matematica"),
          getStudentMissions(user.id, "castellano"),
          listMyFriendRequests(),
          listMyFriends(),
          listMySharedStreaks(),
        ]);
        setMissions([...mathMissions, ...languageMissions]);
        setRequests(myRequests);
        setFriends(myFriends);
        setStreaks(myStreaks);
      } else {
        setMissions([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== "student") return;
    refresh().catch(() => {
      setToast({ open: true, message: "No se pudo cargar el perfil." });
      setLoading(false);
    });
  }, [user, viewedStudentId]);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const updated = await updateMyProfile(form);
      setProfile(updated);
      updateUser({ display_name: updated.user.display_name });
      setToast({ open: true, message: "Perfil actualizado." });
    } catch {
      setToast({ open: true, message: "No se pudo actualizar el perfil." });
    } finally {
      setSaving(false);
    }
  };

  const copyFriendCode = async () => {
    try {
      await navigator.clipboard.writeText(profile?.profile.friend_code || "");
      setToast({ open: true, message: "Codigo copiado." });
    } catch {
      setToast({ open: true, message: "No se pudo copiar el codigo." });
    }
  };

  const sendFriendRequest = async () => {
    if (!friendCodeInput.trim()) return;
    try {
      await createFriendRequest(friendCodeInput.trim());
      setFriendCodeInput("");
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
      setToast({ open: true, message: "No se pudo crear la racha compartida." });
    }
  };

  if (!user) {
    return null;
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Perfil</IonTitle>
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
                <p className="eyebrow">{isOwnProfile ? "Tu perfil" : "Perfil de companero"}</p>
                <h1>{profile?.user.display_name || profile?.user.email || "Alumno"}</h1>
                <p>{profile?.profile.bio || "Todavia no hay una descripcion en este perfil."}</p>
                <div className="metric-strip">
                  <div className="metric-tile">
                    <span>Insignias</span>
                    <strong>{profile?.profile.achievements_count || achievements.length}</strong>
                  </div>
                  <div className="metric-tile">
                    <span>Rachas compartidas</span>
                    <strong>{profile?.profile.shared_streaks_count || 0}</strong>
                  </div>
                </div>
              </div>
              <div className="page-hero__aside">
                <div className="profile-avatar">
                  <IonIcon
                    icon={AVATAR_ICONS[form.avatar || profile?.profile.avatar || "star"] || personCircleOutline}
                  />
                </div>
              </div>
            </section>

            {isOwnProfile ? (
              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Edicion</p>
                    <h2 className="section-title">Configura tu perfil</h2>
                  </div>
                </div>
                <div className="teacher-grid">
                  <div className="teacher-card">
                    <h3>Datos personales</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      <IonInput
                        label="Nombre visible"
                        labelPlacement="stacked"
                        value={form.display_name}
                        onIonInput={(e) => setForm((prev) => ({ ...prev, display_name: e.detail.value || "" }))}
                      />
                      <IonTextarea
                        label="Descripcion"
                        labelPlacement="stacked"
                        value={form.bio}
                        rows={3}
                        onIonInput={(e) => setForm((prev) => ({ ...prev, bio: e.detail.value || "" }))}
                      />
                      <IonButton onClick={saveProfile} disabled={saving}>
                        <IonIcon icon={checkmarkOutline} slot="start" />
                        Guardar perfil
                      </IonButton>
                    </div>
                  </div>

                  <div className="teacher-card">
                    <h3>Avatar y codigo</h3>
                    <p className="eyebrow">Presentacion y acceso social</p>
                    <div className="avatar-options">
                      {AVATAR_OPTIONS.map((avatar) => (
                        <button
                          key={avatar}
                          type="button"
                          className={`avatar-option ${form.avatar === avatar ? "avatar-option--active" : ""}`}
                          onClick={() => setForm((prev) => ({ ...prev, avatar }))}
                        >
                          <IonIcon icon={AVATAR_ICONS[avatar] || personCircleOutline} />
                          <span>{avatar}</span>
                        </button>
                      ))}
                    </div>
                    <div className="friend-code-card">
                      <strong>{profile?.profile.friend_code || "Sin codigo"}</strong>
                      <IonButton fill="outline" onClick={copyFriendCode}>
                        <IonIcon icon={copyOutline} slot="start" />
                        Copiar
                      </IonButton>
                    </div>
                    <IonInput
                      label="Enviar solicitud"
                      labelPlacement="stacked"
                      placeholder="Ej. EDU-123456"
                      value={friendCodeInput}
                      onIonInput={(e) => setFriendCodeInput(e.detail.value || "")}
                    />
                    <IonButton onClick={sendFriendRequest}>
                      <IonIcon icon={personAddOutline} slot="start" />
                      Enviar solicitud
                    </IonButton>
                  </div>
                </div>
              </section>
            ) : null}

            <section className="section-block">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Reconocimientos</p>
                  <h2 className="section-title">Insignias y actividad</h2>
                </div>
              </div>
              <div className="badge-grid">
                {achievements.map((achievement) => (
                  <div key={achievement.code} className="badge-card badge-card--gold">
                    <div className="badge-card__icon">
                      <IonIcon icon={rocketOutline} />
                    </div>
                    <strong>{achievement.title}</strong>
                    <p>{achievement.description}</p>
                  </div>
                ))}
                {!achievements.length ? <div className="panel-row">Aun no hay insignias desbloqueadas.</div> : null}
              </div>
            </section>

            {isOwnProfile ? (
              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Seguimiento personal</p>
                    <h2 className="section-title">Misiones, solicitudes y amigos</h2>
                  </div>
                </div>
                <div className="teacher-grid">
                  <div className="teacher-card">
                    <h3>Misiones</h3>
                    <div className="panel-list">
                      {missions.map((mission) => {
                        const progressPct =
                          mission.metric === "mastery"
                            ? Math.min((mission.progress / Math.max(mission.target, 0.0001)) * 100, 100)
                            : Math.min((mission.progress / Math.max(mission.target, 1)) * 100, 100);
                        return (
                          <div key={mission.code} className="panel-row panel-row--stacked">
                            <div>
                              <strong>{mission.title}</strong>
                              <p>{mission.description}</p>
                            </div>
                            <span className="reason-chip">{mission.subject}</span>
                            <div className="daily-goal-bar">
                              <div className="daily-goal-bar-fill" style={{ width: `${progressPct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                      {!missions.length ? <div className="panel-row">No hay misiones activas.</div> : null}
                    </div>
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
                            <IonButton
                              size="small"
                              fill="outline"
                              color="medium"
                              onClick={() => respondRequest(requestItem.id, false)}
                            >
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
            ) : null}

            {isOwnProfile ? (
              <section className="section-block">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Red social</p>
                    <h2 className="section-title">Amigos y rachas compartidas</h2>
                  </div>
                </div>
                <div className="teacher-grid">
                  <div className="teacher-card">
                    <h3>Amigos</h3>
                    <div className="panel-list">
                      {friends.map((friend) => (
                        <div key={friend.friend_id} className="panel-row panel-row--stacked">
                          <div>
                            <strong>{friend.friend_name}</strong>
                            <p>Codigo: {friend.friend_code || "Sin codigo"}</p>
                            {streakByFriendId.get(friend.friend_id) ? (
                              <p>Racha actual: {streakByFriendId.get(friend.friend_id)?.current_streak} dias</p>
                            ) : null}
                          </div>
                          <div className="panel-row__meta">
                            <IonButton
                              size="small"
                              fill="outline"
                              onClick={() => history.push(`/profile?student=${friend.friend_id}`)}
                            >
                              Ver perfil
                            </IonButton>
                            {!streakByFriendId.get(friend.friend_id) ? (
                              <IonButton size="small" onClick={() => startSharedStreak(friend.friend_id, friend.friend_name)}>
                                <IonIcon icon={peopleOutline} slot="start" />
                                Crear racha
                              </IonButton>
                            ) : (
                              <span className="reason-chip">En racha juntos</span>
                            )}
                          </div>
                        </div>
                      ))}
                      {!friends.length ? <div className="panel-row">Todavia no tienes amigos agregados.</div> : null}
                    </div>
                  </div>

                  <div className="teacher-card">
                    <h3>Rachas compartidas</h3>
                    <div className="panel-list">
                      {streaks.map((streak) => (
                        <div key={streak.id} className="panel-row">
                          <div>
                            <strong>{streak.title}</strong>
                            <p>{streak.friend_name}</p>
                          </div>
                          <span className="reason-chip">
                            {streak.current_streak} dias · mejor {streak.best_streak}
                          </span>
                        </div>
                      ))}
                      {!streaks.length ? <div className="panel-row">No hay rachas compartidas activas.</div> : null}
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            <IonButton expand="block" fill="outline" color="medium" onClick={() => history.push("/")}>
              <IonIcon icon={arrowBackOutline} slot="start" />
              Volver al inicio
            </IonButton>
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

import React, { useEffect } from "react";
import { IonSpinner, IonToast } from "@ionic/react";
import { useHistory, useLocation } from "react-router-dom";
import { setAuthFailureHandler } from "../lib/api";
import { useSession } from "../store/session";

export default function SessionCoordinator() {
  const history = useHistory();
  const location = useLocation();
  const {
    bootstrapping,
    sessionExpiredMessage,
    bootstrapSession,
    clearSession,
    dismissSessionNotice,
  } = useSession();

  useEffect(() => {
    setAuthFailureHandler((message) => {
      clearSession(message || "Tu sesion ha expirado. Inicia sesion nuevamente.");
      if (location.pathname !== "/login") {
        history.replace("/login");
      }
    });

    return () => {
      setAuthFailureHandler(null);
    };
  }, [clearSession, history, location.pathname]);

  useEffect(() => {
    bootstrapSession();
  }, [bootstrapSession]);

  return (
    <>
      {bootstrapping && (
        <div className="session-bootstrap">
          <IonSpinner />
          <p>Validando sesion...</p>
        </div>
      )}
      <IonToast
        isOpen={Boolean(sessionExpiredMessage)}
        message={sessionExpiredMessage || ""}
        duration={2400}
        color="warning"
        onDidDismiss={dismissSessionNotice}
      />
    </>
  );
}

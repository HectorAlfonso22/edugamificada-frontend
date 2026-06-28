import React from "react";
import { IonSpinner } from "@ionic/react";
import { Redirect, Route, RouteComponentProps, RouteProps } from "react-router-dom";
import { useSession } from "../store/session";

type GuardedRouteProps = RouteProps & {
  allowedRoles?: Array<"student" | "teacher">;
};

function RouteFallback() {
  return (
    <div className="auth-layout">
      <IonSpinner />
    </div>
  );
}

export function ProtectedRoute({
  allowedRoles,
  component: Component,
  render,
  ...rest
}: GuardedRouteProps) {
  const { bootstrapping, user } = useSession();

  return (
    <Route
      {...rest}
      render={(props) => {
        if (bootstrapping) {
          return <RouteFallback />;
        }
        if (!user) {
          return <Redirect to="/login" />;
        }
        if (allowedRoles?.length && !allowedRoles.includes(user.role)) {
          return <Redirect to={user.role === "teacher" ? "/teacher" : "/"} />;
        }
        if (Component) {
          const RoutedComponent = Component as React.ComponentType<RouteComponentProps>;
          return <RoutedComponent {...props} />;
        }
        if (render) {
          return render(props);
        }
        return null;
      }}
    />
  );
}

export function PublicOnlyRoute({
  component: Component,
  render,
  ...rest
}: RouteProps) {
  const { bootstrapping, user } = useSession();

  return (
    <Route
      {...rest}
      render={(props) => {
        if (bootstrapping) {
          return <RouteFallback />;
        }
        if (user) {
          return <Redirect to={user.role === "teacher" ? "/teacher" : "/"} />;
        }
        if (Component) {
          const RoutedComponent = Component as React.ComponentType<RouteComponentProps>;
          return <RoutedComponent {...props} />;
        }
        if (render) {
          return render(props);
        }
        return null;
      }}
    />
  );
}

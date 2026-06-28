import React from "react";
import { IonApp, IonRouterOutlet, setupIonicReact } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { Redirect, Route } from "react-router-dom";
import Home from "./pages/Home";
import Play from "./pages/Play";
import Report from "./pages/Report";
import Login from "./pages/Login";
import Register from "./pages/Register";
import TeacherPanel from "./pages/TeacherPanel";
import Profile from "./pages/Profile";
import Social from "./pages/Social";
import PlaySelect from "./pages/PlaySelect";
import SessionCoordinator from "./components/SessionCoordinator";
import { ProtectedRoute, PublicOnlyRoute } from "./components/RouteGuards";

import "@ionic/react/css/core.css";
import "@ionic/react/css/normalize.css";
import "@ionic/react/css/structure.css";
import "@ionic/react/css/typography.css";
import "@ionic/react/css/padding.css";
import "@ionic/react/css/float-elements.css";
import "@ionic/react/css/text-alignment.css";
import "@ionic/react/css/text-transformation.css";
import "@ionic/react/css/flex-utils.css";
import "@ionic/react/css/display.css";
import "./styles/global.css";

setupIonicReact();

export default function App() {
  return (
    <IonApp>
      <IonReactRouter>
        <SessionCoordinator />
        <IonRouterOutlet>
          <Route exact path="/" component={Home} />
          <PublicOnlyRoute exact path="/login" component={Login} />
          <PublicOnlyRoute exact path="/register" component={Register} />
          <ProtectedRoute exact path="/play" component={Play} allowedRoles={["student"]} />
          <ProtectedRoute exact path="/play-select" component={PlaySelect} allowedRoles={["student"]} />
          <ProtectedRoute exact path="/report" component={Report} allowedRoles={["student", "teacher"]} />
          <ProtectedRoute exact path="/profile" component={Profile} allowedRoles={["student"]} />
          <ProtectedRoute exact path="/social" component={Social} allowedRoles={["student"]} />
          <ProtectedRoute exact path="/teacher" component={TeacherPanel} allowedRoles={["teacher"]} />
          <Redirect to="/" />
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
}

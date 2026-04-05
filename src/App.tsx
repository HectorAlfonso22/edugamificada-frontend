import React from "react";
import { IonApp, IonRouterOutlet, setupIonicReact } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { Route, Redirect } from "react-router-dom";
import Home from "./pages/Home";
import Play from "./pages/Play";
import Report from "./pages/Report";
import Login from "./pages/Login";
import Register from "./pages/Register";
import TeacherPanel from "./pages/TeacherPanel";
import Profile from "./pages/Profile";
import Social from "./pages/Social";
import PlaySelect from "./pages/PlaySelect";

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
        <IonRouterOutlet>
          <Route exact path="/" component={Home} />
          <Route exact path="/login" component={Login} />
          <Route exact path="/register" component={Register} />
          <Route exact path="/play" component={Play} />
          <Route exact path="/play-select" component={PlaySelect} />
          <Route exact path="/report" component={Report} />
          <Route exact path="/profile" component={Profile} />
          <Route exact path="/social" component={Social} />
          <Route exact path="/teacher" component={TeacherPanel} />
          <Redirect to="/" />
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
}

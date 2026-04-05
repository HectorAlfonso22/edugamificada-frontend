import React from "react";
import { IonIcon } from "@ionic/react";
import { barChartOutline, homeOutline, peopleOutline, personCircleOutline, playCircleOutline } from "ionicons/icons";
import { useHistory, useLocation } from "react-router-dom";

export default function StudentMenu() {
  const history = useHistory();
  const location = useLocation();

  const items = [
    { label: "Inicio", path: "/", icon: homeOutline },
    { label: "Jugar", path: "/play-select", icon: playCircleOutline },
    { label: "Social", path: "/social", icon: peopleOutline },
    { label: "Progreso", path: "/report", icon: barChartOutline },
    { label: "Perfil", path: "/profile", icon: personCircleOutline },
  ];

  return (
    <div className="student-menu-shell">
      <nav className="student-menu" aria-label="Navegación del alumno">
        {items.map((item) => {
          const active = location.pathname === item.path;
        return (
          <button
            key={item.path}
            className={`student-menu__item ${active ? "student-menu__item--active" : ""}`}
            onClick={() => history.push(item.path)}
            type="button"
          >
            <IonIcon icon={item.icon} />
            <span>{item.label}</span>
          </button>
        );
        })}
      </nav>
    </div>
  );
}

import React from "react";
import { IonIcon } from "@ionic/react";
import { chevronForwardOutline } from "ionicons/icons";

type SubjectActionCardProps = {
  icon: string;
  title: string;
  description: string;
  eyebrow?: string;
  accent?: "math" | "language" | "neutral";
  onClick?: () => void;
};

export default function SubjectActionCard({
  icon,
  title,
  description,
  eyebrow,
  accent = "neutral",
  onClick,
}: SubjectActionCardProps) {
  return (
    <button type="button" className={`subject-action subject-action--${accent}`} onClick={onClick}>
      <div className="subject-action__badge">
        <IonIcon icon={icon} />
      </div>
      <div className="subject-action__content">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
      <div className="subject-action__tail">
        <span>Empezar leccion</span>
        <IonIcon icon={chevronForwardOutline} />
      </div>
    </button>
  );
}

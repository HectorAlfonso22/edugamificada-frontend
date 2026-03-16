import React from "react";
import { IonIcon } from "@ionic/react";
import { rocketOutline, trophyOutline, flameOutline } from "ionicons/icons";

type ProgressBarProps = {
  xp: number;
  level: number;
  accuracy?: number;
  currentStreak?: number;
  bestStreak?: number;
};

export default function ProgressBar({
  xp,
  level,
  accuracy,
  currentStreak,
  bestStreak,
}: ProgressBarProps) {
  const xpInLevel = xp % 100;
  const barValue = Math.min(Math.max(xpInLevel, 0), 100);

  return (
    <div className="progress-card">
      <div className="progress-card__header">
        <div>
          <p className="eyebrow">Nivel</p>
          <h3>{level}</h3>
        </div>
        <div>
          <p className="eyebrow">XP total</p>
          <h4>{xp}</h4>
        </div>
      </div>

      <div className="progress-card__bar">
        <div className="progress-card__bar-fill" style={{ width: `${barValue}%` }} />
      </div>
      <p className="progress-card__hint">
        Avance al siguiente nivel <strong>{barValue}%</strong>
      </p>

      {(accuracy !== undefined ||
        currentStreak !== undefined ||
        bestStreak !== undefined) && (
        <div className="progress-card__stats">
          {accuracy !== undefined && (
            <div>
              <span>
                <IonIcon icon={rocketOutline} />
                Precisión
              </span>
              <strong>{accuracy}%</strong>
            </div>
          )}
          {currentStreak !== undefined && (
            <div>
              <span>
                <IonIcon icon={flameOutline} />
                Racha
              </span>
              <strong>{currentStreak}</strong>
            </div>
          )}
          {bestStreak !== undefined && (
            <div>
              <span>
                <IonIcon icon={trophyOutline} />
                Mejor racha
              </span>
              <strong>{bestStreak}</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

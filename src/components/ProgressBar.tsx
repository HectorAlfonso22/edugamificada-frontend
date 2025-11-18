import React from "react";

type ProgressBarProps = {
  /** XP total acumulado del alumno */
  xp: number;
  /** Nivel actual (1 + floor(xp/100)) */
  level: number;
  /** Precisión en % (0–100) */
  accuracy?: number;
  /** Racha actual de respuestas correctas */
  currentStreak?: number;
  /** Racha máxima lograda */
  bestStreak?: number;
};

export default function ProgressBar({
  xp,
  level,
  accuracy,
  currentStreak,
  bestStreak,
}: ProgressBarProps) {
  // XP dentro del nivel actual (0–99)
  const xpInLevel = xp % 100;

  return (
    <div
      style={{
        background: "#f3f4f6",
        borderRadius: 12,
        padding: "12px 14px",
        marginBottom: 12,
        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 8,
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <strong style={{ fontSize: 16 }}>Nivel {level}</strong>
        <span style={{ opacity: 0.85 }}>XP total: {xp}</span>
      </div>

      {/* Barra de XP del nivel actual */}
      <div
        style={{
          height: 12,
          width: "100%",
          background: "#e5e7eb",
          borderRadius: 9999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${Math.min(Math.max(xpInLevel, 0), 100)}%`,
            height: "100%",
            background: "#3b82f6",
            transition: "width 300ms ease",
          }}
          title={`Progreso al siguiente nivel: ${xpInLevel}%`}
        />
      </div>

      {/* Métricas opcionales */}
      {(accuracy !== undefined ||
        currentStreak !== undefined ||
        bestStreak !== undefined) && (
        <div
          style={{
            display: "flex",
            gap: 12,
            marginTop: 8,
            fontSize: 13,
            flexWrap: "wrap",
          }}
        >
          {accuracy !== undefined && <span>🎯 Precisión: {accuracy}%</span>}
          {currentStreak !== undefined && <span>🔥 Racha: {currentStreak}</span>}
          {bestStreak !== undefined && <span>🏅 Mejor racha: {bestStreak}</span>}
        </div>
      )}
    </div>
  );
}

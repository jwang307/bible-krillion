import { useState, type FormEvent } from "react";
import type { GameSettings, Team } from "../types/game";

interface SettingsModalProps {
  settings: GameSettings;
  teams: readonly Team[];
  canResetGame: boolean;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onAddTeam: (name: string) => void;
  onRemoveTeam: (teamId: string) => void;
  onRenameTeam: (teamId: string, name: string) => void;
  onCycleTeamColor: (teamId: string) => void;
  onAdjustBonus: (teamId: string, delta: number) => void;
  onOpenTierShuffler: () => void;
  onResetGame: () => void;
  onClose: () => void;
}

const TIMER_OPTIONS = [15, 25, 45, 60, 0] as const;

export function SettingsModal({
  settings,
  teams,
  canResetGame,
  onUpdateSettings,
  onAddTeam,
  onRemoveTeam,
  onRenameTeam,
  onCycleTeamColor,
  onAdjustBonus,
  onOpenTierShuffler,
  onResetGame,
  onClose,
}: SettingsModalProps) {
  const [newTeam, setNewTeam] = useState("");

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    const trimmed = newTeam.trim();
    if (!trimmed) return;
    onAddTeam(trimmed);
    setNewTeam("");
  }

  return (
    <div
      className="ds-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Settings and Team Manager"
      onClick={onClose}
    >
      <div
        className="ds-modal ds-px-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid var(--color-line-strong)",
            paddingBottom: "12px",
            marginBottom: "18px",
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: "28px",
              letterSpacing: "0.18em",
              color: "var(--color-lumen-cyan)",
            }}
          >
            SETTINGS &amp; TEAMS
          </h2>
          <button
            type="button"
            className="btn-quiet"
            onClick={onClose}
            style={{ padding: "4px 12px", fontSize: "18px" }}
          >
            CLOSE ✕
          </button>
        </div>

        {/* Timer Duration */}
        <div style={{ marginBottom: "20px" }}>
          <div className="ds-micro-label" style={{ marginBottom: "8px" }}>
            ROUND TIMER
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {TIMER_OPTIONS.map((sec) => {
              const active = settings.timerSeconds === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  className="btn-quiet"
                  onClick={() => onUpdateSettings({ timerSeconds: sec })}
                  style={{
                    borderColor: active
                      ? "var(--color-lumen-pink)"
                      : "var(--color-line-strong)",
                    color: active ? "var(--color-lumen-pink)" : "var(--color-foam)",
                  }}
                >
                  {sec === 0 ? "OFF" : `${sec}S`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggles */}
        <div
          style={{
            display: "grid",
            gap: "10px",
            marginBottom: "22px",
          }}
        >
          <ToggleRow
            label="Answer corrections"
            description="Forgive minor spelling typos automatically"
            checked={settings.answerCorrections}
            onToggle={() =>
              onUpdateSettings({ answerCorrections: !settings.answerCorrections })
            }
          />
          <ToggleRow
            label="Sound effects"
            description="Retro 8-bit sonar pings and tier chimes"
            checked={settings.soundEnabled}
            onToggle={() =>
              onUpdateSettings({ soundEnabled: !settings.soundEnabled })
            }
          />
          <ToggleRow
            label="Low-power mode"
            description="Disable CRT scanlines and idle bobbing animations"
            checked={settings.lowPowerMode}
            onToggle={() =>
              onUpdateSettings({ lowPowerMode: !settings.lowPowerMode })
            }
          />
        </div>

        {/* Team Manager */}
        <div
          style={{
            borderTop: "1px solid var(--color-line-strong)",
            paddingTop: "16px",
            marginBottom: "18px",
          }}
        >
          <div className="ds-micro-label" style={{ marginBottom: "10px" }}>
            TEAMS &amp; BONUS ADJUSTMENTS
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
            {teams.map((team) => (
              <div
                key={team.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "rgba(16, 29, 51, 0.85)",
                  border: "1px solid var(--color-line)",
                  padding: "6px 10px",
                }}
              >
                <button
                  type="button"
                  onClick={() => onCycleTeamColor(team.id)}
                  title="Cycle color"
                  style={{
                    width: "16px",
                    height: "16px",
                    background: team.color,
                    border: "2px solid var(--color-abyss)",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                />
                <input
                  type="text"
                  value={team.name}
                  onChange={(e) => onRenameTeam(team.id, e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: "100px",
                    background: "transparent",
                    border: "none",
                    color: "var(--color-foam)",
                    fontSize: "20px",
                    outline: "none",
                  }}
                />
                <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <button
                    type="button"
                    className="btn-quiet"
                    onClick={() => onAdjustBonus(team.id, -10)}
                    style={{ padding: "2px 7px", fontSize: "15px" }}
                    title="Subtract 10 bonus points"
                  >
                    -10
                  </button>
                  <span
                    className="tabular-nums"
                    style={{
                      minWidth: "46px",
                      textAlign: "center",
                      fontSize: "16px",
                      color:
                        team.bonusPoints > 0
                          ? "var(--color-tier-krillion)"
                          : team.bonusPoints < 0
                            ? "var(--color-lumen-pink)"
                            : "var(--color-drift)",
                    }}
                  >
                    {team.bonusPoints >= 0 ? `+${team.bonusPoints}` : team.bonusPoints}
                  </span>
                  <button
                    type="button"
                    className="btn-quiet"
                    onClick={() => onAdjustBonus(team.id, 10)}
                    style={{ padding: "2px 7px", fontSize: "15px" }}
                    title="Add 10 bonus points"
                  >
                    +10
                  </button>
                </div>
                {teams.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveTeam(team.id)}
                    aria-label={`Remove ${team.name}`}
                    style={{
                      background: "transparent",
                      border: "1px solid var(--color-line-strong)",
                      color: "var(--color-drift)",
                      width: "26px",
                      height: "26px",
                      cursor: "pointer",
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAdd} style={{ display: "flex", gap: "8px" }}>
            <input
              type="text"
              className="ds-input"
              placeholder="add team..."
              value={newTeam}
              onChange={(e) => setNewTeam(e.target.value)}
              maxLength={28}
              style={{ fontSize: "19px", padding: "6px 10px" }}
            />
            <button
              type="submit"
              className="btn-quiet"
              disabled={!newTeam.trim()}
            >
              + ADD
            </button>
          </form>
        </div>

        {/* Rarity Tier Shuffler Shortcut */}
        <div
          style={{
            borderTop: "1px solid var(--color-line-strong)",
            paddingTop: "14px",
            marginBottom: canResetGame ? "14px" : "0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div>
            <div style={{ fontSize: "19px", color: "var(--color-foam)" }}>
              Rarity Tier Shuffler
            </div>
            <div style={{ fontSize: "15px", color: "var(--color-drift)" }}>
              Review all answers, shuffle tiers live, or export CSV
            </div>
          </div>
          <button
            type="button"
            className="btn-quiet"
            onClick={() => {
              onClose();
              onOpenTierShuffler();
            }}
            style={{
              borderColor: "var(--color-lumen-cyan)",
              color: "var(--color-lumen-cyan)",
              whiteSpace: "nowrap",
            }}
          >
            SHUFFLE TIERS ⇅
          </button>
        </div>

        {/* Reset / Return to Surface */}
        {canResetGame && (
          <div
            style={{
              borderTop: "1px solid var(--color-line-strong)",
              paddingTop: "14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <span style={{ color: "var(--color-drift)", fontSize: "17px" }}>
              End current dive and return to title screen
            </span>
            <button
              type="button"
              className="btn-quiet"
              onClick={() => {
                onResetGame();
                onClose();
              }}
              style={{
                borderColor: "var(--color-lumen-pink)",
                color: "var(--color-lumen-pink)",
              }}
            >
              SURFACE / RESET
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        background: "rgba(16, 29, 51, 0.65)",
        border: "1px solid var(--color-line)",
        padding: "10px 12px",
      }}
    >
      <div>
        <div style={{ fontSize: "20px", color: "var(--color-foam)" }}>{label}</div>
        <div style={{ fontSize: "15px", color: "var(--color-drift)" }}>{description}</div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={checked}
        style={{
          minWidth: "62px",
          padding: "5px 12px",
          border: `2px solid ${checked ? "var(--color-lumen-cyan)" : "var(--color-line-strong)"}`,
          background: checked ? "rgba(77, 227, 255, 0.16)" : "var(--color-abyss)",
          color: checked ? "var(--color-lumen-cyan)" : "var(--color-drift)",
          fontSize: "17px",
          letterSpacing: "0.14em",
          cursor: "pointer",
        }}
      >
        {checked ? "ON" : "OFF"}
      </button>
    </div>
  );
}

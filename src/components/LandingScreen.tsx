import { useState, type FormEvent } from "react";
import type { GameSettings, Team } from "../types/game";
import { SCORED_TIERS, TIER_META } from "../engine/scoring";
import { TierSprite } from "./PixelSprites";

interface LandingScreenProps {
  teams: readonly Team[];
  promptCount: number;
  settings: GameSettings;
  onAddTeam: (name: string) => void;
  onRemoveTeam: (teamId: string) => void;
  onRenameTeam: (teamId: string, name: string) => void;
  onCycleTeamColor: (teamId: string) => void;
  onBeginDescent: () => void;
  onOpenSettings: () => void;
}

const TITLE_LETTERS = "KRILLION".split("");

export function LandingScreen({
  teams,
  promptCount,
  settings,
  onAddTeam,
  onRemoveTeam,
  onRenameTeam,
  onCycleTeamColor,
  onBeginDescent,
  onOpenSettings,
}: LandingScreenProps) {
  const [showRules, setShowRules] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");

  function handleAddTeam(e: FormEvent) {
    e.preventDefault();
    const cleaned = newTeamName.trim();
    if (!cleaned) return;
    onAddTeam(cleaned);
    setNewTeamName("");
  }

  return (
    <main
      style={{
        position: "relative",
        zIndex: 12,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Upper Sky Hero Area — positioned cleanly above the smooth waterline & boat (~53% down) */}
      <section
        style={{
          height: "46vh",
          minHeight: "220px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px 16px 8px",
          textAlign: "center",
        }}
      >
        <h1 className="ds-logo" aria-label="KRILLION">
          {TITLE_LETTERS.map((ch, idx) => (
            <span
              key={idx}
              className="ds-logo-letter"
              style={{ animationDelay: `${idx * 0.16}s` }}
            >
              {ch}
            </span>
          ))}
        </h1>
        <p className="ds-subtitle">THE BIBLE DIVE</p>
        <p className="ds-tagline">
          {promptCount} prompts ·{" "}
          {settings.timerSeconds > 0
            ? `${settings.timerSeconds} seconds each`
            : "untimed"}{" "}
          · rarer answers sink deeper
        </p>
      </section>

      {/* Bottom Underwater Dock — sits below the waterline, fish, and hovering krill */}
      <section
        style={{
          width: "100%",
          background:
            "linear-gradient(180deg, rgba(11, 21, 38, 0) 0%, rgba(5, 10, 20, 0.84) 22%, rgba(5, 10, 20, 0.96) 100%)",
          padding: "24px 16px 14px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div style={{ maxWidth: "580px", width: "100%" }}>
          {/* How to Play Toggle */}
          <div style={{ marginBottom: "10px" }}>
            <button
              type="button"
              onClick={() => setShowRules((prev) => !prev)}
              style={{
                background: "transparent",
                border: "none",
                color: "rgba(210, 228, 250, 0.85)",
                padding: "4px 2px",
                fontSize: "17px",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              {showRules ? "▾ HOW TO PLAY" : "▸ HOW TO PLAY"}
            </button>
          </div>

          {/* Collapsible How to Play Panel */}
          {showRules && (
            <div
              className="ds-px-sm anim-reveal"
              style={{
                background: "rgba(11, 21, 38, 0.96)",
                border: "2px solid var(--color-line-strong)",
                padding: "14px 16px",
                marginBottom: "14px",
              }}
            >
              <p
                style={{
                  margin: "0 0 10px",
                  color: "var(--color-foam)",
                  fontSize: "19px",
                  lineHeight: 1.28,
                }}
              >
                Answer each Bible prompt with the{" "}
                <strong style={{ color: "var(--color-lumen-cyan)" }}>
                  rarest valid answer
                </strong>{" "}
                you can think of. Rarer answers sink up to{" "}
                <strong style={{ color: "var(--color-tier-krillion)" }}>
                  1,000m
                </strong>{" "}
                per round!
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                  gap: "6px",
                }}
              >
                {SCORED_TIERS.map((tierId) => {
                  const meta = TIER_META[tierId];
                  return (
                    <div
                      key={tierId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        background: "rgba(16, 29, 51, 0.85)",
                        border: "1px solid var(--color-line)",
                        padding: "5px 8px",
                      }}
                    >
                      <TierSprite tier={tierId} size={22} />
                      <div>
                        <div
                          style={{
                            color: meta.color,
                            fontSize: "15px",
                            letterSpacing: "0.08em",
                            lineHeight: 1,
                          }}
                        >
                          {meta.shortLabel.toUpperCase()}
                        </div>
                        <div
                          className="tabular-nums"
                          style={{ color: "var(--color-drift)", fontSize: "14px" }}
                        >
                          +{meta.points} pts · {meta.depthMeters}m
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compact Cyan-Framed Team Roster Card (mirrors krillion.io's Puffer Party card slot) */}
          <div style={{ marginBottom: "12px" }}>
            <div
              style={{
                display: "inline-block",
                background: "var(--color-lumen-cyan)",
                color: "var(--color-abyss)",
                fontSize: "13px",
                fontWeight: 700,
                letterSpacing: "0.18em",
                padding: "2px 9px",
                marginLeft: "12px",
                transform: "translateY(2px)",
              }}
            >
              YOUTH RETREAT · TEAM ROSTER ({teams.length})
            </div>

            <div
              style={{
                background: "rgba(11, 21, 38, 0.92)",
                border: "2px solid var(--color-lumen-cyan)",
                boxShadow: "0 0 20px rgba(77, 227, 255, 0.2)",
                padding: "12px 14px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  marginBottom: "10px",
                  maxHeight: "152px",
                  overflowY: "auto",
                }}
              >
                {teams.map((team, index) => (
                  <div
                    key={team.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "9px",
                      background: "rgba(16, 29, 51, 0.85)",
                      border: "1px solid var(--color-line-strong)",
                      padding: "4px 9px",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onCycleTeamColor(team.id)}
                      title="Cycle team color"
                      aria-label={`Change color for ${team.name}`}
                      style={{
                        width: "15px",
                        height: "15px",
                        background: team.color,
                        border: "2px solid var(--color-abyss)",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    />
                    <span
                      className="tabular-nums"
                      style={{ color: "var(--color-drift)", fontSize: "15px", minWidth: "22px" }}
                    >
                      #{index + 1}
                    </span>
                    <input
                      type="text"
                      value={team.name}
                      onChange={(e) => onRenameTeam(team.id, e.target.value)}
                      aria-label={`Team ${index + 1} name`}
                      style={{
                        flex: 1,
                        background: "transparent",
                        border: "none",
                        color: "var(--color-foam)",
                        fontSize: "20px",
                        outline: "none",
                        padding: "1px 4px",
                      }}
                    />
                    {teams.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveTeam(team.id)}
                        aria-label={`Remove ${team.name}`}
                        style={{
                          background: "transparent",
                          border: "1px solid var(--color-line-strong)",
                          color: "var(--color-drift)",
                          width: "24px",
                          height: "24px",
                          fontSize: "16px",
                          cursor: "pointer",
                          lineHeight: 1,
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddTeam} style={{ display: "flex", gap: "8px" }}>
                <input
                  type="text"
                  className="ds-input"
                  placeholder="add a team name..."
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  maxLength={28}
                  style={{ fontSize: "19px", padding: "6px 10px" }}
                />
                <button
                  type="submit"
                  className="btn-quiet"
                  disabled={!newTeamName.trim()}
                  style={{
                    whiteSpace: "nowrap",
                    fontSize: "17px",
                    padding: "6px 14px",
                    borderColor: "var(--color-lumen-cyan)",
                    color: "var(--color-lumen-cyan)",
                  }}
                >
                  + ADD TEAM
                </button>
              </form>
            </div>
          </div>

          {/* Primary BEGIN DESCENT Button (with subtle krillion.io breathing bob) */}
          <button
            type="button"
            className="btn-begin ds-btn-bob"
            disabled={teams.length === 0}
            onClick={onBeginDescent}
          >
            ▼ BEGIN DESCENT ▼
          </button>

          {/* Bottom Metadata Bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
              marginTop: "12px",
              color: "var(--color-drift)",
              fontSize: "15px",
              letterSpacing: "0.14em",
            }}
          >
            <span>
              RETREAT DIVE #1 · {teams.length === 1 ? "SOLO" : `${teams.length} TEAMS`}
            </span>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className="btn-quiet"
                onClick={onOpenSettings}
                style={{ fontSize: "14px", padding: "4px 10px" }}
              >
                TIMER: {settings.timerSeconds > 0 ? `${settings.timerSeconds}S` : "OFF"}
              </button>
              <button
                type="button"
                className="btn-quiet"
                onClick={onOpenSettings}
                style={{ fontSize: "14px", padding: "4px 10px" }}
              >
                SETTINGS ⚙
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

import { useState, type FormEvent } from "react";
import type { GameSettings, Team } from "../types/game";
import { SCORED_TIERS, TIER_META } from "../engine/scoring";
import { KrillSprite, TierSprite } from "./PixelSprites";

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
        zIndex: 10,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "clamp(26px, 5vh, 56px) 16px 36px",
      }}
    >
      {/* Sky Hero Title Area */}
      <div style={{ textAlign: "center", maxWidth: "700px", width: "100%" }}>
        <h1 className="ds-logo">KRILLION</h1>
        <p className="ds-subtitle">THE BIBLE DIVE</p>
        <p className="ds-tagline">
          {promptCount} prompts ·{" "}
          {settings.timerSeconds > 0
            ? `${settings.timerSeconds} seconds each`
            : "untimed"}{" "}
          · rarer answers sink deeper
        </p>
      </div>

      {/* Horizon Leaping Krill + How To Play Toggle */}
      <div
        style={{
          position: "relative",
          maxWidth: "560px",
          width: "100%",
          marginTop: "clamp(22px, 6vh, 64px)",
          marginBottom: "14px",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          padding: "0 8px",
        }}
      >
        <div className="anim-krill" style={{ marginLeft: "6px" }}>
          <KrillSprite size={62} />
        </div>

        <button
          type="button"
          onClick={() => setShowRules((prev) => !prev)}
          style={{
            background: "rgba(11, 21, 38, 0.72)",
            border: "1px solid rgba(77, 227, 255, 0.35)",
            color: "var(--color-foam)",
            padding: "5px 12px",
            fontSize: "17px",
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          {showRules ? "▾ HOW TO PLAY" : "▸ HOW TO PLAY"}
        </button>
      </div>

      {/* Collapsible How to Play Panel */}
      {showRules && (
        <section
          className="ds-px-sm anim-reveal"
          style={{
            maxWidth: "560px",
            width: "100%",
            background: "rgba(11, 21, 38, 0.95)",
            border: "2px solid var(--color-line-strong)",
            padding: "18px 20px",
            marginBottom: "18px",
          }}
        >
          <p
            style={{
              margin: "0 0 12px",
              color: "var(--color-foam)",
              fontSize: "20px",
              lineHeight: 1.3,
            }}
          >
            Answer each Bible prompt with the <strong style={{ color: "var(--color-lumen-cyan)" }}>rarest valid answer</strong>{" "}
            you can think of. Obvious picks float near the surface; deep cuts sink up to{" "}
            <strong style={{ color: "var(--color-tier-krillion)" }}>1,000m</strong> per round!
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "8px",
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
                    padding: "6px 10px",
                  }}
                >
                  <TierSprite tier={tierId} size={24} />
                  <div>
                    <div
                      style={{
                        color: meta.color,
                        fontSize: "16px",
                        letterSpacing: "0.08em",
                        lineHeight: 1,
                      }}
                    >
                      {meta.shortLabel.toUpperCase()}
                    </div>
                    <div
                      className="tabular-nums"
                      style={{ color: "var(--color-drift)", fontSize: "15px" }}
                    >
                      +{meta.points} pts · {meta.depthMeters}m
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Below-Waterline Team Setup Panel (styled like Krillion's cyan-framed feature card) */}
      <section
        style={{
          maxWidth: "560px",
          width: "100%",
          position: "relative",
          marginBottom: "18px",
        }}
      >
        <div
          style={{
            display: "inline-block",
            background: "var(--color-lumen-cyan)",
            color: "var(--color-abyss)",
            fontSize: "14px",
            fontWeight: 700,
            letterSpacing: "0.18em",
            padding: "2px 10px",
            marginLeft: "14px",
            transform: "translateY(2px)",
          }}
        >
          YOUTH RETREAT · TEAM ROSTER ({teams.length})
        </div>

        <div
          style={{
            background: "rgba(11, 21, 38, 0.94)",
            border: "2px solid var(--color-lumen-cyan)",
            boxShadow: "0 0 22px rgba(77, 227, 255, 0.22)",
            padding: "16px 18px",
          }}
        >
          {/* Team List */}
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px" }}>
            {teams.map((team, index) => (
              <div
                key={team.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  background: "rgba(16, 29, 51, 0.85)",
                  border: "1px solid var(--color-line-strong)",
                  padding: "6px 10px",
                }}
              >
                <button
                  type="button"
                  onClick={() => onCycleTeamColor(team.id)}
                  title="Cycle team color"
                  aria-label={`Change color for ${team.name}`}
                  style={{
                    width: "18px",
                    height: "18px",
                    background: team.color,
                    border: "2px solid var(--color-abyss)",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                />
                <span
                  className="tabular-nums"
                  style={{ color: "var(--color-drift)", fontSize: "16px", minWidth: "24px" }}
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
                    borderBottom: "1px solid transparent",
                    color: "var(--color-foam)",
                    fontSize: "22px",
                    outline: "none",
                    padding: "2px 4px",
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
                      width: "28px",
                      height: "28px",
                      fontSize: "18px",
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

          {/* Add Team Input */}
          <form onSubmit={handleAddTeam} style={{ display: "flex", gap: "8px" }}>
            <input
              type="text"
              className="ds-input"
              placeholder="add a team name..."
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              maxLength={28}
              style={{ fontSize: "21px", padding: "8px 12px" }}
            />
            <button
              type="submit"
              className="btn-quiet"
              disabled={!newTeamName.trim()}
              style={{
                whiteSpace: "nowrap",
                borderColor: "var(--color-lumen-cyan)",
                color: "var(--color-lumen-cyan)",
              }}
            >
              + ADD TEAM
            </button>
          </form>
        </div>
      </section>

      {/* Primary BEGIN DESCENT Button */}
      <div style={{ maxWidth: "560px", width: "100%" }}>
        <button
          type="button"
          className="btn-begin"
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
            marginTop: "14px",
            color: "var(--color-drift)",
            fontSize: "16px",
            letterSpacing: "0.14em",
          }}
        >
          <span>RETREAT DIVE #1 · {teams.length === 1 ? "SOLO" : `${teams.length} TEAMS`}</span>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="btn-quiet"
              onClick={onOpenSettings}
              style={{ fontSize: "15px", padding: "5px 12px" }}
            >
              TIMER: {settings.timerSeconds > 0 ? `${settings.timerSeconds}S` : "OFF"}
            </button>
            <button
              type="button"
              className="btn-quiet"
              onClick={onOpenSettings}
              style={{ fontSize: "15px", padding: "5px 12px" }}
            >
              SETTINGS ⚙
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

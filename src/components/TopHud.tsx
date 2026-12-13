import { useEffect, useRef, useState } from "react";
import type { RoundSubmission, TeamStanding } from "../types/game";
import { formatDepth } from "../engine/scoring";
import { IconMenu, IconSettings, IconSound, IconUsers } from "./PixelSprites";

interface TopHudProps {
  showPlayHud: boolean;
  promptIndex: number;
  totalPrompts: number;
  activeTeamId: string | null;
  liveOverride?: {
    teamId: string;
    depthMeters: number;
    totalPoints: number;
  } | null;
  scoreSlamNonce?: number;
  scoreSlamGold?: boolean;
  standings: readonly TeamStanding[];
  currentPromptSubmissions: Readonly<Record<string, RoundSubmission | undefined>>;
  soundEnabled: boolean;
  canSelectTeam: boolean;
  onSelectTeam: (teamId: string) => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onOpenHomeMenu: () => void;
}

export function TopHud({
  showPlayHud,
  promptIndex,
  totalPrompts,
  activeTeamId,
  liveOverride = null,
  scoreSlamNonce = 0,
  scoreSlamGold = false,
  standings,
  currentPromptSubmissions,
  soundEnabled,
  canSelectTeam,
  onSelectTeam,
  onToggleSound,
  onOpenSettings,
  onOpenHomeMenu,
}: TopHudProps) {
  const activeStanding =
    standings.find((s) => s.team.id === activeTeamId) ?? standings[0];
  const useOverride =
    liveOverride !== null && liveOverride.teamId === activeStanding?.team.id;
  const displayDepth = useOverride
    ? liveOverride.depthMeters
    : activeStanding
      ? activeStanding.depthMeters
      : 0;
  const targetScore = useOverride
    ? liveOverride.totalPoints
    : activeStanding
      ? activeStanding.totalPoints
      : 0;

  // Smooth quartic ease-out score counter (exact krillion.io HUD score animation!)
  const [animatedScore, setAnimatedScore] = useState(targetScore);
  const prevScoreRef = useRef(targetScore);
  const prevTeamRef = useRef(activeTeamId);

  useEffect(() => {
    if (prevTeamRef.current !== activeTeamId) {
      prevTeamRef.current = activeTeamId;
      prevScoreRef.current = targetScore;
      setAnimatedScore(targetScore);
      return;
    }
    const from = prevScoreRef.current;
    const to = targetScore;
    if (from === to) return;

    const dur = scoreSlamGold ? 950 : 650;
    const start = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      const val = Math.round(from + (to - from) * eased);
      setAnimatedScore(val);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        prevScoreRef.current = to;
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevScoreRef.current = to;
    };
  }, [targetScore, activeTeamId, scoreSlamGold]);

  const displayScore = useOverride ? targetScore : animatedScore;

  return (
    <header style={{ position: "relative", zIndex: 35 }}>
      {/* Corner Chrome Controls (sit cleanly below DEPTH/SCORE pods during play, matching krillion.io) */}
      <div
        style={{
          position: "fixed",
          top: showPlayHud ? "94px" : "14px",
          left: "14px",
          zIndex: 50,
          display: "flex",
          gap: "8px",
        }}
      >
        <button
          type="button"
          className="ds-chrome-btn"
          onClick={onOpenHomeMenu}
          title="Menu & Settings"
          aria-label="Open menu"
        >
          <IconMenu />
        </button>
      </div>

      <div
        style={{
          position: "fixed",
          top: showPlayHud ? "94px" : "14px",
          right: "14px",
          zIndex: 50,
          display: "flex",
          flexDirection: "column",
          gap: "6px",
        }}
      >
        <button
          type="button"
          className="ds-chrome-btn"
          onClick={onToggleSound}
          title={soundEnabled ? "Mute sound" : "Enable sound"}
          aria-label={soundEnabled ? "Turn sound off" : "Turn sound on"}
        >
          <IconSound enabled={soundEnabled} />
        </button>
        <button
          type="button"
          className="ds-chrome-btn"
          onClick={onOpenSettings}
          title="Settings & Teams"
          aria-label="Open settings and team manager"
        >
          <IconSettings />
        </button>
      </div>

      {/* Active Play HUD */}
      {showPlayHud && (
        <>
          <div className="ds-hud">
            <div className="ds-pod ds-px-sm">
              <div className="ds-pod-label">DEPTH</div>
              <div className="ds-pod-val-cyan tabular-nums">
                {formatDepth(displayDepth)}
              </div>
            </div>

            <div className="ds-dots-wrap">
              <div className="ds-dots" aria-label={`Prompt ${promptIndex + 1} of ${totalPrompts}`}>
                {Array.from({ length: totalPrompts }, (_, idx) => {
                  const status =
                    idx < promptIndex
                      ? "done"
                      : idx === promptIndex
                        ? "active"
                        : "";
                  return <span key={idx} className={`ds-dot ${status}`} />;
                })}
              </div>
              <div className="ds-micro-label">
                PROMPT {promptIndex + 1} OF {totalPrompts}
              </div>
            </div>

            <div className="ds-pod ds-px-sm" style={{ textAlign: "right" }}>
              <div className="ds-pod-label">SCORE</div>
              <div
                key={scoreSlamNonce > 0 ? `slam-${scoreSlamNonce}` : "steady"}
                className={`ds-pod-val-pink tabular-nums ${
                  scoreSlamNonce > 0 && scoreSlamGold ? "ds-score-slam" : ""
                }`}
              >
                {displayScore}
              </div>
            </div>
          </div>

          {/* Multi-Team Live Scoreboard Strip */}
          {standings.length > 1 && (
            <div
              style={{
                maxWidth: "780px",
                margin: "12px auto 0",
                padding: "0 64px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: "8px",
                  alignItems: "center",
                }}
              >
                {standings.map((standing) => {
                  const sub = currentPromptSubmissions[standing.team.id];
                  const isActive = standing.team.id === activeTeamId;
                  return (
                    <button
                      key={standing.team.id}
                      type="button"
                      disabled={!canSelectTeam}
                      onClick={() => {
                        if (canSelectTeam) {
                          onSelectTeam(standing.team.id);
                        }
                      }}
                      className="ds-px-sm"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "6px 12px",
                        background: isActive
                          ? "rgba(22, 42, 74, 0.96)"
                          : "rgba(11, 21, 38, 0.88)",
                        border: isActive
                          ? `2px solid ${standing.team.color}`
                          : "1px solid rgba(77, 227, 255, 0.2)",
                        boxShadow: isActive
                          ? `0 0 14px ${standing.team.color}55`
                          : "none",
                        cursor: canSelectTeam ? "pointer" : "default",
                        fontSize: "18px",
                      }}
                    >
                      <span
                        style={{
                          width: "10px",
                          height: "10px",
                          background: standing.team.color,
                          display: "inline-block",
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ color: "var(--color-foam)" }}>
                        {standing.team.name}
                      </span>
                      <span
                        className="tabular-nums"
                        style={{
                          color: "var(--color-lumen-pink)",
                          fontWeight: 700,
                        }}
                      >
                        {standing.totalPoints}
                      </span>
                      <span
                        className="tabular-nums"
                        style={{
                          color: "var(--color-lumen-cyan)",
                          fontSize: "15px",
                          opacity: 0.85,
                        }}
                      >
                        -{formatDepth(standing.depthMeters)}
                      </span>
                      {sub ? (
                        <span
                          className="tabular-nums"
                          style={{
                            fontSize: "14px",
                            padding: "1px 5px",
                            background:
                              sub.points > 0
                                ? "rgba(255, 209, 102, 0.16)"
                                : "rgba(125, 147, 184, 0.18)",
                            color:
                              sub.points > 0
                                ? "var(--color-tier-krillion)"
                                : "var(--color-drift)",
                          }}
                        >
                          {sub.points > 0 ? `+${sub.points}` : "0"}
                        </span>
                      ) : isActive ? (
                        <span
                          style={{
                            fontSize: "13px",
                            letterSpacing: "0.08em",
                            color: standing.team.color,
                          }}
                        >
                          ● UP
                        </span>
                      ) : null}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={onOpenSettings}
                  title="Manage teams"
                  style={{
                    background: "rgba(11, 21, 38, 0.72)",
                    border: "1px solid var(--color-line-strong)",
                    color: "var(--color-drift)",
                    padding: "6px 8px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    fontSize: "15px",
                    cursor: "pointer",
                  }}
                >
                  <IconUsers />
                  <span>EDIT</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </header>
  );
}

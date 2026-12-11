import { useEffect, useRef, useState, type FormEvent } from "react";
import type { GamePrompt, Team } from "../types/game";

export interface RejectionState {
  readonly message: string;
  readonly suggestion: string | null;
  readonly rawInput: string;
  readonly nonce: number;
}

interface ActiveRoundProps {
  mode: "descending" | "answering";
  prompt: GamePrompt;
  promptIndex: number;
  totalPrompts: number;
  activeTeam: Team;
  totalTeams: number;
  answeredCount: number;
  timerSeconds: number;
  secondsLeft: number;
  timerPaused: boolean;
  rejection: RejectionState | null;
  onClearRejection: () => void;
  onSkipDescending: () => void;
  onTogglePause: () => void;
  onResetTimer: () => void;
  onSubmitAnswer: (rawInput: string, options?: { force?: boolean }) => void;
}

export function ActiveRound({
  mode,
  prompt,
  promptIndex,
  totalPrompts,
  activeTeam,
  totalTeams,
  answeredCount,
  timerSeconds,
  secondsLeft,
  timerPaused,
  rejection,
  onClearRejection,
  onSkipDescending,
  onTogglePause,
  onResetTimer,
  onSubmitAnswer,
}: ActiveRoundProps) {
  const [input, setInput] = useState("");
  const [countdown, setCountdown] = useState(2);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset input whenever active team or prompt changes
  useEffect(() => {
    setInput("");
    if (mode === "answering") {
      inputRef.current?.focus();
    }
  }, [activeTeam.id, prompt.id, mode]);

  // Brief 2-second descending countdown pill
  useEffect(() => {
    if (mode !== "descending") {
      setCountdown(2);
      return;
    }
    setCountdown(2);
    const t1 = window.setTimeout(() => setCountdown(1), 650);
    const t2 = window.setTimeout(() => onSkipDescending(), 1300);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [mode, promptIndex, onSkipDescending]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    onSubmitAnswer(trimmed);
    if (!trimmed) {
      setInput("");
    }
  }

  const isTimed = timerSeconds > 0;
  const isHot = isTimed && secondsLeft <= 5 && secondsLeft > 0;
  const fusePct = isTimed
    ? Math.max(0, Math.min(100, (secondsLeft / timerSeconds) * 100))
    : 100;

  if (mode === "descending") {
    return (
      <main
        style={{
          position: "relative",
          zIndex: 15,
          minHeight: "calc(100vh - 150px)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px 16px",
        }}
      >
        <button
          type="button"
          onClick={onSkipDescending}
          className="ds-px-sm anim-reveal"
          style={{
            background: "rgba(11, 21, 38, 0.92)",
            border: "2px solid var(--color-lumen-cyan)",
            padding: "16px 28px",
            fontSize: "24px",
            letterSpacing: "0.14em",
            color: "var(--color-foam)",
            cursor: "pointer",
            boxShadow: "0 0 24px rgba(77, 227, 255, 0.28)",
          }}
        >
          <span style={{ color: "var(--color-lumen-cyan)" }}>descending</span> ·{" "}
          {isTimed
            ? `the clock starts in ${countdown}`
            : `prompt ${promptIndex + 1} incoming`}
        </button>
      </main>
    );
  }

  return (
    <>
      <main
        style={{
          position: "relative",
          zIndex: 15,
          minHeight: "calc(100vh - 260px)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "28px 16px 140px",
        }}
      >
        <article className="ds-card ds-px anim-reveal">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                color: "var(--color-lumen-pink)",
                fontSize: "17px",
                letterSpacing: "0.24em",
                textTransform: "uppercase",
              }}
            >
              PROMPT {promptIndex + 1} OF {totalPrompts}
            </span>
            <span
              style={{
                color: "var(--color-drift)",
                fontSize: "15px",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                border: "1px solid var(--color-line-strong)",
                padding: "2px 8px",
              }}
            >
              {prompt.category}
            </span>
          </div>

          <h2 className="ds-prompt-text">{prompt.prompt}</h2>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <span
              style={{
                color: "var(--color-drift)",
                fontSize: "17px",
                letterSpacing: "0.14em",
              }}
            >
              ▼ rarer answers sink deeper ▼
            </span>

            {totalTeams > 1 && (
              <span
                style={{
                  fontSize: "16px",
                  letterSpacing: "0.1em",
                  color: "var(--color-drift)",
                }}
              >
                {answeredCount}/{totalTeams} TEAMS LOCKED
              </span>
            )}
          </div>
        </article>
      </main>

      {/* Bottom Answer Dock */}
      <div className="ds-dock">
        <div className="ds-dock-inner">
          {rejection && (
            <div className="ds-reject-banner" role="alert">
              <span>{rejection.message}</span>
              <div style={{ display: "inline-flex", gap: "8px", alignItems: "center" }}>
                {rejection.suggestion && (
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = rejection.suggestion!;
                      setInput("");
                      onSubmitAnswer(chosen);
                    }}
                    style={{
                      background: "rgba(77, 227, 255, 0.16)",
                      border: "1px solid var(--color-lumen-cyan)",
                      color: "var(--color-lumen-cyan)",
                      padding: "2px 10px",
                      fontSize: "16px",
                      letterSpacing: "0.08em",
                      cursor: "pointer",
                    }}
                  >
                    DID YOU MEAN &ldquo;{rejection.suggestion}&rdquo;?
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onSubmitAnswer(rejection.rawInput, { force: true });
                    setInput("");
                  }}
                  style={{
                    background: "transparent",
                    border: "1px solid rgba(255, 209, 102, 0.5)",
                    color: "var(--color-tier-krillion)",
                    padding: "2px 8px",
                    fontSize: "15px",
                    letterSpacing: "0.08em",
                    cursor: "pointer",
                  }}
                  title="Lock in anyway so the host can score it manually"
                >
                  HOST JUDGE →
                </button>
              </div>
            </div>
          )}

          {totalTeams > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
                padding: "0 2px",
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "18px",
                  letterSpacing: "0.12em",
                }}
              >
                <span
                  style={{
                    width: "10px",
                    height: "10px",
                    background: activeTeam.color,
                    display: "inline-block",
                  }}
                />
                <span style={{ color: "var(--color-drift)" }}>ENTERING FOR</span>
                <span style={{ color: activeTeam.color, fontWeight: 700 }}>
                  {activeTeam.name.toUpperCase()}
                </span>
              </div>

              {isTimed && (
                <div style={{ display: "inline-flex", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={onTogglePause}
                    style={{
                      background: "transparent",
                      border: "1px solid var(--color-line-strong)",
                      color: timerPaused
                        ? "var(--color-tier-krillion)"
                        : "var(--color-drift)",
                      padding: "2px 8px",
                      fontSize: "14px",
                      letterSpacing: "0.12em",
                      cursor: "pointer",
                    }}
                  >
                    {timerPaused ? "▶ RESUME CLOCK" : "❚❚ PAUSE CLOCK"}
                  </button>
                  <button
                    type="button"
                    onClick={onResetTimer}
                    style={{
                      background: "transparent",
                      border: "1px solid var(--color-line-strong)",
                      color: "var(--color-drift)",
                      padding: "2px 8px",
                      fontSize: "14px",
                      letterSpacing: "0.12em",
                      cursor: "pointer",
                    }}
                    title="Reset timer for this team"
                  >
                    ↺ {timerSeconds}S
                  </button>
                </div>
              )}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            {/* Circular Sonar Radar Timer */}
            <button
              type="button"
              onClick={isTimed ? onTogglePause : undefined}
              className={`ds-sonar-scope ${isHot ? "hot" : ""} ${
                timerPaused || !isTimed ? "paused" : ""
              }`}
              title={
                isTimed
                  ? timerPaused
                    ? "Click to resume timer"
                    : "Click to pause timer"
                  : "Untimed mode"
              }
              aria-label={
                isTimed
                  ? `${secondsLeft} seconds remaining. Click to ${timerPaused ? "resume" : "pause"}.`
                  : "Untimed round"
              }
            >
              <span className="ds-sonar-sweep" aria-hidden="true" />
              <span className="ds-sonar-num tabular-nums">
                {isTimed ? secondsLeft : "∞"}
              </span>
            </button>

            {/* Input + Cyan Fuse Bar */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <input
                ref={inputRef}
                type="text"
                className={`ds-input ${rejection ? "ds-reject-shake" : ""}`}
                placeholder={`type one answer for ${activeTeam.name}…`}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (rejection) {
                    onClearRejection();
                  }
                }}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <div className="ds-fuse-track" aria-hidden="true">
                <div
                  className={`ds-fuse-fill ${isHot ? "hot" : ""}`}
                  style={{ width: `${fusePct}%` }}
                />
              </div>
            </div>

            {/* DIVE / PASS Submit Button */}
            <button
              type="submit"
              className="ds-dive-btn"
              style={{ minWidth: "98px" }}
            >
              {input.trim() ? "DIVE" : "PASS"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

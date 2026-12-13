import { useEffect, useRef } from "react";
import { TIER_META } from "../engine/scoring";
import type { RoundSubmission, Team } from "../types/game";
import { chipSwoop, tierEase } from "./OceanWorld";

interface SinkingViewProps {
  team: Team;
  isMultiTeam: boolean;
  submission: RoundSubmission;
  startTimeMs: number;
  durationMs: number;
  lowPowerMode: boolean;
  onProgress: (livePoints: number) => void;
  onComplete: () => void;
}

/**
 * Real krillion.io sinking plunge:
 * A notched pixel answer chip ("Answer" ▼) swoops and tilts downward at 60/120fps
 * directly via DOM transform (zero React re-renders per frame) while OceanWorld's
 * dual-canvas camera, tier threshold lines, particle bursts, and gliding Krill mascot
 * dive smoothly in lockstep.
 */
export function SinkingView({
  team,
  isMultiTeam,
  submission,
  startTimeMs,
  durationMs,
  lowPowerMode,
  onProgress,
  onComplete,
}: SinkingViewProps) {
  const chipRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);
  const lastReportedPtsRef = useRef(-1);

  const targetPoints = submission.points;
  const meta = TIER_META[submission.tier];
  const displayLabel = submission.matchedAnswer ?? submission.rawInput;

  useEffect(() => {
    completedRef.current = false;
    lastReportedPtsRef.current = -1;

    if (lowPowerMode || targetPoints <= 0) {
      onProgress(targetPoints);
      const quickTimer = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
      }, 220);
      return () => window.clearTimeout(quickTimer);
    }

    let rafId = 0;

    const tick = (now: number) => {
      if (completedRef.current) return;
      const elapsed = Math.max(0, now - startTimeMs);
      const t = Math.min(1, elapsed / Math.max(1, durationMs));
      const eased = tierEase(submission.tier, t);
      const currentPts = Math.round(eased * targetPoints);

      // Only notify parent when integer points actually change (avoids unnecessary React re-renders)
      if (currentPts !== lastReportedPtsRef.current) {
        lastReportedPtsRef.current = currentPts;
        onProgress(currentPts);
      }

      // Direct 60/120fps GPU-composited swoop & tilt on the falling answer chip
      const chipEl = chipRef.current;
      if (chipEl) {
        const swoop = chipSwoop(submission.tier, t);
        // Chip sits right at center Y (slightly leading into center at start, settling dead-center at landing)
        const leadOffsetY = (1 - eased) * -36;
        chipEl.style.transform = `translate3d(calc(-50% + ${swoop.dx.toFixed(
          2
        )}px), calc(-50% + ${leadOffsetY.toFixed(2)}px), 0) rotate(${swoop.rot.toFixed(
          2
        )}deg)`;
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        onProgress(targetPoints);
        completedRef.current = true;
        onComplete();
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    lowPowerMode,
    targetPoints,
    submission.tier,
    startTimeMs,
    durationMs,
    onProgress,
    onComplete,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!completedRef.current) {
          completedRef.current = true;
          onProgress(targetPoints);
          onComplete();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [targetPoints, onProgress, onComplete]);

  function handleSkip() {
    if (completedRef.current) return;
    completedRef.current = true;
    onProgress(targetPoints);
    onComplete();
  }

  return (
    <main
      onClick={handleSkip}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 15,
        cursor: "pointer",
        userSelect: "none",
      }}
      aria-live="polite"
    >
      {/* Plunging Answer Chip (exact krillion.io .ds-chip) */}
      <div
        ref={chipRef}
        className={`ds-chip ds-px-sm ${submission.tier === "krillion" ? "ds-chip-gold" : ""}`}
        style={{
          position: "fixed",
          left: "50%",
          top: "50%",
          transform: "translate3d(-50%, -50%, 0)",
          borderColor: meta.color,
          boxShadow: `0 0 26px ${meta.glowColor}, inset 0 0 14px ${meta.glowColor}`,
          willChange: "transform",
        }}
      >
        {isMultiTeam && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              fontSize: "14px",
              letterSpacing: "0.18em",
              color: team.color,
              marginBottom: "2px",
            }}
          >
            <span
              style={{
                width: "7px",
                height: "7px",
                background: team.color,
                display: "inline-block",
              }}
            />
            {team.name.toUpperCase()}
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            fontSize: "clamp(24px, 4.4vw, 34px)",
            color: "var(--color-foam)",
            whiteSpace: "nowrap",
          }}
        >
          <span>&ldquo;{displayLabel}&rdquo;</span>
          <span style={{ color: meta.color, fontSize: "20px" }}>▼</span>
        </div>

        {submission.wasCorrected && (
          <div
            style={{
              fontSize: "14px",
              color: "var(--color-lumen-cyan)",
              letterSpacing: "0.08em",
              marginTop: "2px",
              textAlign: "center",
            }}
          >
            corrected from &ldquo;{submission.rawInput}&rdquo;
          </div>
        )}
      </div>
    </main>
  );
}

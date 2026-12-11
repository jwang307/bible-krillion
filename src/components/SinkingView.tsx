import { useEffect, useRef, useState } from "react";
import { synth } from "../audio/synth";
import {
  formatDepth,
  METERS_PER_POINT,
  SCORED_TIERS,
  TIER_META,
} from "../engine/scoring";
import type { RoundSubmission, Team } from "../types/game";
import { KrillSprite } from "./PixelSprites";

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

const THRESHOLDS = SCORED_TIERS.map((tierId) => ({
  id: tierId,
  points: TIER_META[tierId].points,
  color: TIER_META[tierId].color,
}));

const TRAIL_BUBBLES = [
  { offsetX: -14, delay: "0ms", duration: "540ms", size: 5 },
  { offsetX: 8, delay: "130ms", duration: "480ms", size: 4 },
  { offsetX: -4, delay: "260ms", duration: "600ms", size: 6 },
  { offsetX: 16, delay: "90ms", duration: "520ms", size: 4 },
];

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
  const [livePoints, setLivePoints] = useState(0);
  const passedCountRef = useRef(0);
  const completedRef = useRef(false);

  const targetPoints = submission.points;

  useEffect(() => {
    completedRef.current = false;
    passedCountRef.current = 0;

    if (lowPowerMode || targetPoints <= 0) {
      onProgress(targetPoints);
      const quickTimer = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
      }, 240);
      return () => window.clearTimeout(quickTimer);
    }

    const holdAtBottomMs = 260;
    let rafId = 0;
    let holdTimer = 0;

    const tick = (now: number) => {
      if (completedRef.current) return;
      const elapsed = Math.max(0, now - startTimeMs);
      const t = Math.min(1, elapsed / Math.max(1, durationMs));
      // Matches OceanWorld's exact ease-out-cubic curve so HUD, ruler, and ocean stay 100% locked
      const eased = 1 - Math.pow(1 - t, 3.0);
      const currentPts = Math.round(eased * targetPoints);

      setLivePoints(currentPts);
      onProgress(currentPts);

      let crossed = 0;
      for (const th of THRESHOLDS) {
        if (currentPts >= th.points) {
          crossed += 1;
        }
      }
      if (crossed > passedCountRef.current) {
        passedCountRef.current = crossed;
        synth.playTierPass(crossed);
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setLivePoints(targetPoints);
        onProgress(targetPoints);
        holdTimer = window.setTimeout(() => {
          if (!completedRef.current) {
            completedRef.current = true;
            onComplete();
          }
        }, holdAtBottomMs);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(holdTimer);
    };
  }, [lowPowerMode, targetPoints, startTimeMs, durationMs, onProgress, onComplete]);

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

  const liveDepth = livePoints * METERS_PER_POINT;
  const activeTier =
    [...THRESHOLDS].reverse().find((th) => livePoints >= th.points) ??
    THRESHOLDS[0]!;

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
      {/* Answer label positioned cleanly above center plunge line */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "calc(50% - 104px)",
          transform: "translateX(-50%)",
          textAlign: "center",
          width: "min(90vw, 560px)",
          pointerEvents: "none",
        }}
      >
        {isMultiTeam && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "17px",
              letterSpacing: "0.18em",
              color: team.color,
              marginBottom: "4px",
            }}
          >
            <span
              style={{
                width: "9px",
                height: "9px",
                background: team.color,
                display: "inline-block",
              }}
            />
            {team.name.toUpperCase()}
          </div>
        )}

        <div
          style={{
            fontSize: "clamp(28px, 5vw, 38px)",
            color: "var(--color-foam)",
            textShadow: "0 0 18px rgba(5, 10, 20, 0.9)",
          }}
        >
          &ldquo;{submission.matchedAnswer ?? submission.rawInput}&rdquo;
        </div>

        {submission.wasCorrected && (
          <div
            style={{
              fontSize: "16px",
              color: "var(--color-lumen-cyan)",
              letterSpacing: "0.08em",
            }}
          >
            auto-corrected from &ldquo;{submission.rawInput}&rdquo;
          </div>
        )}
      </div>

      {/* Centered Open-Ocean Diving Krill pinned right on the 50% ruler/threshold axis */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
          pointerEvents: "none",
        }}
      >
        {TRAIL_BUBBLES.map((b, idx) => (
          <span
            key={idx}
            className="ds-krill-trail-bubble"
            style={{
              left: `calc(50% + ${b.offsetX}px)`,
              width: `${b.size}px`,
              height: `${b.size}px`,
              animationDelay: b.delay,
              animationDuration: b.duration,
            }}
          />
        ))}
        <div
          style={{
            transform: "rotate(120deg)",
            filter: `drop-shadow(0 0 18px ${activeTier.color})`,
            transition: "filter 160ms ease",
          }}
        >
          <KrillSprite size={68} />
        </div>
      </div>

      {/* Live Rolling Sink Depth Counter right below the diving krill */}
      <div
        className="tabular-nums"
        style={{
          position: "absolute",
          left: "50%",
          top: "calc(50% + 56px)",
          transform: "translateX(-50%)",
          textAlign: "center",
          pointerEvents: "none",
          whiteSpace: "nowrap",
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "baseline", gap: "14px" }}>
          <span
            style={{
              fontSize: "38px",
              color: "var(--color-lumen-cyan)",
              textShadow: "0 0 14px rgba(77, 227, 255, 0.55)",
            }}
          >
            -{formatDepth(liveDepth)}
          </span>
          <span
            style={{
              fontSize: "26px",
              color: activeTier.color,
              textShadow: `0 0 12px ${activeTier.color}88`,
            }}
          >
            +{livePoints} PTS
          </span>
        </div>
      </div>
    </main>
  );
}

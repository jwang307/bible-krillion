import { useEffect, useRef, useState } from "react";
import { synth } from "../audio/synth";
import { formatDepth, METERS_PER_POINT, SCORED_TIERS, TIER_META } from "../engine/scoring";
import type { RoundSubmission, Team } from "../types/game";
import { KrillSprite } from "./PixelSprites";

interface SinkingViewProps {
  team: Team;
  isMultiTeam: boolean;
  submission: RoundSubmission;
  lowPowerMode: boolean;
  onProgress: (livePoints: number) => void;
  onComplete: () => void;
}

const THRESHOLDS = SCORED_TIERS.map((tierId) => ({
  id: tierId,
  label: TIER_META[tierId].label,
  points: TIER_META[tierId].points,
  depthMeters: TIER_META[tierId].depthMeters,
  color: TIER_META[tierId].color,
}));

const BUBBLES = [
  { left: "26%", delay: "0ms", duration: "620ms", size: 6 },
  { left: "44%", delay: "140ms", duration: "540ms", size: 4 },
  { left: "56%", delay: "80ms", duration: "680ms", size: 7 },
  { left: "72%", delay: "220ms", duration: "590ms", size: 5 },
  { left: "36%", delay: "300ms", duration: "520ms", size: 5 },
  { left: "63%", delay: "190ms", duration: "640ms", size: 4 },
];

export function SinkingView({
  team,
  isMultiTeam,
  submission,
  lowPowerMode,
  onProgress,
  onComplete,
}: SinkingViewProps) {
  const [livePoints, setLivePoints] = useState(0);
  const passedCountRef = useRef(0);
  const completedRef = useRef(false);

  const targetPoints = submission.points;
  const targetDepth = submission.depthMeters;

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
      }, 280);
      return () => window.clearTimeout(quickTimer);
    }

    // Suspenseful duration scaled to how deep the answer sinks (1.3s for Plankton -> 2.8s for Krillion)
    const durationMs = 1150 + targetPoints * 16;
    const holdAtBottomMs = 340;
    const startTime = performance.now();
    let rafId = 0;
    let holdTimer = 0;

    const tick = (now: number) => {
      if (completedRef.current) return;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth ease-out-quartic so it plunges fast then glides past the deepest threshold
      const eased = 1 - Math.pow(1 - t, 3.2);
      const currentPts = Math.round(eased * targetPoints);

      setLivePoints(currentPts);
      onProgress(currentPts);

      // Fire ascending sonar blip each time a tier threshold line is crossed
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
  }, [lowPowerMode, targetPoints, onProgress, onComplete]);

  // Allow Enter or Space to skip directly to reveal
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
  const progressRatio = targetPoints > 0 ? livePoints / targetPoints : 1;

  // Vertical pixel scale: 3.4px per point so thresholds sweep cleanly across the 340px viewport shaft
  const pxPerPoint = 3.4;
  const krillCenterY = 128 + progressRatio * 48;

  return (
    <main
      onClick={handleSkip}
      style={{
        position: "relative",
        zIndex: 15,
        minHeight: "calc(100vh - 170px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px 16px 40px",
        cursor: "pointer",
        userSelect: "none",
      }}
      aria-live="polite"
    >
      {/* Header Answer Chip */}
      <div style={{ textAlign: "center", marginBottom: "14px" }}>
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
            {team.name.toUpperCase()} DIVING...
          </div>
        )}

        <div
          style={{
            fontSize: "clamp(28px, 5vw, 38px)",
            color: "var(--color-foam)",
            textShadow: "0 0 18px rgba(77, 227, 255, 0.35)",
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

      {/* Vertical Dive Shaft with Scrolling Tier Threshold Lines */}
      <div className="ds-dive-shaft ds-px">
        {/* Upward Speed Lines */}
        <div className="ds-speed-lines" aria-hidden="true" />

        {/* Rising Bubbles */}
        {BUBBLES.map((b, idx) => (
          <span
            key={idx}
            className="ds-dive-bubble"
            style={{
              left: b.left,
              width: `${b.size}px`,
              height: `${b.size}px`,
              animationDelay: b.delay,
              animationDuration: b.duration,
            }}
            aria-hidden="true"
          />
        ))}

        {/* Scrolling Dashed Tier Threshold Lines */}
        {THRESHOLDS.map((th) => {
          const offsetY = krillCenterY + (th.points - livePoints) * pxPerPoint;
          const isCrossed = livePoints >= th.points;
          if (offsetY < -40 || offsetY > 380) {
            return null;
          }
          return (
            <div
              key={th.id}
              className="ds-threshold-line"
              style={{
                top: `${offsetY}px`,
                borderColor: isCrossed ? th.color : "rgba(125, 147, 184, 0.35)",
                opacity: isCrossed ? 1 : 0.72,
              }}
            >
              <span
                className="tabular-nums"
                style={{
                  color: isCrossed ? th.color : "var(--color-drift)",
                  textShadow: isCrossed ? `0 0 12px ${th.color}` : "none",
                  background: "rgba(5, 10, 20, 0.85)",
                  padding: "0 10px",
                }}
              >
                {th.label} · {th.points}
              </span>
            </div>
          );
        })}

        {/* Diving Krill Mascot */}
        <div
          className="ds-diving-krill"
          style={{
            top: `${krillCenterY}px`,
            filter: `drop-shadow(0 0 18px ${activeTier.color})`,
          }}
        >
          <div style={{ transform: "rotate(120deg)" }}>
            <KrillSprite size={68} />
          </div>
        </div>

        {/* Bottom Gradient Fade */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "linear-gradient(180deg, rgba(5, 10, 20, 0.85) 0%, transparent 18%, transparent 82%, rgba(5, 10, 20, 0.92) 100%)",
          }}
          aria-hidden="true"
        />
      </div>

      {/* Live Rolling Depth & Score Counter */}
      <div
        className="tabular-nums"
        style={{
          marginTop: "16px",
          display: "flex",
          alignItems: "baseline",
          gap: "16px",
        }}
      >
        <span
          style={{
            fontSize: "42px",
            color: "var(--color-lumen-cyan)",
            textShadow: "0 0 16px rgba(77, 227, 255, 0.55)",
          }}
        >
          -{formatDepth(liveDepth)}
        </span>
        <span
          style={{
            fontSize: "28px",
            color: activeTier.color,
            textShadow: `0 0 12px ${activeTier.color}88`,
          }}
        >
          +{livePoints} PTS
        </span>
      </div>

      <div
        style={{
          marginTop: "4px",
          fontSize: "15px",
          letterSpacing: "0.16em",
          color: "var(--color-drift)",
        }}
      >
        SINKING TO {formatDepth(targetDepth)} · CLICK TO SKIP
      </div>
    </main>
  );
}

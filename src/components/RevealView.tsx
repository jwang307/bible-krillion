import { useState } from "react";
import type {
  GamePrompt,
  RarityTier,
  RoundSubmission,
  Team,
  TeamStanding,
} from "../types/game";
import { formatDepth, SCORED_TIERS, TIER_META } from "../engine/scoring";
import { TierSprite } from "./PixelSprites";

interface RevealViewProps {
  mode: "reveal" | "round_recap";
  prompt: GamePrompt;
  promptIndex: number;
  totalPrompts: number;
  revealedTeam: Team | null;
  submission: RoundSubmission | null;
  nextPendingTeam: Team | null;
  standings: readonly TeamStanding[];
  currentPromptSubmissions: Readonly<Record<string, RoundSubmission | undefined>>;
  onOverrideTier: (teamId: string, tier: RarityTier) => void;
  onReenterAnswer: (teamId: string) => void;
  onContinue: () => void;
}

export function RevealView({
  mode,
  prompt,
  promptIndex,
  totalPrompts,
  revealedTeam,
  submission,
  nextPendingTeam,
  standings,
  currentPromptSubmissions,
  onOverrideTier,
  onReenterAnswer,
  onContinue,
}: RevealViewProps) {
  const [showHostOverride, setShowHostOverride] = useState(false);

  const isFinalPrompt = promptIndex >= totalPrompts - 1;
  const isMultiTeam = standings.length > 1;

  if (mode === "round_recap") {
    return (
      <main
        style={{
          position: "relative",
          zIndex: 15,
          minHeight: "calc(100vh - 170px)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px 16px 48px",
          gap: "24px",
        }}
      >
        <section
          className="ds-card ds-px anim-reveal"
          style={{ maxWidth: "680px" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
              marginBottom: "6px",
            }}
          >
            <span
              style={{
                color: "var(--color-lumen-cyan)",
                fontSize: "19px",
                letterSpacing: "0.22em",
              }}
            >
              ROUND {promptIndex + 1} STANDINGS
            </span>
            <span
              style={{
                color: "var(--color-drift)",
                fontSize: "16px",
                letterSpacing: "0.08em",
              }}
            >
              {prompt.prompt}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              marginTop: "16px",
            }}
          >
            {standings.map((standing) => {
              const roundSub = currentPromptSubmissions[standing.team.id];
              const meta = TIER_META[roundSub ? roundSub.tier : "miss"];
              return (
                <div
                  key={standing.team.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "36px 36px 1fr auto auto",
                    alignItems: "center",
                    gap: "12px",
                    background: "rgba(11, 21, 38, 0.85)",
                    border: "1px solid var(--color-line-strong)",
                    padding: "10px 12px",
                  }}
                >
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: "24px",
                      color:
                        standing.rank === 1
                          ? "var(--color-tier-krillion)"
                          : "var(--color-drift)",
                    }}
                  >
                    #{standing.rank}
                  </span>

                  <TierSprite tier={meta.id} size={32} />

                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          width: "10px",
                          height: "10px",
                          background: standing.team.color,
                          display: "inline-block",
                        }}
                      />
                      <span style={{ fontSize: "23px", color: "var(--color-foam)" }}>
                        {standing.team.name}
                      </span>
                    </div>
                    <div style={{ fontSize: "17px", color: "var(--color-drift)" }}>
                      {roundSub?.matchedAnswer
                        ? `“${roundSub.matchedAnswer}”`
                        : roundSub?.rawInput
                          ? `“${roundSub.rawInput}” (missed)`
                          : "No answer"}
                      {" · "}
                      <span style={{ color: meta.color }}>
                        +{meta.points} pts
                      </span>
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }} className="tabular-nums">
                    <div
                      style={{
                        fontSize: "26px",
                        lineHeight: 1,
                        color: "var(--color-lumen-pink)",
                      }}
                    >
                      {standing.totalPoints}
                    </div>
                    <div
                      style={{
                        fontSize: "15px",
                        color: "var(--color-lumen-cyan)",
                      }}
                    >
                      -{formatDepth(standing.depthMeters)}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-quiet"
                    onClick={() => onReenterAnswer(standing.team.id)}
                    style={{ fontSize: "14px", padding: "4px 8px" }}
                  >
                    EDIT
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <button
          type="button"
          className="btn-descend-outline"
          onClick={onContinue}
        >
          {isFinalPrompt ? "SURFACE ▲" : "DESCEND ▼"}
        </button>
      </main>
    );
  }

  // Clean Krillion-style individual reveal
  if (!revealedTeam || !submission) {
    return null;
  }

  const meta = TIER_META[submission.tier];
  const displayQuote = submission.matchedAnswer ?? submission.rawInput;

  const ctaLabel = nextPendingTeam
    ? `NEXT TEAM: ${nextPendingTeam.name.toUpperCase()} ▶`
    : isMultiTeam
      ? "ROUND STANDINGS ▼"
      : isFinalPrompt
        ? "SURFACE ▲"
        : "DESCEND ▼";

  return (
    <main
      style={{
        position: "relative",
        zIndex: 15,
        minHeight: "calc(100vh - 170px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px 16px 56px",
        textAlign: "center",
      }}
    >
      <div className="ds-banner-in" style={{ maxWidth: "560px", width: "100%" }}>
        {isMultiTeam && (
          <div style={{ marginBottom: "14px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "4px 14px",
                background: "rgba(11, 21, 38, 0.9)",
                border: `1px solid ${revealedTeam.color}`,
                fontSize: "19px",
                letterSpacing: "0.14em",
                color: revealedTeam.color,
              }}
            >
              <span
                style={{
                  width: "9px",
                  height: "9px",
                  background: revealedTeam.color,
                  display: "inline-block",
                }}
              />
              {revealedTeam.name.toUpperCase()}
            </span>
          </div>
        )}

        {/* Creature Icon */}
        <div className="ds-icon-bob" style={{ marginBottom: "12px" }}>
          <TierSprite tier={submission.tier} size={82} />
        </div>

        {/* Tier Heading */}
        <h2
          style={{
            margin: "0 0 8px",
            fontSize: "clamp(44px, 8vw, 64px)",
            lineHeight: 0.95,
            letterSpacing: "0.14em",
            color: meta.color,
            textShadow: `0 0 24px ${meta.glowColor}`,
          }}
        >
          {meta.label}
        </h2>

        {/* Quoted Answer */}
        {displayQuote && (
          <div
            style={{
              fontSize: "30px",
              color: "var(--color-foam)",
              marginBottom: "6px",
            }}
          >
            &ldquo;{displayQuote}&rdquo;
          </div>
        )}

        {submission.wasCorrected && (
          <div
            style={{
              fontSize: "16px",
              color: "var(--color-lumen-cyan)",
              marginBottom: "6px",
              letterSpacing: "0.08em",
            }}
          >
            auto-corrected from &ldquo;{submission.rawInput}&rdquo;
          </div>
        )}

        {submission.wasHostOverride && (
          <div
            style={{
              fontSize: "16px",
              color: "var(--color-tier-krillion)",
              marginBottom: "6px",
              letterSpacing: "0.08em",
            }}
          >
            ★ host judge override
          </div>
        )}

        {/* Points + Sink Meters */}
        <div
          className="tabular-nums"
          style={{
            fontSize: "28px",
            letterSpacing: "0.08em",
          }}
        >
          <span style={{ color: meta.color }}>+{submission.points} PTS</span>
          <span style={{ color: "var(--color-drift)" }}> · </span>
          <span style={{ color: "var(--color-foam)" }}>
            sink {formatDepth(submission.depthMeters)}
          </span>
        </div>

        {/* Primary Continue CTA */}
        <div
          className="ds-rise-in"
          style={{
            marginTop: "28px",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <button
            type="button"
            className="btn-descend-outline"
            onClick={onContinue}
          >
            {ctaLabel}
          </button>
        </div>

        {/* Unobtrusive Host Controls Toggle */}
        <div
          style={{
            marginTop: "20px",
            display: "flex",
            justifyContent: "center",
            gap: "18px",
            fontSize: "16px",
            letterSpacing: "0.1em",
          }}
        >
          <button
            type="button"
            onClick={() => setShowHostOverride((prev) => !prev)}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--color-drift)",
              cursor: "pointer",
              padding: "2px 4px",
            }}
          >
            {showHostOverride ? "▾ hide host override" : "▸ host override"}
          </button>
          <button
            type="button"
            onClick={() => onReenterAnswer(revealedTeam.id)}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--color-drift)",
              cursor: "pointer",
              padding: "2px 4px",
            }}
          >
            re-type answer
          </button>
        </div>

        {showHostOverride && (
          <div
            style={{
              marginTop: "12px",
              padding: "10px 12px",
              background: "rgba(11, 21, 38, 0.85)",
              border: "1px solid var(--color-line-strong)",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            {(["miss", ...SCORED_TIERS] as const).map((tierId) => {
              const t = TIER_META[tierId];
              const isSelected = submission.tier === tierId;
              return (
                <button
                  key={tierId}
                  type="button"
                  onClick={() => onOverrideTier(revealedTeam.id, tierId)}
                  style={{
                    background: isSelected
                      ? `${t.color}28`
                      : "rgba(16, 29, 51, 0.9)",
                    border: `1px solid ${isSelected ? t.color : "var(--color-line-strong)"}`,
                    color: isSelected ? t.color : "var(--color-drift)",
                    padding: "4px 9px",
                    fontSize: "15px",
                    letterSpacing: "0.06em",
                    cursor: "pointer",
                  }}
                >
                  {t.shortLabel} ({t.points})
                </button>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

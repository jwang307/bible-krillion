import { useState } from "react";
import type {
  GamePrompt,
  RarityTier,
  ScoredTier,
  TeamStanding,
} from "../types/game";
import {
  BEARING_BRACKETS,
  formatDepth,
  formatShareText,
  getBearingBracket,
  SCORED_TIERS,
  TIER_META,
} from "../engine/scoring";
import { KrillSprite, TierSprite } from "./PixelSprites";

interface SummaryScreenProps {
  standings: readonly TeamStanding[];
  prompts: readonly GamePrompt[];
  onPlayAgain: () => void;
  onReturnToSurface: () => void;
}

export function SummaryScreen({
  standings,
  prompts,
  onPlayAgain,
  onReturnToSurface,
}: SummaryScreenProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    standings[0]?.team.id ?? ""
  );
  const [expandedPromptId, setExpandedPromptId] = useState<string | null>(null);
  const [catchSearch, setCatchSearch] = useState("");
  const [catchTierFilter, setCatchTierFilter] = useState<ScoredTier | "all">(
    "all"
  );
  const [copied, setCopied] = useState(false);

  const activeStanding =
    standings.find((s) => s.team.id === selectedTeamId) ?? standings[0];

  const maxScore = prompts.length * 100;
  const activeBearing = activeStanding
    ? getBearingBracket(activeStanding.totalPoints)
    : BEARING_BRACKETS[0]!;

  async function handleCopyResult() {
    const text = formatShareText({ standings, prompts });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  if (!activeStanding) {
    return null;
  }

  const winner = standings[0]!;
  const isMultiTeam = standings.length > 1;

  return (
    <main
      style={{
        position: "relative",
        zIndex: 15,
        maxWidth: "660px",
        width: "100%",
        margin: "0 auto",
        padding: "26px 16px 72px",
      }}
    >
      {/* Top Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "22px",
          paddingLeft: "48px",
          paddingRight: "48px",
        }}
      >
        <h1 className="ds-logo-sm">KRILLION</h1>
        <span
          style={{
            color: "var(--color-drift)",
            fontSize: "17px",
            letterSpacing: "0.22em",
          }}
        >
          DIVE COMPLETE
        </span>
      </div>

      {/* Hero Score / Winner Banner */}
      <section
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          marginBottom: "22px",
        }}
      >
        <div>
          {isMultiTeam && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                color: "var(--color-tier-krillion)",
                fontSize: "17px",
                letterSpacing: "0.2em",
                marginBottom: "4px",
              }}
            >
              <span>★ DEEPEST DIVERS:</span>
              <span style={{ color: winner.team.color }}>
                {winner.team.name.toUpperCase()}
              </span>
            </div>
          )}
          <div style={{ display: "flex", alignItems: "baseline", gap: "14px" }}>
            <span
              className="tabular-nums"
              style={{
                fontSize: "clamp(64px, 14vw, 94px)",
                lineHeight: 0.85,
                color: "var(--color-foam)",
              }}
            >
              {activeStanding.totalPoints}
            </span>
            <span
              className="tabular-nums"
              style={{
                fontSize: "26px",
                color: "var(--color-lumen-cyan)",
                textShadow: "0 0 12px rgba(77, 227, 255, 0.45)",
              }}
            >
              -{formatDepth(activeStanding.depthMeters)}
            </span>
          </div>
        </div>

        <div className="anim-krill">
          <KrillSprite size={68} />
        </div>
      </section>

      {/* Multi-Team Podium & Standings */}
      {isMultiTeam && (
        <section style={{ marginBottom: "28px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "10px",
            }}
          >
            <span
              style={{
                fontSize: "16px",
                letterSpacing: "0.22em",
                color: "var(--color-drift)",
                whiteSpace: "nowrap",
              }}
            >
              TEAM STANDINGS
            </span>
            <span
              style={{
                flex: 1,
                borderBottom: "1px dashed var(--color-line-strong)",
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {standings.map((standing) => {
              const selected = standing.team.id === activeStanding.team.id;
              const pct = Math.min(100, (standing.totalPoints / maxScore) * 100);
              const bearing = getBearingBracket(standing.totalPoints);
              return (
                <button
                  key={standing.team.id}
                  type="button"
                  onClick={() => setSelectedTeamId(standing.team.id)}
                  className="ds-px-sm"
                  style={{
                    width: "100%",
                    textAlign: "left",
                    background: selected
                      ? "rgba(22, 41, 72, 0.96)"
                      : "rgba(11, 21, 38, 0.86)",
                    border: selected
                      ? `2px solid ${standing.team.color}`
                      : "1px solid var(--color-line-strong)",
                    padding: "10px 14px",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      marginBottom: "6px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: "24px",
                          color:
                            standing.rank === 1
                              ? "var(--color-tier-krillion)"
                              : "var(--color-drift)",
                          minWidth: "30px",
                        }}
                      >
                        #{standing.rank}
                      </span>
                      <span
                        style={{
                          width: "12px",
                          height: "12px",
                          background: standing.team.color,
                          display: "inline-block",
                        }}
                      />
                      <span style={{ fontSize: "24px", color: "var(--color-foam)" }}>
                        {standing.team.name}
                      </span>
                      <span
                        style={{
                          fontSize: "14px",
                          letterSpacing: "0.12em",
                          color: TIER_META[bearing.id].color,
                          border: `1px solid ${TIER_META[bearing.id].color}55`,
                          padding: "1px 6px",
                        }}
                      >
                        {TIER_META[bearing.id].shortLabel.toUpperCase()}
                      </span>
                    </div>

                    <div className="tabular-nums" style={{ textAlign: "right" }}>
                      <span
                        style={{
                          fontSize: "26px",
                          color: "var(--color-lumen-pink)",
                          marginRight: "10px",
                        }}
                      >
                        {standing.totalPoints} pts
                      </span>
                      <span
                        style={{
                          fontSize: "19px",
                          color: "var(--color-lumen-cyan)",
                        }}
                      >
                        -{formatDepth(standing.depthMeters)}
                      </span>
                    </div>
                  </div>

                  {/* Depth bar */}
                  <div
                    style={{
                      height: "5px",
                      background: "rgba(5, 10, 20, 0.8)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: standing.team.color,
                        boxShadow: `0 0 10px ${standing.team.color}`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* DIVE LOG · DEEPER = RARER */}
      <section style={{ marginBottom: "28px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "14px",
          }}
        >
          <span
            style={{
              fontSize: "16px",
              letterSpacing: "0.22em",
              color: "var(--color-drift)",
              whiteSpace: "nowrap",
            }}
          >
            DIVE LOG · DEEPER = RARER
            {isMultiTeam ? ` (${activeStanding.team.name.toUpperCase()})` : ""}
          </span>
          <span
            style={{
              flex: 1,
              borderBottom: "1px dashed var(--color-line-strong)",
            }}
          />
        </div>

        <div
          style={{
            position: "relative",
            height: "230px",
            padding: "8px 12px 30px 44px",
            background: "rgba(5, 10, 20, 0.5)",
            border: "1px solid var(--color-line)",
          }}
        >
          {/* Horizontal gridlines */}
          {[0, 25, 50, 75, 100].map((val) => {
            const topPct = val;
            return (
              <div
                key={val}
                style={{
                  position: "absolute",
                  left: "44px",
                  right: "12px",
                  top: `calc(16px + ${(topPct / 100) * 165}px)`,
                  borderTop: "1px dashed rgba(125, 147, 184, 0.22)",
                }}
              >
                <span
                  className="tabular-nums"
                  style={{
                    position: "absolute",
                    left: "-40px",
                    top: "-9px",
                    fontSize: "14px",
                    color: "var(--color-drift)",
                  }}
                >
                  {val === 0 ? "0m" : `-${val}`}
                </span>
              </div>
            );
          })}

          {/* Vertical drop lines per prompt */}
          <div
            style={{
              position: "relative",
              height: "100%",
              display: "grid",
              gridTemplateColumns: `repeat(${prompts.length}, 1fr)`,
              alignItems: "start",
            }}
          >
            {prompts.map((prompt, idx) => {
              const sub = activeStanding.submissions[idx] ?? null;
              const tier: RarityTier = sub ? sub.tier : "miss";
              const meta = TIER_META[tier];
              const dropPx = (meta.points / 100) * 165;
              return (
                <div
                  key={prompt.id}
                  style={{
                    position: "relative",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  {/* Vertical drop stem */}
                  <div
                    style={{
                      position: "absolute",
                      top: "8px",
                      width: "2px",
                      height: `${Math.max(2, dropPx)}px`,
                      background: `linear-gradient(180deg, transparent, ${meta.color})`,
                    }}
                  />
                  {/* Sprite at drop depth */}
                  <div
                    title={`Prompt ${idx + 1}: ${sub?.matchedAnswer ?? "Miss"} (+${meta.points})`}
                    style={{
                      position: "absolute",
                      top: `${Math.max(0, dropPx - 4)}px`,
                    }}
                  >
                    <TierSprite tier={tier} size={28} />
                  </div>
                  {/* Round index */}
                  <span
                    className="tabular-nums"
                    style={{
                      position: "absolute",
                      bottom: "-22px",
                      fontSize: "15px",
                      color: "var(--color-drift)",
                    }}
                  >
                    {idx + 1}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* THE BEARING Legend */}
      <section style={{ marginBottom: "28px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "10px",
          }}
        >
          <span
            style={{
              fontSize: "16px",
              letterSpacing: "0.22em",
              color: "var(--color-drift)",
            }}
          >
            THE BEARING
          </span>
          <span
            style={{
              flex: 1,
              borderBottom: "1px dashed var(--color-line-strong)",
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          {BEARING_BRACKETS.map((bracket) => {
            const isMatch = bracket.id === activeBearing.id;
            const meta = TIER_META[bracket.id];
            return (
              <div
                key={bracket.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "32px 84px 1fr",
                  alignItems: "center",
                  gap: "10px",
                  padding: "9px 8px",
                  borderBottom: "1px solid var(--color-line)",
                  background: isMatch ? "rgba(255, 255, 255, 0.04)" : "transparent",
                }}
              >
                <TierSprite tier={bracket.id} size={24} />
                <span
                  className="tabular-nums"
                  style={{
                    color: meta.color,
                    fontSize: "19px",
                    fontWeight: isMatch ? 700 : 400,
                  }}
                >
                  {bracket.rangeLabel}
                </span>
                <span
                  style={{
                    color: isMatch ? "var(--color-foam)" : "var(--color-drift)",
                    fontSize: "19px",
                  }}
                >
                  {bracket.description}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Primary Action Buttons */}
      <section
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          marginBottom: "34px",
        }}
      >
        <button
          type="button"
          className="ds-dive-btn"
          style={{ width: "100%", padding: "15px 24px" }}
          onClick={handleCopyResult}
        >
          {copied ? "COPIED TO CLIPBOARD ✓" : "COPY RESULT"}
        </button>

        <button
          type="button"
          className="ds-dive-btn-cyan"
          style={{ width: "100%", padding: "15px 24px" }}
          onClick={onPlayAgain}
        >
          PLAY AGAIN ⟲
        </button>

        <button
          type="button"
          className="btn-quiet"
          style={{ width: "100%", padding: "12px 20px" }}
          onClick={onReturnToSurface}
        >
          EDIT TEAMS &amp; RETURN TO SURFACE
        </button>
      </section>

      {/* THE CATCH — Expandable Answer Browser */}
      <section>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "12px",
          }}
        >
          <span
            style={{
              fontSize: "16px",
              letterSpacing: "0.22em",
              color: "var(--color-drift)",
              whiteSpace: "nowrap",
            }}
          >
            THE CATCH
          </span>
          <span
            style={{
              flex: 1,
              borderBottom: "1px dashed var(--color-line-strong)",
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {prompts.map((prompt, idx) => {
            const isOpen = expandedPromptId === prompt.id;
            const filteredAnswers = isOpen
              ? prompt.answers.filter((ans) => {
                  const matchesTier =
                    catchTierFilter === "all" || ans.tier === catchTierFilter;
                  const q = catchSearch.trim().toLowerCase();
                  const matchesSearch =
                    !q ||
                    ans.canonical.toLowerCase().includes(q) ||
                    (ans.note?.toLowerCase().includes(q) ?? false);
                  return matchesTier && matchesSearch;
                })
              : [];

            return (
              <div
                key={prompt.id}
                style={{
                  background: "rgba(11, 21, 38, 0.9)",
                  border: "1px solid var(--color-line-strong)",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setExpandedPromptId(isOpen ? null : prompt.id);
                    setCatchSearch("");
                    setCatchTierFilter("all");
                  }}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    background: "transparent",
                    border: "none",
                    padding: "12px 14px",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      marginBottom: "6px",
                    }}
                  >
                    <span style={{ fontSize: "22px", color: "var(--color-foam)" }}>
                      {idx + 1}. {prompt.prompt}
                    </span>
                    <span style={{ color: "var(--color-lumen-cyan)", fontSize: "18px" }}>
                      {isOpen ? "▾" : "▸"}
                    </span>
                  </div>

                  {/* Team answer chips */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {standings.map((st) => {
                      const sub = st.submissions[idx] ?? null;
                      const meta = TIER_META[sub ? sub.tier : "miss"];
                      return (
                        <span
                          key={st.team.id}
                          style={{
                            fontSize: "16px",
                            background: "rgba(16, 29, 51, 0.9)",
                            border: "1px solid var(--color-line)",
                            padding: "2px 8px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          {isMultiTeam && (
                            <span style={{ color: st.team.color }}>
                              {st.team.name}:
                            </span>
                          )}
                          <span style={{ color: "var(--color-foam)" }}>
                            {sub?.matchedAnswer ?? (sub?.rawInput || "—")}
                          </span>
                          <span style={{ color: meta.color }}>+{meta.points}</span>
                        </span>
                      );
                    })}
                  </div>
                </button>

                {isOpen && (
                  <div
                    style={{
                      borderTop: "1px solid var(--color-line-strong)",
                      padding: "12px 14px 14px",
                      background: "rgba(5, 10, 20, 0.55)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "6px",
                        marginBottom: "10px",
                      }}
                    >
                      <input
                        type="text"
                        className="ds-input"
                        placeholder="search valid answers..."
                        value={catchSearch}
                        onChange={(e) => setCatchSearch(e.target.value)}
                        style={{
                          fontSize: "18px",
                          padding: "6px 10px",
                          flex: "1 1 180px",
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "6px",
                        marginBottom: "12px",
                      }}
                    >
                      {(["all", ...[...SCORED_TIERS].reverse()] as const).map(
                        (tier) => {
                          const active = catchTierFilter === tier;
                          const label =
                            tier === "all"
                              ? "All"
                              : TIER_META[tier].shortLabel;
                          const color =
                            tier === "all"
                              ? "var(--color-lumen-cyan)"
                              : TIER_META[tier].color;
                          return (
                            <button
                              key={tier}
                              type="button"
                              onClick={() => setCatchTierFilter(tier)}
                              style={{
                                background: active
                                  ? "rgba(255, 255, 255, 0.08)"
                                  : "transparent",
                                border: `1px solid ${active ? color : "var(--color-line-strong)"}`,
                                color: active ? color : "var(--color-drift)",
                                padding: "3px 9px",
                                fontSize: "15px",
                                cursor: "pointer",
                              }}
                            >
                              {label}
                            </button>
                          );
                        }
                      )}
                    </div>

                    <div
                      style={{
                        maxHeight: "260px",
                        overflowY: "auto",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      {filteredAnswers.map((ans) => {
                        const meta = TIER_META[ans.tier];
                        return (
                          <div
                            key={ans.canonical}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "baseline",
                              gap: "12px",
                              padding: "6px 8px",
                              background: "rgba(16, 29, 51, 0.65)",
                              borderLeft: `3px solid ${meta.color}`,
                            }}
                          >
                            <div>
                              <span
                                style={{
                                  color: "var(--color-foam)",
                                  fontSize: "19px",
                                }}
                              >
                                {ans.canonical}
                              </span>
                              {ans.note && (
                                <span
                                  style={{
                                    color: "var(--color-drift)",
                                    fontSize: "16px",
                                    marginLeft: "8px",
                                  }}
                                >
                                  — {ans.note}
                                </span>
                              )}
                            </div>
                            <span
                              className="tabular-nums"
                              style={{
                                color: meta.color,
                                fontSize: "17px",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {meta.shortLabel} · +{meta.points}
                            </span>
                          </div>
                        );
                      })}
                      {filteredAnswers.length === 0 && (
                        <div style={{ color: "var(--color-drift)", padding: "8px" }}>
                          No answers match that filter.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

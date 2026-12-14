import { useMemo, useState } from "react";
import { SCORED_TIERS, TIER_META } from "../engine/scoring";
import type { GamePrompt, ScoredTier } from "../types/game";

interface TierShufflerModalProps {
  basePrompts: readonly GamePrompt[];
  overrides: Readonly<Record<string, ScoredTier>>;
  onChangeTier: (promptId: string, canonical: string, tier: ScoredTier) => void;
  onResetAll: () => void;
  onClose: () => void;
}

export function tierOverrideKey(promptId: string, canonical: string): string {
  return `${promptId}::${canonical}`;
}

function escapeCsv(val: string): string {
  if (/[",\n\r]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function TierShufflerModal({
  basePrompts,
  overrides,
  onChangeTier,
  onResetAll,
  onClose,
}: TierShufflerModalProps) {
  const [selectedPromptId, setSelectedPromptId] = useState<string>(
    basePrompts[0]?.id ?? ""
  );
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<ScoredTier | "all" | "changed">(
    "all"
  );
  const [copiedSummary, setCopiedSummary] = useState(false);

  const selectedPrompt =
    basePrompts.find((p) => p.id === selectedPromptId) ?? basePrompts[0]!;

  const changedEntries = useMemo(() => {
    const list: {
      promptId: string;
      canonical: string;
      from: ScoredTier;
      to: ScoredTier;
    }[] = [];
    for (const p of basePrompts) {
      for (const a of p.answers) {
        const ov = overrides[tierOverrideKey(p.id, a.canonical)];
        if (ov && ov !== a.tier) {
          list.push({
            promptId: p.id.toUpperCase(),
            canonical: a.canonical,
            from: a.tier,
            to: ov,
          });
        }
      }
    }
    return list;
  }, [basePrompts, overrides]);

  const counts = useMemo(() => {
    const c: Record<ScoredTier, number> = {
      plankton: 0,
      schooler: 0,
      rare: 0,
      deep_cut: 0,
      krillion: 0,
    };
    for (const ans of selectedPrompt.answers) {
      const effective =
        overrides[tierOverrideKey(selectedPrompt.id, ans.canonical)] ?? ans.tier;
      c[effective] += 1;
    }
    return c;
  }, [selectedPrompt, overrides]);

  const filteredAnswers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return selectedPrompt.answers.filter((ans) => {
      const effective =
        overrides[tierOverrideKey(selectedPrompt.id, ans.canonical)] ?? ans.tier;
      const isChanged = effective !== ans.tier;
      if (tierFilter === "changed" && !isChanged) return false;
      if (tierFilter !== "all" && tierFilter !== "changed" && effective !== tierFilter) {
        return false;
      }
      if (!q) return true;
      return (
        ans.canonical.toLowerCase().includes(q) ||
        (ans.aliases?.some((a) => a.toLowerCase().includes(q)) ?? false)
      );
    });
  }, [selectedPrompt, overrides, search, tierFilter]);

  function handleDownloadCsv() {
    const header = [
      "Question ID",
      "Status",
      "Prompt",
      "Canonical Answer",
      "Accepted Aliases",
      "Rarity Tier",
      "Points",
      "Depth (m)",
      "Notes",
    ];
    const lines = [header.map(escapeCsv).join(",")];
    for (const p of basePrompts) {
      for (const a of p.answers) {
        const tier = overrides[tierOverrideKey(p.id, a.canonical)] ?? a.tier;
        const meta = TIER_META[tier];
        const tierLabel =
          tier === "krillion"
            ? "One in a Krillion"
            : meta.shortLabel;
        lines.push(
          [
            p.id.toUpperCase(),
            "Active",
            p.prompt,
            a.canonical,
            (a.aliases ?? []).join(", "),
            tierLabel,
            String(meta.points),
            String(meta.depthMeters),
            a.note ?? "",
          ]
            .map(escapeCsv)
            .join(",")
        );
      }
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bible_krillion_shuffled_tiers.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleCopyChanges() {
    const text =
      changedEntries.length === 0
        ? "No tier changes made."
        : changedEntries
            .map(
              (c) =>
                `${c.promptId} | ${c.canonical}: ${TIER_META[c.from].shortLabel} -> ${TIER_META[c.to].shortLabel}`
            )
            .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      setCopiedSummary(false);
    }
  }

  return (
    <div
      className="ds-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Answer Rarity Tier Shuffler"
      onClick={onClose}
    >
      <div
        className="ds-modal ds-px-sm"
        style={{ maxWidth: "820px", maxHeight: "90vh", display: "flex", flexDirection: "column" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            borderBottom: "1px solid var(--color-line-strong)",
            paddingBottom: "10px",
            marginBottom: "12px",
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: "28px",
                letterSpacing: "0.16em",
                color: "var(--color-lumen-cyan)",
              }}
            >
              RARITY TIER SHUFFLER
            </h2>
            <div style={{ fontSize: "16px", color: "var(--color-drift)" }}>
              Click any tier button to reassign live · {changedEntries.length} change
              {changedEntries.length === 1 ? "" : "s"} saved in browser
            </div>
          </div>
          <button
            type="button"
            className="btn-quiet"
            onClick={onClose}
            style={{ padding: "4px 12px", fontSize: "18px" }}
          >
            DONE ✕
          </button>
        </div>

        {/* Question Tabs */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "10px" }}>
          {basePrompts.map((p) => {
            const active = p.id === selectedPrompt.id;
            return (
              <button
                key={p.id}
                type="button"
                className="btn-quiet"
                onClick={() => {
                  setSelectedPromptId(p.id);
                  setSearch("");
                  setTierFilter("all");
                }}
                style={{
                  padding: "4px 12px",
                  fontSize: "17px",
                  borderColor: active
                    ? "var(--color-lumen-cyan)"
                    : "var(--color-line-strong)",
                  color: active ? "var(--color-lumen-cyan)" : "var(--color-foam)",
                }}
              >
                {p.id.toUpperCase()} · {p.category}
              </button>
            );
          })}
        </div>

        {/* Active Prompt Title + Live Distribution Bar */}
        <div
          style={{
            background: "rgba(16, 29, 51, 0.85)",
            border: "1px solid var(--color-line-strong)",
            padding: "10px 12px",
            marginBottom: "10px",
          }}
        >
          <div style={{ fontSize: "21px", color: "var(--color-foam)", marginBottom: "8px" }}>
            {selectedPrompt.prompt} ({selectedPrompt.answers.length} answers)
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
            {SCORED_TIERS.map((tierId) => {
              const meta = TIER_META[tierId];
              return (
                <button
                  key={tierId}
                  type="button"
                  onClick={() =>
                    setTierFilter((prev) => (prev === tierId ? "all" : tierId))
                  }
                  style={{
                    background:
                      tierFilter === tierId ? `${meta.color}28` : "rgba(5, 10, 20, 0.6)",
                    border: `1px solid ${
                      tierFilter === tierId ? meta.color : "var(--color-line)"
                    }`,
                    color: meta.color,
                    padding: "2px 9px",
                    fontSize: "16px",
                    cursor: "pointer",
                  }}
                >
                  {meta.shortLabel}: {counts[tierId]}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                setTierFilter((prev) => (prev === "changed" ? "all" : "changed"))
              }
              style={{
                background:
                  tierFilter === "changed"
                    ? "rgba(255, 209, 102, 0.2)"
                    : "rgba(5, 10, 20, 0.6)",
                border: `1px solid ${
                  tierFilter === "changed"
                    ? "var(--color-tier-krillion)"
                    : "var(--color-line)"
                }`,
                color: "var(--color-foam)",
                padding: "2px 9px",
                fontSize: "16px",
                cursor: "pointer",
              }}
            >
              Changed Only
            </button>
          </div>
        </div>

        {/* Search */}
        <div style={{ marginBottom: "10px" }}>
          <input
            type="text"
            className="ds-input"
            placeholder="filter answers in this question..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ fontSize: "18px", padding: "6px 10px" }}
          />
        </div>

        {/* Answer List */}
        <div
          style={{
            flex: 1,
            minHeight: "240px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            paddingRight: "4px",
          }}
        >
          {filteredAnswers.map((ans) => {
            const effective =
              overrides[tierOverrideKey(selectedPrompt.id, ans.canonical)] ??
              ans.tier;
            const isChanged = effective !== ans.tier;
            const effMeta = TIER_META[effective];
            return (
              <div
                key={ans.canonical}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                  padding: "7px 10px",
                  background: isChanged
                    ? "rgba(255, 209, 102, 0.08)"
                    : "rgba(16, 29, 51, 0.65)",
                  borderLeft: `3px solid ${effMeta.color}`,
                }}
              >
                <div style={{ minWidth: "180px", flex: 1 }}>
                  <div style={{ fontSize: "20px", color: "var(--color-foam)" }}>
                    {ans.canonical}
                    {isChanged && (
                      <span
                        style={{
                          marginLeft: "8px",
                          fontSize: "14px",
                          color: "var(--color-tier-krillion)",
                        }}
                      >
                        (was {TIER_META[ans.tier].shortLabel})
                      </span>
                    )}
                  </div>
                  {ans.aliases && ans.aliases.length > 0 && (
                    <div style={{ fontSize: "14px", color: "var(--color-drift)" }}>
                      aliases: {ans.aliases.join(", ")}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                  {SCORED_TIERS.map((tierId) => {
                    const t = TIER_META[tierId];
                    const selected = effective === tierId;
                    return (
                      <button
                        key={tierId}
                        type="button"
                        onClick={() =>
                          onChangeTier(selectedPrompt.id, ans.canonical, tierId)
                        }
                        title={`Set to ${t.label} (${t.points} pts)`}
                        style={{
                          background: selected
                            ? `${t.color}30`
                            : "rgba(5, 10, 20, 0.7)",
                          border: `1px solid ${
                            selected ? t.color : "var(--color-line-strong)"
                          }`,
                          color: selected ? t.color : "var(--color-drift)",
                          padding: "3px 8px",
                          fontSize: "15px",
                          cursor: "pointer",
                        }}
                      >
                        {t.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {filteredAnswers.length === 0 && (
            <div style={{ color: "var(--color-drift)", padding: "12px" }}>
              No answers match this filter.
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div
          style={{
            borderTop: "1px solid var(--color-line-strong)",
            paddingTop: "12px",
            marginTop: "12px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          <button
            type="button"
            className="btn-quiet"
            disabled={changedEntries.length === 0}
            onClick={onResetAll}
            style={{
              fontSize: "15px",
              padding: "6px 12px",
              borderColor: "var(--color-lumen-pink)",
              color: "var(--color-lumen-pink)",
            }}
          >
            RESET ALL
          </button>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn-quiet"
              disabled={changedEntries.length === 0}
              onClick={handleCopyChanges}
              style={{ fontSize: "16px", padding: "6px 12px" }}
            >
              {copiedSummary ? "COPIED CHANGES ✓" : "COPY CHANGES LIST"}
            </button>
            <button
              type="button"
              className="ds-dive-btn-cyan"
              onClick={handleDownloadCsv}
              style={{ fontSize: "17px", padding: "7px 14px" }}
            >
              EXPORT CSV ↓
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

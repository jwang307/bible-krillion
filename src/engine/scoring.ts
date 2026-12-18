import type {
  BearingBracket,
  GamePrompt,
  PromptAnswer,
  RarityTier,
  RoundSubmission,
  ScoredTier,
  Team,
  TeamStanding,
  TierMeta,
} from "../types/game";

export const METERS_PER_POINT = 10;

export const TEAM_PALETTE: readonly string[] = [
  "#4de3ff",
  "#ff5d8f",
  "#ffd166",
  "#a78bfa",
  "#5eead4",
  "#ff9f43",
  "#60a5fa",
  "#f472b6",
];

export const TIER_ORDER: readonly RarityTier[] = [
  "krillion",
  "deep_cut",
  "rare",
  "schooler",
  "plankton",
  "miss",
];

export const SCORED_TIERS: readonly ScoredTier[] = [
  "plankton",
  "schooler",
  "rare",
  "deep_cut",
  "krillion",
];

export const TIER_META: Readonly<Record<RarityTier, TierMeta>> = {
  miss: {
    id: "miss",
    label: "NOTHING LANDED",
    shortLabel: "Miss",
    points: 0,
    depthMeters: 0,
    color: "#52698f",
    glowColor: "rgba(82, 105, 143, 0.35)",
    flavor: "Never made it onto the reef.",
    emoji: "⬜",
  },
  plankton: {
    id: "plankton",
    label: "PLANKTON",
    shortLabel: "Plankton",
    points: 10,
    depthMeters: 100,
    color: "#9cb4d8",
    glowColor: "rgba(156, 180, 216, 0.45)",
    flavor: "The answer everyone blurts out.",
    emoji: "⚪",
  },
  schooler: {
    id: "schooler",
    label: "SCHOOLER",
    shortLabel: "Schooler",
    points: 30,
    depthMeters: 300,
    color: "#4de3ff",
    glowColor: "rgba(77, 227, 255, 0.5)",
    flavor: "Solid answer. Swimming with the school.",
    emoji: "🔵",
  },
  rare: {
    id: "rare",
    label: "RARE",
    shortLabel: "Rare",
    points: 60,
    depthMeters: 600,
    color: "#ff5d8f",
    glowColor: "rgba(255, 93, 143, 0.55)",
    flavor: "Genuinely uncommon. Nice pull.",
    emoji: "🔴",
  },
  deep_cut: {
    id: "deep_cut",
    label: "DEEP CUT",
    shortLabel: "Deep Cut",
    points: 85,
    depthMeters: 850,
    color: "#a78bfa",
    glowColor: "rgba(167, 139, 250, 0.6)",
    flavor: "Seriously deep Bible cut.",
    emoji: "🟣",
  },
  krillion: {
    id: "krillion",
    label: "ONE IN A KRILLION",
    shortLabel: "Krillion",
    points: 100,
    depthMeters: 1000,
    color: "#ffd166",
    glowColor: "rgba(255, 209, 102, 0.65)",
    flavor: "Trench dweller. Absurd pull.",
    emoji: "🟡",
  },
};

export const BEARING_BRACKETS: readonly BearingBracket[] = [
  {
    id: "plankton",
    rangeLabel: "0-150",
    min: 0,
    max: 150,
    description: "Plankton. Plenty of ocean left down there.",
  },
  {
    id: "schooler",
    rangeLabel: "151-250",
    min: 151,
    max: 250,
    description: "Schooler. Swimming with the school.",
  },
  {
    id: "rare",
    rangeLabel: "251-350",
    min: 251,
    max: 350,
    description: "Rare. Below the thermocline. Nice.",
  },
  {
    id: "deep_cut",
    rangeLabel: "351-449",
    min: 351,
    max: 449,
    description: "Deep cut. Seriously deep dive.",
  },
  {
    id: "krillion",
    rangeLabel: "450+",
    min: 450,
    max: Number.POSITIVE_INFINITY,
    description: "One in a krillion. Trench dweller. Absurd.",
  },
];

export function getBearingBracket(totalPoints: number): BearingBracket {
  for (const bracket of BEARING_BRACKETS) {
    if (totalPoints >= bracket.min && totalPoints <= bracket.max) {
      return bracket;
    }
  }
  return BEARING_BRACKETS[0]!;
}

export function pointsToDepth(points: number): number {
  return Math.max(0, points) * METERS_PER_POINT;
}

export function formatDepth(meters: number): string {
  return `${meters.toLocaleString("en-US")}m`;
}

export function normalizeAnswer(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\b(1st|first)\b/g, "1")
    .replace(/\b(2nd|second)\b/g, "2")
    .replace(/\b(3rd|third)\b/g, "3")
    .replace(/\s+/g, " ")
    .trim();

  // Strip harmless articles unless stripping leaves an empty string
  const withoutArticles = cleaned
    .replace(/\b(the|a|an)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return withoutArticles || cleaned;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (curr[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + cost
      );
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j] ?? 0;
    }
  }

  return prev[b.length] ?? 0;
}

const NEW_TESTAMENT_BOOKS = new Set([
  "matthew",
  "mark",
  "luke",
  "john",
  "acts",
  "romans",
  "1 corinthians",
  "2 corinthians",
  "galatians",
  "ephesians",
  "philippians",
  "colossians",
  "1 thessalonians",
  "2 thessalonians",
  "1 timothy",
  "2 timothy",
  "titus",
  "philemon",
  "hebrews",
  "james",
  "1 peter",
  "2 peter",
  "1 john",
  "2 john",
  "3 john",
  "jude",
  "revelation",
  "revelations",
]);

/** Phonetic key tolerant of common Bible spelling mix-ups (ph/f, z/s, c/k, double letters, vowels). */
export function phoneticKey(normalized: string): string {
  return normalized
    .replace(/ph/g, "f")
    .replace(/ch/g, "k")
    .replace(/ck/g, "k")
    .replace(/[cq]/g, "k")
    .replace(/z/g, "s")
    .replace(/y/g, "i")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/([bcdfgjklmnpqrstvwxz])h/g, "$1")
    .replace(/\s+/g, "");
}

function getCandidateStrings(answer: PromptAnswer): string[] {
  const list = [answer.canonical, ...(answer.aliases ?? [])];
  // Also allow matching without parenthetical clarifiers, e.g. "Mary (mother of Jesus)" -> "Mary"
  const stripped = answer.canonical.replace(/\([^)]*\)/g, "").trim();
  if (stripped && stripped !== answer.canonical) {
    list.push(stripped);
  }
  return list;
}

const Q7_CITY_NEAR_MISSES: Readonly<Record<string, string>> = {
  corinth: "Corinthians",
  ephesus: "Ephesians",
  sidon: "Sidonians",
  tyre: "Tyrians",
  cyrene: "Cyrenians",
  gibeon: "Gibeonites",
  philippi: "Philippians",
  thessalonica: "Thessalonians",
  colossae: "Colossians",
  athens: "Athenians",
  berea: "Bereans",
  nineveh: "Ninevites",
};

export interface RejectionFeedback {
  readonly message: string;
  readonly suggestion: string | null;
}

export function getRejectionFeedback(params: {
  prompt: GamePrompt;
  rawInput: string;
}): RejectionFeedback {
  const { prompt, rawInput } = params;
  const trimmed = rawInput.trim();
  const normalized = normalizeAnswer(trimmed);

  if (prompt.id === "ot-book" && normalized) {
    if (NEW_TESTAMENT_BOOKS.has(normalized)) {
      return {
        message: `“${trimmed}” is a New Testament book — try an Old Testament book!`,
        suggestion: null,
      };
    }
    for (const nt of NEW_TESTAMENT_BOOKS) {
      if (normalized.length >= 5 && levenshtein(normalized, nt) <= 1) {
        return {
          message: `“${trimmed}” is in the New Testament — try an Old Testament book!`,
          suggestion: null,
        };
      }
    }
  }

  // Q7 city-only near-misses -> prompt with "Did you mean <People Group>?"
  if (prompt.id === "q7" && normalized && normalized in Q7_CITY_NEAR_MISSES) {
    const peopleGroup = Q7_CITY_NEAR_MISSES[normalized]!;
    return {
      message: `“${trimmed}” is a city — try the people group!`,
      suggestion: peopleGroup,
    };
  }

  // Look for a close "Did you mean?" candidate (prefix or tight typo match)
  let bestSuggestion: string | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  if (normalized.length >= 4) {
    const inputPhon = phoneticKey(normalized);
    for (const answer of prompt.answers) {
      for (const candidate of getCandidateStrings(answer)) {
        const normCand = normalizeAnswer(candidate);
        if (!normCand) continue;

        const candPhon = phoneticKey(normCand);
        // Strong prefix match (exact or phonetic, e.g. "skilf" -> "Skillfulness", "corinth" -> "Corinthians")
        if (
          normCand.startsWith(normalized) ||
          (inputPhon.length >= 4 && candPhon.startsWith(inputPhon))
        ) {
          const prefixScore = 0.5 + Math.abs(normCand.length - normalized.length) * 0.05;
          if (prefixScore < bestScore) {
            bestScore = prefixScore;
            bestSuggestion = answer.canonical;
          }
          continue;
        }

        const maxLen = Math.max(normalized.length, normCand.length);
        const dist = levenshtein(normalized, normCand);
        const phonDist = levenshtein(inputPhon, candPhon);

        // Suggest 1-edit typos on 4-5 char words, or 2-edit typos on 6+ char words with matching first letter / phonetic closeness
        const closeTypo =
          (maxLen <= 5 && dist === 1 && normalized[0] === normCand[0]) ||
          (maxLen >= 6 && dist <= 2 && (normalized[0] === normCand[0] || phonDist <= 1));

        if (closeTypo) {
          const score = 1 + dist + phonDist * 0.25;
          if (score < bestScore) {
            bestScore = score;
            bestSuggestion = answer.canonical;
          }
        }
      }
    }
  }

  return {
    message: `“${trimmed}” didn’t land — try again!`,
    suggestion: bestSuggestion,
  };
}

export function evaluateSubmission(params: {
  prompt: GamePrompt;
  rawInput: string;
  teamId: string;
  allowCorrections: boolean;
}): RoundSubmission {
  const { prompt, rawInput, teamId, allowCorrections } = params;
  const trimmed = rawInput.trim();
  const normalized = normalizeAnswer(trimmed);

  if (!normalized) {
    return {
      teamId,
      promptId: prompt.id,
      rawInput: trimmed,
      matchedAnswer: null,
      wasCorrected: false,
      wasHostOverride: false,
      tier: "miss",
      points: 0,
      depthMeters: 0,
    };
  }

  // Pass 1a: Exact normalized match against canonical answer first
  for (const answer of prompt.answers) {
    if (normalizeAnswer(answer.canonical) === normalized) {
      const meta = TIER_META[answer.tier];
      return {
        teamId,
        promptId: prompt.id,
        rawInput: trimmed,
        matchedAnswer: answer.canonical,
        wasCorrected: false,
        wasHostOverride: false,
        tier: answer.tier,
        points: meta.points,
        depthMeters: meta.depthMeters,
        note: answer.note,
      };
    }
  }

  // Pass 1b: Exact normalized match against aliases / stripped parentheticals
  for (const answer of prompt.answers) {
    const candidates = getCandidateStrings(answer);
    for (const candidate of candidates) {
      if (normalizeAnswer(candidate) === normalized) {
        const meta = TIER_META[answer.tier];
        return {
          teamId,
          promptId: prompt.id,
          rawInput: trimmed,
          matchedAnswer: answer.canonical,
          wasCorrected: false,
          wasHostOverride: false,
          tier: answer.tier,
          points: meta.points,
          depthMeters: meta.depthMeters,
          note: answer.note,
        };
      }
    }
  }

  // Pass 2: Strict, safe spelling autocorrect (never auto-corrects words under 6 letters)
  if (allowCorrections && normalized.length >= 6) {
    const inputPhon = phoneticKey(normalized);
    let bestAnswer: PromptAnswer | null = null;
    let bestRank = Number.POSITIVE_INFINITY;

    for (const answer of prompt.answers) {
      for (const candidate of getCandidateStrings(answer)) {
        const normCand = normalizeAnswer(candidate);
        // Never fuzzy-match onto short (<=5 char) canonicals or aliases
        if (!normCand || normCand.length < 6) continue;

        const minLen = Math.min(normalized.length, normCand.length);
        const dist = levenshtein(normalized, normCand);
        const candPhon = phoneticKey(normCand);
        const phonDist = levenshtein(inputPhon, candPhon);

        // Rule A: Exact phonetic match with <= 2 edits (e.g. "Zamzumim" -> "Zamzummim", "Riteousness" -> "Righteousness")
        if (inputPhon.length >= 5 && inputPhon === candPhon && dist <= 2) {
          const rank = dist * 0.1;
          if (rank < bestRank) {
            bestRank = rank;
            bestAnswer = answer;
          }
          continue;
        }

        // Rule B: 6-9 letter words -> strictly 1 single typo only
        if (minLen <= 9) {
          if (dist === 1) {
            const rank = 1 + dist + phonDist * 0.25;
            if (rank < bestRank) {
              bestRank = rank;
              bestAnswer = answer;
            }
          }
          continue;
        }

        // Rule C: 10+ letter words -> up to 2 typos ONLY when first letter matches or phonetic dist <= 1
        if (dist <= 2 && (normalized[0] === normCand[0] || phonDist <= 1)) {
          const rank = 1.5 + dist + phonDist * 0.25;
          if (rank < bestRank) {
            bestRank = rank;
            bestAnswer = answer;
          }
        }
      }
    }

    if (bestAnswer) {
      const meta = TIER_META[bestAnswer.tier];
      return {
        teamId,
        promptId: prompt.id,
        rawInput: trimmed,
        matchedAnswer: bestAnswer.canonical,
        wasCorrected: true,
        wasHostOverride: false,
        tier: bestAnswer.tier,
        points: meta.points,
        depthMeters: meta.depthMeters,
        note: bestAnswer.note,
      };
    }
  }

  return {
    teamId,
    promptId: prompt.id,
    rawInput: trimmed,
    matchedAnswer: null,
    wasCorrected: false,
    wasHostOverride: false,
    tier: "miss",
    points: 0,
    depthMeters: 0,
  };
}

export function applyHostOverride(params: {
  submission: RoundSubmission;
  tier: RarityTier;
}): RoundSubmission {
  const { submission, tier } = params;
  const meta = TIER_META[tier];
  const display =
    tier === "miss"
      ? null
      : submission.matchedAnswer ?? (submission.rawInput || "Host Awarded");

  return {
    ...submission,
    matchedAnswer: display,
    wasHostOverride: true,
    tier,
    points: meta.points,
    depthMeters: meta.depthMeters,
    note:
      tier === "miss"
        ? undefined
        : submission.note ?? "Approved by retreat host.",
  };
}

export function submissionKey(promptId: string, teamId: string): string {
  return `${promptId}::${teamId}`;
}

export function computeTeamStandings(params: {
  teams: readonly Team[];
  prompts: readonly GamePrompt[];
  submissions: Readonly<Record<string, RoundSubmission>>;
}): TeamStanding[] {
  const { teams, prompts, submissions } = params;

  const raw = teams.map((team) => {
    const teamSubs = prompts.map(
      (prompt) => submissions[submissionKey(prompt.id, team.id)] ?? null
    );
    const roundPoints = teamSubs.reduce(
      (sum, sub) => sum + (sub ? sub.points : 0),
      0
    );
    const totalPoints = Math.max(0, roundPoints + team.bonusPoints);
    return {
      team,
      totalPoints,
      depthMeters: pointsToDepth(totalPoints),
      submissions: teamSubs,
    };
  });

  raw.sort((a, b) => b.totalPoints - a.totalPoints || a.team.name.localeCompare(b.team.name));

  let currentRank = 1;
  return raw.map((entry, idx) => {
    if (idx > 0 && entry.totalPoints < raw[idx - 1]!.totalPoints) {
      currentRank = idx + 1;
    }
    return {
      ...entry,
      rank: currentRank,
    };
  });
}

export function formatShareText(params: {
  standings: readonly TeamStanding[];
  prompts: readonly GamePrompt[];
}): string {
  const { standings, prompts } = params;
  const lines: string[] = [
    `KRILLION — BIBLE EDITION (${prompts.length} Prompts)`,
    "--------------------------------",
  ];

  for (const standing of standings) {
    const emojiRow = standing.submissions
      .map((sub) => TIER_META[sub ? sub.tier : "miss"].emoji)
      .join("");
    const bearing = getBearingBracket(standing.totalPoints);
    lines.push(
      `#${standing.rank} ${standing.team.name}: ${standing.totalPoints} pts (-${formatDepth(
        standing.depthMeters
      )}) [${TIER_META[bearing.id].shortLabel}]`
    );
    lines.push(`   ${emojiRow}`);
  }

  return lines.join("\n");
}

export type RarityTier =
  | "miss"
  | "plankton"
  | "schooler"
  | "rare"
  | "deep_cut"
  | "krillion";

export type ScoredTier = Exclude<RarityTier, "miss">;

export interface TierMeta {
  readonly id: RarityTier;
  readonly label: string;
  readonly shortLabel: string;
  readonly points: number;
  readonly depthMeters: number;
  readonly color: string;
  readonly glowColor: string;
  readonly flavor: string;
  readonly emoji: string;
}

export interface PromptAnswer {
  readonly canonical: string;
  readonly aliases?: readonly string[];
  readonly tier: ScoredTier;
  readonly note?: string;
}

export interface GamePrompt {
  readonly id: string;
  readonly prompt: string;
  readonly category: string;
  readonly answers: readonly PromptAnswer[];
}

export interface Team {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly bonusPoints: number;
}

export interface RoundSubmission {
  readonly teamId: string;
  readonly promptId: string;
  readonly rawInput: string;
  readonly matchedAnswer: string | null;
  readonly wasCorrected: boolean;
  readonly wasHostOverride: boolean;
  readonly tier: RarityTier;
  readonly points: number;
  readonly depthMeters: number;
  readonly note?: string;
}

export interface GameSettings {
  readonly timerSeconds: number; // 0 means untimed
  readonly answerCorrections: boolean;
  readonly lowPowerMode: boolean;
  readonly soundEnabled: boolean;
}

export type GamePhase =
  | { readonly kind: "intro" }
  | { readonly kind: "descending"; readonly promptIndex: number }
  | {
      readonly kind: "answering";
      readonly promptIndex: number;
      readonly activeTeamId: string;
    }
  | {
      readonly kind: "sinking";
      readonly promptIndex: number;
      readonly sinkingTeamId: string;
      readonly startDepthMeters: number;
      readonly startPoints: number;
      readonly startTimeMs: number;
      readonly durationMs: number;
      readonly submission: RoundSubmission;
    }
  | {
      readonly kind: "reveal";
      readonly promptIndex: number;
      readonly revealedTeamId: string;
    }
  | {
      readonly kind: "round_recap";
      readonly promptIndex: number;
    }
  | { readonly kind: "done" };

export interface TeamStanding {
  readonly team: Team;
  readonly totalPoints: number;
  readonly depthMeters: number;
  readonly rank: number;
  readonly submissions: readonly (RoundSubmission | null)[];
}

export interface BearingBracket {
  readonly id: ScoredTier;
  readonly rangeLabel: string;
  readonly min: number;
  readonly max: number;
  readonly description: string;
}

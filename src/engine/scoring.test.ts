import { describe, expect, it } from "vitest";
import { BACKUP_PROMPTS, BIBLE_PROMPTS } from "../data/prompts";
import {
  applyHostOverride,
  computeTeamStandings,
  evaluateSubmission,
  formatShareText,
  getBearingBracket,
  getRejectionFeedback,
  normalizeAnswer,
  submissionKey,
} from "./scoring";
import type { RoundSubmission, Team } from "../types/game";

describe("scoring engine", () => {
  it("normalizes articles, ampersands, punctuation, and ordinal numbers without stripping content words", () => {
    expect(normalizeAnswer("The Good Shepherd!")).toBe("good shepherd");
    expect(normalizeAnswer("Alpha & Omega")).toBe("alpha and omega");
    expect(normalizeAnswer("King")).toBe("king");
    expect(normalizeAnswer("King of Kings")).toBe("king of kings");
    expect(normalizeAnswer("2nd Chronicles")).toBe("2 chronicles");
  });

  it("matches every canonical answer across all 7 active prompts and backup prompt to its exact tier", () => {
    expect(BIBLE_PROMPTS).toHaveLength(7);
    expect(BACKUP_PROMPTS).toHaveLength(1);

    for (const prompt of [...BIBLE_PROMPTS, ...BACKUP_PROMPTS]) {
      for (const ans of prompt.answers) {
        const res = evaluateSubmission({
          prompt,
          rawInput: ans.canonical,
          teamId: "t1",
          allowCorrections: false,
        });
        expect(
          res.matchedAnswer,
          `Prompt ${prompt.id} failed to match "${ans.canonical}"`
        ).toBe(ans.canonical);
        expect(
          res.tier,
          `Prompt ${prompt.id} wrong tier for "${ans.canonical}"`
        ).toBe(ans.tier);
      }
    }
  });

  it("matches exact answers and aliases and assigns accurate rarity points and depth", () => {
    const q1 = BIBLE_PROMPTS[0]!;
    const common = evaluateSubmission({
      prompt: q1,
      rawInput: "Wisdom",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(common.tier).toBe("plankton");
    expect(common.points).toBe(10);
    expect(common.depthMeters).toBe(100);
    expect(common.wasCorrected).toBe(false);

    const krillion = evaluateSubmission({
      prompt: q1,
      rawInput: "craftsmanship",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(krillion.matchedAnswer).toBe("Skillfulness");
    expect(krillion.tier).toBe("krillion");
    expect(krillion.points).toBe(100);
    expect(krillion.depthMeters).toBe(1000);

    const q3 = BIBLE_PROMPTS[2]!;
    const moth = evaluateSubmission({
      prompt: q3,
      rawInput: "Moth",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(moth.tier).toBe("krillion");
    expect(moth.points).toBe(100);
  });

  it("forgives phonetic and multi-character Bible spelling typos when answer corrections are enabled", () => {
    const q1 = BIBLE_PROMPTS[0]!;
    const corrected = evaluateSubmission({
      prompt: q1,
      rawInput: "Riteousness",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(corrected.matchedAnswer).toBe("Righteousness");
    expect(corrected.tier).toBe("plankton");
    expect(corrected.wasCorrected).toBe(true);

    const q7 = BIBLE_PROMPTS[6]!;
    const zam = evaluateSubmission({
      prompt: q7,
      rawInput: "Zamzumim",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(zam.matchedAnswer).toBe("Zamzummim");
    expect(zam.tier).toBe("krillion");
    expect(zam.wasCorrected).toBe(true);

    const strict = evaluateSubmission({
      prompt: q7,
      rawInput: "Zamzumim",
      teamId: "t1",
      allowCorrections: false,
    });
    expect(strict.tier).toBe("miss");
    expect(strict.points).toBe(0);
  });

  it("blocks false-positive autocorrects like cheating -> Hatred or mouth -> Moth", () => {
    const q2 = BIBLE_PROMPTS[1]!;
    for (const wrong of ["cheating", "swearing", "surfing", "gambling", "happiness", "just", "dust"]) {
      const res = evaluateSubmission({
        prompt: q2,
        rawInput: wrong,
        teamId: "t1",
        allowCorrections: true,
      });
      expect(res.tier, `"${wrong}" should not auto-correct on Q2`).toBe("miss");
    }

    const q3 = BIBLE_PROMPTS[2]!;
    for (const wrong of ["mouth", "math", "myth", "both", "limb", "wine", "peter", "water"]) {
      const res = evaluateSubmission({
        prompt: q3,
        rawInput: wrong,
        teamId: "t1",
        allowCorrections: true,
      });
      expect(res.tier, `"${wrong}" should not auto-correct on Q3`).toBe("miss");
    }

    const q5 = BIBLE_PROMPTS[4]!;
    const saul = evaluateSubmission({
      prompt: q5,
      rawInput: "Saul",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(saul.matchedAnswer).toBe("King Saul");
    expect(saul.tier).toBe("schooler");
  });

  it("prompts with Did you mean for Q7 city names instead of auto-accepting", () => {
    const q7 = BIBLE_PROMPTS[6]!;
    for (const [city, people] of [
      ["Corinth", "Corinthians"],
      ["Ephesus", "Ephesians"],
      ["Sidon", "Sidonians"],
      ["Tyre", "Tyrians"],
      ["Cyrene", "Cyrenians"],
      ["Gibeon", "Gibeonites"],
    ] as const) {
      const res = evaluateSubmission({
        prompt: q7,
        rawInput: city,
        teamId: "t1",
        allowCorrections: true,
      });
      expect(res.tier, `${city} should not auto-accept on Q7`).toBe("miss");
      const fb = getRejectionFeedback({ prompt: q7, rawInput: city });
      expect(fb.suggestion).toBe(people);
    }
  });

  it("provides near-miss suggestions on rejected entries", () => {
    const q1 = BIBLE_PROMPTS[0]!;
    const feedback = getRejectionFeedback({
      prompt: q1,
      rawInput: "skilf",
    });
    expect(feedback.message).toContain("didn’t land");
    expect(feedback.suggestion).toBe("Skillfulness");
  });

  it("supports host judge tier overrides", () => {
    const q1 = BIBLE_PROMPTS[0]!;
    const initial = evaluateSubmission({
      prompt: q1,
      rawInput: "Hospitality",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(initial.tier).toBe("miss");

    const overridden = applyHostOverride({
      submission: initial,
      tier: "krillion",
    });
    expect(overridden.tier).toBe("krillion");
    expect(overridden.points).toBe(100);
    expect(overridden.depthMeters).toBe(1000);
    expect(overridden.matchedAnswer).toBe("Hospitality");
    expect(overridden.wasHostOverride).toBe(true);
  });

  it("computes ranked team standings with ties and bonus points", () => {
    const teams: Team[] = [
      { id: "a", name: "Team Jonah", color: "#4de3ff", bonusPoints: 0 },
      { id: "b", name: "Team Esther", color: "#ff5d8f", bonusPoints: 10 },
      { id: "c", name: "Team Gideon", color: "#ffd166", bonusPoints: 0 },
    ];
    const p0 = BIBLE_PROMPTS[0]!;
    const submissions: Record<string, RoundSubmission> = {
      [submissionKey(p0.id, "a")]: evaluateSubmission({
        prompt: p0,
        rawInput: "Skillfulness",
        teamId: "a",
        allowCorrections: true,
      }),
      [submissionKey(p0.id, "b")]: evaluateSubmission({
        prompt: p0,
        rawInput: "Animal care",
        teamId: "b",
        allowCorrections: true,
      }),
      [submissionKey(p0.id, "c")]: evaluateSubmission({
        prompt: p0,
        rawInput: "Skillfulness",
        teamId: "c",
        allowCorrections: true,
      }),
    };

    const standings = computeTeamStandings({
      teams,
      prompts: BIBLE_PROMPTS,
      submissions,
    });

    // Team Gideon & Team Jonah both have 100 pts (tied #1), Team Esther has 85 + 10 bonus = 95 (#3)
    expect(standings[0]!.rank).toBe(1);
    expect(standings[1]!.rank).toBe(1);
    expect(standings[2]!.team.id).toBe("b");
    expect(standings[2]!.totalPoints).toBe(95);
    expect(standings[2]!.rank).toBe(3);

    const share = formatShareText({ standings, prompts: BIBLE_PROMPTS });
    expect(share).toContain("KRILLION — BIBLE EDITION");
    expect(share).toContain("Team Jonah");
  });

  it("maps scores to Krillion bearing brackets", () => {
    expect(getBearingBracket(120).id).toBe("plankton");
    expect(getBearingBracket(210).id).toBe("schooler");
    expect(getBearingBracket(310).id).toBe("rare");
    expect(getBearingBracket(410).id).toBe("deep_cut");
    expect(getBearingBracket(500).id).toBe("krillion");
  });
});

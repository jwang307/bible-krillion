import { describe, expect, it } from "vitest";
import { BIBLE_PROMPTS } from "../data/prompts";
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
  it("normalizes articles, punctuation, and ordinal numbers", () => {
    expect(normalizeAnswer("The Book of First Samuel!")).toBe("1 samuel");
    expect(normalizeAnswer("2nd Chronicles")).toBe("2 chronicles");
    expect(normalizeAnswer("King Nebuchadnezzar")).toBe("nebuchadnezzar");
  });

  it("matches exact answers and assigns accurate rarity points and depth", () => {
    const otPrompt = BIBLE_PROMPTS[0]!;
    const common = evaluateSubmission({
      prompt: otPrompt,
      rawInput: "Genesis",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(common.tier).toBe("plankton");
    expect(common.points).toBe(10);
    expect(common.depthMeters).toBe(100);
    expect(common.wasCorrected).toBe(false);

    const krillion = evaluateSubmission({
      prompt: otPrompt,
      rawInput: "Zephaniah",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(krillion.tier).toBe("krillion");
    expect(krillion.points).toBe(100);
    expect(krillion.depthMeters).toBe(1000);
  });

  it("forgives phonetic and multi-character Bible spelling typos when answer corrections are enabled", () => {
    const kingPrompt = BIBLE_PROMPTS[6]!;
    const corrected = evaluateSubmission({
      prompt: kingPrompt,
      rawInput: "Nebukadnezar",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(corrected.matchedAnswer).toBe("Nebuchadnezzar");
    expect(corrected.tier).toBe("schooler");
    expect(corrected.wasCorrected).toBe(true);

    const otPrompt = BIBLE_PROMPTS[0]!;
    const zeph = evaluateSubmission({
      prompt: otPrompt,
      rawInput: "Zefaniah",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(zeph.matchedAnswer).toBe("Zephaniah");
    expect(zeph.tier).toBe("krillion");
    expect(zeph.wasCorrected).toBe(true);

    const melch = evaluateSubmission({
      prompt: kingPrompt,
      rawInput: "Melkizedek",
      teamId: "t1",
      allowCorrections: true,
    });
    expect(melch.matchedAnswer).toBe("Melchizedek");
    expect(melch.wasCorrected).toBe(true);

    const strict = evaluateSubmission({
      prompt: kingPrompt,
      rawInput: "Nebukadnezar",
      teamId: "t1",
      allowCorrections: false,
    });
    expect(strict.tier).toBe("miss");
    expect(strict.points).toBe(0);
  });

  it("explains when a New Testament book like Philemon is entered on the Old Testament prompt", () => {
    const otPrompt = BIBLE_PROMPTS[0]!;
    const feedback = getRejectionFeedback({
      prompt: otPrompt,
      rawInput: "Philemon",
    });
    expect(feedback.message).toContain("New Testament");
  });

  it("supports host judge tier overrides", () => {
    const womenPrompt = BIBLE_PROMPTS[2]!;
    const initial = evaluateSubmission({
      prompt: womenPrompt,
      rawInput: "Achsah",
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
    expect(overridden.matchedAnswer).toBe("Achsah");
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
        rawInput: "Zephaniah",
        teamId: "a",
        allowCorrections: true,
      }),
      [submissionKey(p0.id, "b")]: evaluateSubmission({
        prompt: p0,
        rawInput: "Haggai",
        teamId: "b",
        allowCorrections: true,
      }),
      [submissionKey(p0.id, "c")]: evaluateSubmission({
        prompt: p0,
        rawInput: "Zephaniah",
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

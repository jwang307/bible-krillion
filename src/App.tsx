import { useCallback, useEffect, useMemo, useState } from "react";
import { synth } from "./audio/synth";
import { ActiveRound, type RejectionState } from "./components/ActiveRound";
import { LandingScreen } from "./components/LandingScreen";
import { OceanWorld, type MascotMode } from "./components/OceanWorld";
import { RevealView } from "./components/RevealView";
import { SettingsModal } from "./components/SettingsModal";
import { SinkingView } from "./components/SinkingView";
import { SummaryScreen } from "./components/SummaryScreen";
import {
  TierShufflerModal,
  tierOverrideKey,
} from "./components/TierShufflerModal";
import { TopHud } from "./components/TopHud";
import { BIBLE_PROMPTS } from "./data/prompts";
import {
  applyHostOverride,
  computeTeamStandings,
  evaluateSubmission,
  getRejectionFeedback,
  METERS_PER_POINT,
  pointsToDepth,
  submissionKey,
  TEAM_PALETTE,
} from "./engine/scoring";
import type {
  GamePhase,
  GameSettings,
  RarityTier,
  RoundSubmission,
  ScoredTier,
  Team,
} from "./types/game";

const TIER_OVERRIDES_STORAGE_KEY = "bible-krillion-tier-overrides-v1";

function loadTierOverrides(): Record<string, ScoredTier> {
  try {
    const raw = window.localStorage.getItem(TIER_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const validTiers = new Set<string>([
      "plankton",
      "schooler",
      "rare",
      "deep_cut",
      "krillion",
    ]);
    const clean: Record<string, ScoredTier> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "string" && validTiers.has(v)) {
        clean[k] = v as ScoredTier;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

const INITIAL_TEAMS: readonly Team[] = [
  { id: "team-1", name: "Team Jonah", color: TEAM_PALETTE[0]!, bonusPoints: 0 },
  { id: "team-2", name: "Team Esther", color: TEAM_PALETTE[1]!, bonusPoints: 0 },
];

const INITIAL_SETTINGS: GameSettings = {
  timerSeconds: 25,
  answerCorrections: true,
  lowPowerMode: false,
  soundEnabled: true,
};

export function App() {
  const [teams, setTeams] = useState<readonly Team[]>(INITIAL_TEAMS);
  const [settings, setSettings] = useState<GameSettings>(INITIAL_SETTINGS);
  const [phase, setPhase] = useState<GamePhase>({ kind: "intro" });
  const [submissions, setSubmissions] = useState<Record<string, RoundSubmission>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(INITIAL_SETTINGS.timerSeconds);
  const [timerPaused, setTimerPaused] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [shufflerOpen, setShufflerOpen] = useState<boolean>(false);
  const [tierOverrides, setTierOverrides] = useState<Record<string, ScoredTier>>(
    () => loadTierOverrides()
  );
  const [rejection, setRejection] = useState<RejectionState | null>(null);
  const [sinkingLivePoints, setSinkingLivePoints] = useState<number>(0);
  const [scoreSlam, setScoreSlam] = useState<{ nonce: number; gold: boolean }>({
    nonce: 0,
    gold: false,
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        TIER_OVERRIDES_STORAGE_KEY,
        JSON.stringify(tierOverrides)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [tierOverrides]);

  const prompts = useMemo(
    () =>
      BIBLE_PROMPTS.map((prompt) => ({
        ...prompt,
        answers: prompt.answers.map((ans) => {
          const override = tierOverrides[tierOverrideKey(prompt.id, ans.canonical)];
          return override ? { ...ans, tier: override } : ans;
        }),
      })),
    [tierOverrides]
  );

  function handleChangeAnswerTier(
    promptId: string,
    canonical: string,
    tier: ScoredTier
  ) {
    const basePrompt = BIBLE_PROMPTS.find((p) => p.id === promptId);
    const baseAns = basePrompt?.answers.find((a) => a.canonical === canonical);
    const key = tierOverrideKey(promptId, canonical);
    setTierOverrides((prev) => {
      const next = { ...prev };
      if (baseAns && baseAns.tier === tier) {
        delete next[key];
      } else {
        next[key] = tier;
      }
      return next;
    });
  }

  useEffect(() => {
    synth.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  const standings = useMemo(
    () => computeTeamStandings({ teams, prompts, submissions }),
    [teams, prompts, submissions]
  );

  const currentPromptIndex =
    phase.kind === "answering" ||
    phase.kind === "sinking" ||
    phase.kind === "reveal" ||
    phase.kind === "round_recap"
      ? phase.promptIndex
      : 0;

  const currentPrompt = prompts[currentPromptIndex] ?? prompts[0]!;

  const currentPromptSubmissions = useMemo(() => {
    const map: Record<string, RoundSubmission | undefined> = {};
    for (const team of teams) {
      map[team.id] = submissions[submissionKey(currentPrompt.id, team.id)];
    }
    return map;
  }, [teams, submissions, currentPrompt.id]);

  // Helper: find next team that hasn't answered a prompt yet
  const getNextUnansweredTeam = useCallback(
    (
      promptId: string,
      subs: Readonly<Record<string, RoundSubmission>>,
      afterTeamId?: string
    ): Team | null => {
      const startIndex = afterTeamId
        ? Math.max(
            0,
            teams.findIndex((t) => t.id === afterTeamId) + 1
          )
        : 0;
      for (let offset = 0; offset < teams.length; offset += 1) {
        const candidate = teams[(startIndex + offset) % teams.length];
        if (candidate && !subs[submissionKey(promptId, candidate.id)]) {
          return candidate;
        }
      }
      return null;
    },
    [teams]
  );

  // Submit answer handler
  const handleSubmitAnswer = useCallback(
    (rawInput: string, options?: { force?: boolean }) => {
      if (phase.kind !== "answering") return;
      const prompt = prompts[phase.promptIndex];
      if (!prompt) return;

      const trimmed = rawInput.trim();
      const force = options?.force ?? false;

      // Empty submit (PASS or timer expired) -> immediate NOTHING LANDED reveal
      if (!trimmed) {
        const missSub = evaluateSubmission({
          prompt,
          rawInput: "",
          teamId: phase.activeTeamId,
          allowCorrections: settings.answerCorrections,
        });
        setRejection(null);
        setSubmissions((prev) => ({
          ...prev,
          [submissionKey(prompt.id, phase.activeTeamId)]: missSub,
        }));
        synth.playTierReveal("miss");
        setPhase({
          kind: "reveal",
          promptIndex: phase.promptIndex,
          revealedTeamId: phase.activeTeamId,
        });
        return;
      }

      const evaluated = evaluateSubmission({
        prompt,
        rawInput: trimmed,
        teamId: phase.activeTeamId,
        allowCorrections: settings.answerCorrections,
      });

      // Unrecognized answer while time remains: reject with shake & helpful hint instead of instant elimination
      if (evaluated.tier === "miss" && !force) {
        const feedback = getRejectionFeedback({ prompt, rawInput: trimmed });
        synth.playReject();
        setRejection({
          message: feedback.message,
          suggestion: feedback.suggestion,
          rawInput: trimmed,
          nonce: Date.now(),
        });
        return;
      }

      setRejection(null);

      // Forced miss (Host Judge) -> go straight to Reveal so host can pick a tier
      if (evaluated.tier === "miss") {
        setSubmissions((prev) => ({
          ...prev,
          [submissionKey(prompt.id, phase.activeTeamId)]: evaluated,
        }));
        synth.playTierReveal("miss");
        setPhase({
          kind: "reveal",
          promptIndex: phase.promptIndex,
          revealedTeamId: phase.activeTeamId,
        });
        return;
      }

      // Valid answer -> play continuous open-ocean Krillion sinking plunge!
      const priorKey = submissionKey(prompt.id, phase.activeTeamId);
      const priorPoints = submissions[priorKey]?.points ?? 0;
      const currentStanding = standings.find(
        (s) => s.team.id === phase.activeTeamId
      );
      const startPoints = Math.max(
        0,
        (currentStanding?.totalPoints ?? 0) - priorPoints
      );
      const startDepthMeters = pointsToDepth(startPoints);
      // Real krillion.io tier-scaled dive durations
      const tierDurations: Record<RarityTier, number> = {
        miss: 400,
        plankton: 2300,
        schooler: 2600,
        rare: 3100,
        deep_cut: 3600,
        krillion: 4000,
      };
      const durationMs = tierDurations[evaluated.tier];

      setSinkingLivePoints(0);
      synth.playDescend();
      setPhase({
        kind: "sinking",
        promptIndex: phase.promptIndex,
        sinkingTeamId: phase.activeTeamId,
        startDepthMeters,
        startPoints,
        startTimeMs: performance.now(),
        durationMs,
        submission: evaluated,
      });
    },
    [phase, prompts, settings.answerCorrections, standings, submissions]
  );

  const handleSinkingProgress = useCallback((livePts: number) => {
    setSinkingLivePoints(livePts);
  }, []);

  const handleSinkingComplete = useCallback(() => {
    setPhase((prev) => {
      if (prev.kind !== "sinking") return prev;
      const prompt = prompts[prev.promptIndex];
      if (prompt) {
        setSubmissions((subs) => ({
          ...subs,
          [submissionKey(prompt.id, prev.sinkingTeamId)]: prev.submission,
        }));
      }
      setScoreSlam({
        nonce: Date.now(),
        gold: prev.submission.tier === "krillion",
      });
      synth.playTierReveal(prev.submission.tier);
      return {
        kind: "reveal",
        promptIndex: prev.promptIndex,
        revealedTeamId: prev.sinkingTeamId,
      };
    });
  }, [prompts]);

  const handleTierLineCrossed = useCallback((tierIndex: number) => {
    synth.playTierPass(tierIndex);
  }, []);

  // Countdown timer tick during answering phase
  useEffect(() => {
    if (
      phase.kind !== "answering" ||
      settings.timerSeconds <= 0 ||
      timerPaused
    ) {
      return;
    }

    if (secondsLeft <= 0) {
      handleSubmitAnswer("");
      return;
    }

    const id = window.setTimeout(() => {
      const next = secondsLeft - 1;
      setSecondsLeft(next);
      if (next > 0 && next <= 5) {
        synth.playSonarPing(true);
      } else if (next > 0 && next % 5 === 0) {
        synth.playSonarPing(false);
      }
    }, 1000);

    return () => window.clearTimeout(id);
  }, [phase.kind, secondsLeft, settings.timerSeconds, timerPaused, handleSubmitAnswer]);

  // Team CRUD
  function handleAddTeam(name: string) {
    const color = TEAM_PALETTE[teams.length % TEAM_PALETTE.length]!;
    const newTeam: Team = {
      id: `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      color,
      bonusPoints: 0,
    };
    setTeams((prev) => [...prev, newTeam]);
    synth.playClick();
  }

  function handleRemoveTeam(teamId: string) {
    if (teams.length <= 1) return;
    const remaining = teams.filter((t) => t.id !== teamId);
    setTeams(remaining);
    if (phase.kind === "answering" && phase.activeTeamId === teamId) {
      setPhase({ ...phase, activeTeamId: remaining[0]!.id });
    } else if (phase.kind === "reveal" && phase.revealedTeamId === teamId) {
      setPhase({ kind: "round_recap", promptIndex: phase.promptIndex });
    }
  }

  function handleRenameTeam(teamId: string, name: string) {
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, name } : t))
    );
  }

  function handleCycleTeamColor(teamId: string) {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        const idx = TEAM_PALETTE.indexOf(t.color);
        const nextColor = TEAM_PALETTE[(idx + 1) % TEAM_PALETTE.length]!;
        return { ...t, color: nextColor };
      })
    );
    synth.playClick();
  }

  function handleAdjustBonus(teamId: string, delta: number) {
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId ? { ...t, bonusPoints: t.bonusPoints + delta } : t
      )
    );
  }

  function handleUpdateSettings(patch: Partial<GameSettings>) {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.timerSeconds !== undefined && phase.kind === "answering") {
        setSecondsLeft(patch.timerSeconds);
      }
      return next;
    });
  }

  // Game Flow Transitions
  function startPrompt(promptIndex: number) {
    const firstTeam = teams[0];
    if (!firstTeam) return;
    setRejection(null);
    setSecondsLeft(settings.timerSeconds);
    setTimerPaused(false);
    synth.playDescend();
    setPhase({
      kind: "answering",
      promptIndex,
      activeTeamId: firstTeam.id,
    });
  }

  function handleBeginDescent() {
    if (teams.length === 0) return;
    setSubmissions({});
    setTeams((prev) => prev.map((t) => ({ ...t, bonusPoints: 0 })));
    startPrompt(0);
  }

  function handleSelectTeam(teamId: string) {
    if (phase.kind !== "answering") return;
    setRejection(null);
    setPhase({ ...phase, activeTeamId: teamId });
    synth.playClick();
  }

  function handleOverrideTier(teamId: string, tier: RarityTier) {
    if (phase.kind !== "reveal") return;
    const prompt = prompts[phase.promptIndex];
    if (!prompt) return;
    const key = submissionKey(prompt.id, teamId);
    const existing = submissions[key];
    if (!existing) return;

    const updated = applyHostOverride({ submission: existing, tier });
    setSubmissions((prev) => ({ ...prev, [key]: updated }));
    synth.playTierReveal(tier);
  }

  function handleReenterAnswer(teamId: string) {
    if (phase.kind !== "reveal" && phase.kind !== "round_recap") return;
    setRejection(null);
    setSecondsLeft(settings.timerSeconds);
    setTimerPaused(false);
    setPhase({
      kind: "answering",
      promptIndex: phase.promptIndex,
      activeTeamId: teamId,
    });
    synth.playClick();
  }

  function handleRevealContinue() {
    if (phase.kind === "reveal") {
      const prompt = prompts[phase.promptIndex];
      if (!prompt) return;
      const nextTeam = getNextUnansweredTeam(
        prompt.id,
        submissions,
        phase.revealedTeamId
      );
      if (nextTeam) {
        setSecondsLeft(settings.timerSeconds);
        setTimerPaused(false);
        synth.playClick();
        setPhase({
          kind: "answering",
          promptIndex: phase.promptIndex,
          activeTeamId: nextTeam.id,
        });
        return;
      }

      if (teams.length > 1) {
        synth.playClick();
        setPhase({ kind: "round_recap", promptIndex: phase.promptIndex });
        return;
      }

      // Solo flow: advance straight to next prompt or summary
      if (phase.promptIndex + 1 < prompts.length) {
        startPrompt(phase.promptIndex + 1);
      } else {
        synth.playDescend();
        setPhase({ kind: "done" });
      }
      return;
    }

    if (phase.kind === "round_recap") {
      if (phase.promptIndex + 1 < prompts.length) {
        startPrompt(phase.promptIndex + 1);
      } else {
        synth.playDescend();
        setPhase({ kind: "done" });
      }
    }
  }

  function handleReturnToSurface() {
    setSubmissions({});
    setTeams((prev) => prev.map((t) => ({ ...t, bonusPoints: 0 })));
    setPhase({ kind: "intro" });
    synth.playClick();
  }

  // Derive active team & visual ocean depth
  const activeTeamId =
    phase.kind === "answering"
      ? phase.activeTeamId
      : phase.kind === "sinking"
        ? phase.sinkingTeamId
        : phase.kind === "reveal"
          ? phase.revealedTeamId
          : standings[0]?.team.id ?? null;

  const activeStanding =
    standings.find((s) => s.team.id === activeTeamId) ?? standings[0];

  // During sinking, HUD DEPTH ticks up continuously while SCORE stays steady until landing (exact krillion.io!)
  const liveOverride =
    phase.kind === "sinking"
      ? {
          teamId: phase.sinkingTeamId,
          totalPoints: phase.startPoints,
          depthMeters:
            phase.startDepthMeters + sinkingLivePoints * METERS_PER_POINT,
        }
      : null;

  const visualDepthMeters =
    phase.kind === "intro"
      ? 0
      : liveOverride
        ? liveOverride.depthMeters
        : activeStanding
          ? activeStanding.depthMeters
          : 0;

  const isUrgent =
    phase.kind === "answering" &&
    settings.timerSeconds > 0 &&
    !timerPaused &&
    secondsLeft <= 5 &&
    secondsLeft > 0;

  const answeredCount = teams.filter(
    (t) => Boolean(currentPromptSubmissions[t.id])
  ).length;

  const activeTeamObj =
    teams.find((t) => t.id === activeTeamId) ?? teams[0]!;

  const revealedSub =
    phase.kind === "reveal"
      ? submissions[submissionKey(currentPrompt.id, phase.revealedTeamId)] ?? null
      : null;

  const nextPendingTeam =
    phase.kind === "reveal"
      ? getNextUnansweredTeam(currentPrompt.id, submissions, phase.revealedTeamId)
      : null;

  const sinkingDiveSpec =
    phase.kind === "sinking"
      ? {
          startDepthMeters: phase.startDepthMeters,
          targetDepthMeters:
            phase.startDepthMeters + phase.submission.depthMeters,
          startTimeMs: phase.startTimeMs,
          durationMs: phase.durationMs,
          finalTier: phase.submission.tier,
          answerLabel:
            phase.submission.matchedAnswer ?? phase.submission.rawInput,
        }
      : null;

  const mascotMode: MascotMode =
    phase.kind === "round_recap" ? "reveal" : phase.kind;

  return (
    <div className={`ds-world-shell ${settings.lowPowerMode ? "low-power" : ""}`}>
      <OceanWorld
        depthMeters={visualDepthMeters}
        mascotMode={mascotMode}
        lowPowerMode={settings.lowPowerMode}
        sinkingDive={sinkingDiveSpec}
        landedTier={phase.kind === "reveal" && revealedSub ? revealedSub.tier : null}
        activeLabel={teams.length > 1 ? "NOW" : "YOU"}
        isUrgent={isUrgent}
        onTierLineCrossed={handleTierLineCrossed}
      />

      <TopHud
        showPlayHud={phase.kind !== "intro" && phase.kind !== "done"}
        promptIndex={currentPromptIndex}
        totalPrompts={prompts.length}
        activeTeamId={activeTeamId}
        liveOverride={liveOverride}
        scoreSlamNonce={scoreSlam.nonce}
        scoreSlamGold={scoreSlam.gold}
        standings={standings}
        currentPromptSubmissions={currentPromptSubmissions}
        soundEnabled={settings.soundEnabled}
        canSelectTeam={phase.kind === "answering"}
        onSelectTeam={handleSelectTeam}
        onToggleSound={() =>
          handleUpdateSettings({ soundEnabled: !settings.soundEnabled })
        }
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHomeMenu={() => setSettingsOpen(true)}
      />

      {phase.kind === "intro" && (
        <LandingScreen
          teams={teams}
          promptCount={prompts.length}
          settings={settings}
          onAddTeam={handleAddTeam}
          onRemoveTeam={handleRemoveTeam}
          onRenameTeam={handleRenameTeam}
          onCycleTeamColor={handleCycleTeamColor}
          onBeginDescent={handleBeginDescent}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {phase.kind === "answering" && (
        <ActiveRound
          prompt={currentPrompt}
          promptIndex={phase.promptIndex}
          totalPrompts={prompts.length}
          activeTeam={activeTeamObj}
          totalTeams={teams.length}
          answeredCount={answeredCount}
          timerSeconds={settings.timerSeconds}
          secondsLeft={secondsLeft}
          timerPaused={timerPaused}
          rejection={rejection}
          onClearRejection={() => setRejection(null)}
          onTogglePause={() => setTimerPaused((p) => !p)}
          onResetTimer={() => {
            setSecondsLeft(settings.timerSeconds);
            setTimerPaused(false);
            synth.playClick();
          }}
          onSubmitAnswer={handleSubmitAnswer}
        />
      )}

      {phase.kind === "sinking" && (
        <SinkingView
          team={activeTeamObj}
          isMultiTeam={teams.length > 1}
          submission={phase.submission}
          startTimeMs={phase.startTimeMs}
          durationMs={phase.durationMs}
          lowPowerMode={settings.lowPowerMode}
          onProgress={handleSinkingProgress}
          onComplete={handleSinkingComplete}
        />
      )}

      {(phase.kind === "reveal" || phase.kind === "round_recap") && (
        <RevealView
          mode={phase.kind}
          prompt={currentPrompt}
          promptIndex={phase.promptIndex}
          totalPrompts={prompts.length}
          revealedTeam={
            phase.kind === "reveal"
              ? teams.find((t) => t.id === phase.revealedTeamId) ?? null
              : null
          }
          submission={revealedSub}
          nextPendingTeam={nextPendingTeam}
          standings={standings}
          currentPromptSubmissions={currentPromptSubmissions}
          onOverrideTier={handleOverrideTier}
          onReenterAnswer={handleReenterAnswer}
          onContinue={handleRevealContinue}
        />
      )}

      {phase.kind === "done" && (
        <SummaryScreen
          standings={standings}
          prompts={prompts}
          onPlayAgain={handleBeginDescent}
          onReturnToSurface={handleReturnToSurface}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          teams={teams}
          canResetGame={phase.kind !== "intro"}
          onUpdateSettings={handleUpdateSettings}
          onAddTeam={handleAddTeam}
          onRemoveTeam={handleRemoveTeam}
          onRenameTeam={handleRenameTeam}
          onCycleTeamColor={handleCycleTeamColor}
          onAdjustBonus={handleAdjustBonus}
          onOpenTierShuffler={() => setShufflerOpen(true)}
          onResetGame={handleReturnToSurface}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {shufflerOpen && (
        <TierShufflerModal
          basePrompts={BIBLE_PROMPTS}
          overrides={tierOverrides}
          onChangeTier={handleChangeAnswerTier}
          onResetAll={() => setTierOverrides({})}
          onClose={() => setShufflerOpen(false)}
        />
      )}
    </div>
  );
}

export default App;

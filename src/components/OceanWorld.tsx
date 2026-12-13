import { useEffect, useRef } from "react";
import { SCORED_TIERS, TIER_META } from "../engine/scoring";
import type { RarityTier } from "../types/game";
import { KrillSprite } from "./PixelSprites";

export type MascotMode =
  | "intro"
  | "descending"
  | "answering"
  | "sinking"
  | "reveal"
  | "done";

export interface SinkingDiveSpec {
  readonly startDepthMeters: number;
  readonly targetDepthMeters: number;
  readonly startTimeMs: number;
  readonly durationMs: number;
  readonly finalTier: RarityTier;
  readonly answerLabel: string;
}

interface OceanWorldProps {
  depthMeters: number;
  mascotMode: MascotMode;
  lowPowerMode?: boolean;
  sinkingDive?: SinkingDiveSpec | null;
  landedTier?: RarityTier | null;
  activeLabel?: string;
  isUrgent?: boolean;
  onTierLineCrossed?: (tierIndex: number, tierId: RarityTier) => void;
}

// Exact krillion.io scale: 2 CSS pixels per meter of ocean depth
export const PIXELS_PER_METER = 2;

export function tierEase(tier: RarityTier, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (tier === "plankton") {
    // Cosine ease-in-out
    return -(Math.cos(Math.PI * clamped) - 1) / 2;
  }
  // Real krillion.io cubic ease-in-out
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

export function chipSwoop(
  tier: RarityTier,
  t: number
): { dx: number; rot: number } {
  if (tier === "plankton") {
    const dx = 34 * Math.sin(7 * t) * (1 - 0.25 * t);
    return { dx, rot: 0.45 * dx };
  }
  if (tier === "krillion") {
    const dx = 24 * Math.sin(22 * t) * (1 - t);
    return { dx, rot: 0.48 * dx };
  }
  const dx = 14 * Math.sin(16 * t) * (1 - t);
  return { dx, rot: 0.4 * dx };
}

interface ColorStop {
  depth: number;
  rgb: [number, number, number];
}

// Exact krillion.io ocean depth palette stops
const OCEAN_STOPS: readonly ColorStop[] = [
  { depth: 0, rgb: [29, 85, 128] }, // #1d5580
  { depth: 150, rgb: [18, 58, 94] }, // #123a5e
  { depth: 350, rgb: [11, 21, 38] }, // #0b1526
  { depth: 800, rgb: [8, 16, 32] }, // #081020
  { depth: 1400, rgb: [5, 10, 20] }, // #050a14
  { depth: 2600, rgb: [14, 9, 22] }, // deep midnight/abyssal plum tint
  { depth: 5200, rgb: [2, 5, 11] }, // #02050b
];

const LANDMARKS: readonly { depth: number; label: string; major?: boolean }[] = [
  { depth: 200, label: "twilight zone", major: true },
  { depth: 530, label: "emperor penguins dive this deep" },
  { depth: 1000, label: "the midnight zone", major: true },
  { depth: 1850, label: "giant squid territory" },
  { depth: 3000, label: "the abyssal zone", major: true },
  { depth: 4600, label: "hydrothermal vents below" },
  { depth: 6000, label: "the hadal zone", major: true },
];

const TIER_THRESHOLDS = SCORED_TIERS.map((id) => ({
  id,
  label: TIER_META[id].label,
  points: TIER_META[id].points,
  depthOffset: TIER_META[id].depthMeters,
  color: TIER_META[id].color,
}));

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleOceanRgb(depthMeters: number): [number, number, number] {
  const d = Math.max(0, Math.min(7000, depthMeters));
  for (let i = 0; i < OCEAN_STOPS.length - 1; i += 1) {
    const a = OCEAN_STOPS[i]!;
    const b = OCEAN_STOPS[i + 1]!;
    if (d >= a.depth && d <= b.depth) {
      const t = (d - a.depth) / Math.max(1, b.depth - a.depth);
      return [
        Math.round(lerp(a.rgb[0], b.rgb[0], t)),
        Math.round(lerp(a.rgb[1], b.rgb[1], t)),
        Math.round(lerp(a.rgb[2], b.rgb[2], t)),
      ];
    }
  }
  const last = OCEAN_STOPS[OCEAN_STOPS.length - 1]!;
  return last.rgb;
}

function rgbStr(rgb: [number, number, number], alpha = 1): string {
  return alpha >= 1
    ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
    : `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

// Two parallax marine-snow layers (background slower, foreground faster — just like krillion.io)
const BACK_SNOW = Array.from({ length: 72 }, (_, i) => ({
  xFrac: ((i * 73 + 17) % 1000) / 1000,
  yMod: (i * 197 + 43) % 1200,
  r: 1.2 + ((i * 19) % 14) * 0.1,
  alpha: 0.12 + ((i * 23) % 24) / 100,
  parallax: 0.38 + ((i * 13) % 45) / 100,
  drift: 4 + (i % 7) * 2,
}));

const FORE_SNOW = Array.from({ length: 28 }, (_, i) => ({
  xFrac: ((i * 131 + 29) % 1000) / 1000,
  yMod: (i * 251 + 71) % 1200,
  r: 1.8 + ((i * 11) % 14) * 0.12,
  alpha: 0.18 + ((i * 29) % 26) / 100,
  parallax: 1.15 + ((i * 17) % 40) / 100,
  drift: 7 + (i % 5) * 3,
}));

// Wandering pixel fish silhouettes in shallow/twilight water
const FISH_SCHOOL = [
  { xBase: 0.16, depth: 58, dir: 1, speed: 0.011, size: 7 },
  { xBase: 0.24, depth: 74, dir: 1, speed: 0.013, size: 5.5 },
  { xBase: 0.78, depth: 66, dir: -1, speed: 0.01, size: 6.5 },
  { xBase: 0.62, depth: 112, dir: -1, speed: 0.014, size: 5 },
  { xBase: 0.34, depth: 145, dir: 1, speed: 0.009, size: 6 },
  { xBase: 0.84, depth: 170, dir: -1, speed: 0.012, size: 5.5 },
  { xBase: 0.22, depth: 265, dir: 1, speed: 0.01, size: 6.5 },
  { xBase: 0.72, depth: 340, dir: -1, speed: 0.011, size: 5.5 },
  { xBase: 0.42, depth: 460, dir: 1, speed: 0.009, size: 6 },
  { xBase: 0.8, depth: 610, dir: -1, speed: 0.008, size: 6.5 },
];

// Swaying pixel kelp fronds framing left & right underwater edges (like real krillion.io!)
const KELP_FRONDS = [
  { side: "left" as const, xOffset: 24, depthStart: 120, depthEnd: 680, segments: 16, phase: 0.2 },
  { side: "left" as const, xOffset: 74, depthStart: 220, depthEnd: 740, segments: 14, phase: 1.5 },
  { side: "left" as const, xOffset: 120, depthStart: 360, depthEnd: 790, segments: 12, phase: 2.8 },
  { side: "right" as const, xOffset: 38, depthStart: 160, depthEnd: 700, segments: 15, phase: 0.9 },
  { side: "right" as const, xOffset: 92, depthStart: 290, depthEnd: 760, segments: 13, phase: 2.1 },
];

// Bioluminescent dots in deeper zones
const BIO_DOTS = Array.from({ length: 28 }, (_, i) => ({
  xFrac: ((i * 89 + 37) % 920 + 40) / 1000,
  depth: 760 + (i % 14) * 185 + ((i * 41) % 70),
  hue: i % 3 === 0 ? "77, 227, 255" : i % 3 === 1 ? "255, 93, 143" : "167, 139, 250",
  phase: i * 0.7,
}));

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: "spark" | "bubble" | "ink";
}

export function OceanWorld({
  depthMeters,
  mascotMode,
  lowPowerMode = false,
  sinkingDive = null,
  landedTier = null,
  activeLabel = "YOU",
  isUrgent = false,
  onTierLineCrossed,
}: OceanWorldProps) {
  const seaCanvasRef = useRef<HTMLCanvasElement>(null);
  const foreCanvasRef = useRef<HTMLCanvasElement>(null);
  const mascotRef = useRef<HTMLDivElement>(null);

  const propsRef = useRef({
    depthMeters,
    mascotMode,
    lowPowerMode,
    sinkingDive,
    landedTier,
    activeLabel,
    onTierLineCrossed,
  });
  propsRef.current = {
    depthMeters,
    mascotMode,
    lowPowerMode,
    sinkingDive,
    landedTier,
    activeLabel,
    onTierLineCrossed,
  };

  // Persistent camera & mascot physics state across renders
  const camTargetRef = useRef(mascotMode === "intro" ? -45 : depthMeters);
  const camSmoothRef = useRef(mascotMode === "intro" ? -45 : depthMeters);
  const mascotPosRef = useRef({ x: 0, y: 0, rot: 0, initialized: false });
  const particlesRef = useRef<FxParticle[]>([]);
  const crossedTiersRef = useRef<Set<string>>(new Set());
  const flashedLinesRef = useRef<Map<string, number>>(new Map());
  const prevDiveStartRef = useRef<number | null>(null);
  const prevLandedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const seaCanvas = seaCanvasRef.current;
    const foreCanvas = foreCanvasRef.current;
    if (!seaCanvas || !foreCanvas) return;

    const sCtx = seaCanvas.getContext("2d");
    const fCtx = foreCanvas.getContext("2d");
    if (!sCtx || !fCtx) return;

    let rafId = 0;
    let lastNow = performance.now();
    let elapsedSec = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);

      seaCanvas!.width = Math.max(1, Math.round(width * dpr));
      seaCanvas!.height = Math.max(1, Math.round(height * dpr));
      foreCanvas!.width = Math.max(1, Math.round(width * dpr));
      foreCanvas!.height = Math.max(1, Math.round(height * dpr));
    }

    resize();
    window.addEventListener("resize", resize);

    function spawnParticles(
      x: number,
      y: number,
      count: number,
      color: string,
      kind: FxParticle["kind"],
      spread = 110
    ) {
      const list = particlesRef.current;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
        const speed =
          kind === "bubble"
            ? 24 + Math.random() * 44
            : kind === "ink"
              ? 18 + Math.random() * 38
              : 45 + Math.random() * spread;
        list.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 10,
          vx:
            kind === "bubble"
              ? (Math.random() - 0.5) * 28
              : Math.cos(angle) * speed,
          vy:
            kind === "bubble"
              ? -(38 + Math.random() * 64)
              : Math.sin(angle) * speed - (kind === "spark" ? 18 : 0),
          size:
            kind === "ink"
              ? 14 + Math.random() * 20
              : kind === "bubble"
                ? 2.5 + Math.random() * 3.5
                : 3 + Math.random() * 3.5,
          color,
          life: 0,
          maxLife:
            kind === "ink"
              ? 0.9 + Math.random() * 0.5
              : kind === "bubble"
                ? 0.85 + Math.random() * 0.65
                : 0.55 + Math.random() * 0.45,
          kind,
        });
      }
      if (list.length > 260) {
        list.splice(0, list.length - 260);
      }
    }

    function drawPixelCloud(
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      scale: number,
      alpha: number
    ) {
      const u = Math.round(scale);
      const x = Math.round(cx);
      const y = Math.round(cy);
      ctx.save();
      ctx.globalAlpha = alpha;
      // Bright pixel-stepped cloud puff matching krillion.io
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 9 * u, y, 10 * u, 3 * u);
      ctx.fillRect(x + 6 * u, y + 2 * u, 18 * u, 4 * u);
      ctx.fillRect(x + 3 * u, y + 5 * u, 26 * u, 4 * u);
      ctx.fillStyle = "#edf7fb";
      ctx.fillRect(x, y + 8 * u, 33 * u, 3 * u);
      ctx.fillStyle = "#d9eef6";
      ctx.fillRect(x + 2 * u, y + 10 * u, 29 * u, 2 * u);
      ctx.restore();
    }

    function drawPixelSun(ctx: CanvasRenderingContext2D, sx: number, sy: number) {
      const x = Math.round(sx);
      const y = Math.round(sy);
      // Soft ambient sun halo
      const halo = ctx.createRadialGradient(x, y, 14, x, y, 118);
      halo.addColorStop(0, "rgba(255, 238, 165, 0.72)");
      halo.addColorStop(0.5, "rgba(255, 235, 160, 0.24)");
      halo.addColorStop(1, "rgba(255, 235, 160, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(x - 120, y - 120, 240, 240);

      // Stepped pixel octagon sun
      const p = 6;
      ctx.fillStyle = "#ffe07d";
      ctx.fillRect(x - 4 * p, y - 6 * p, 8 * p, 12 * p);
      ctx.fillRect(x - 6 * p, y - 4 * p, 12 * p, 8 * p);
      ctx.fillRect(x - 5 * p, y - 5 * p, 10 * p, 10 * p);
      ctx.fillStyle = "#ffec9e";
      ctx.fillRect(x - 4 * p, y - 4 * p, 8 * p, 8 * p);
      ctx.fillStyle = "#fff4be";
      ctx.fillRect(x - 3 * p, y - 3 * p, 6 * p, 6 * p);
    }

    function drawBoat(
      ctx: CanvasRenderingContext2D,
      bx: number,
      by: number,
      tiltRad: number
    ) {
      ctx.save();
      ctx.translate(Math.round(bx), Math.round(by));
      ctx.rotate(tiltRad);
      const p = 3;
      // Pink flag
      ctx.fillStyle = "#ff5d8f";
      ctx.fillRect(-7 * p, -12 * p, 6 * p, 3 * p);
      ctx.fillRect(-9 * p, -11 * p, 2 * p, 2 * p);
      // Mast
      ctx.fillStyle = "#0b172a";
      ctx.fillRect(-1 * p, -13 * p, 1.5 * p, 9 * p);
      // Cabin
      ctx.fillRect(-5 * p, -6 * p, 8 * p, 4 * p);
      ctx.fillStyle = "rgba(130, 224, 255, 0.75)";
      ctx.fillRect(-3 * p, -5 * p, 2 * p, 2 * p);
      ctx.fillRect(0, -5 * p, 1.5 * p, 2 * p);
      // Hull
      ctx.fillStyle = "#0b172a";
      ctx.fillRect(-12 * p, -2 * p, 24 * p, 2.5 * p);
      ctx.fillRect(-10 * p, 0.5 * p, 20 * p, 2 * p);
      ctx.fillRect(10 * p, -3.5 * p, 3 * p, 2 * p);
      ctx.restore();
    }

    function drawFish(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      dir: number,
      alpha: number
    ) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.fillStyle = `rgba(4, 11, 22, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 1.6, size * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-size * 1.3, 0);
      ctx.lineTo(-size * 2.5, -size * 0.85);
      ctx.lineTo(-size * 2.5, size * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawKelpFrond(
      ctx: CanvasRenderingContext2D,
      baseX: number,
      yStart: number,
      yEnd: number,
      segments: number,
      phase: number,
      timeSec: number,
      alpha: number
    ) {
      if (yEnd < -60 || yStart > height + 60) return;
      ctx.save();
      ctx.fillStyle = `rgba(4, 14, 28, ${alpha})`;
      const stepY = (yEnd - yStart) / segments;
      for (let i = 0; i <= segments; i += 1) {
        const y = yStart + i * stepY;
        if (y < -24 || y > height + 24) continue;
        const sway = Math.sin(timeSec * 1.15 + phase + i * 0.42) * (10 + i * 0.9);
        const cx = Math.round(baseX + sway);
        // Stem pixel
        ctx.fillRect(cx - 2, Math.round(y), 5, Math.ceil(stepY) + 2);
        // Alternating pixel leaf blades
        const leafDir = i % 2 === 0 ? 1 : -1;
        const leafW = 14 + (i % 3) * 5;
        ctx.fillRect(
          leafDir > 0 ? cx + 3 : cx - 3 - leafW,
          Math.round(y + stepY * 0.25),
          leafW,
          6
        );
        ctx.fillRect(
          leafDir > 0 ? cx + 6 : cx - 6 - Math.max(6, leafW - 5),
          Math.round(y + stepY * 0.25 - 4),
          Math.max(6, leafW - 5),
          4
        );
      }
      ctx.restore();
    }

    function renderFrame(now: number) {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;

      const {
        depthMeters: targetDepth,
        mascotMode: mode,
        lowPowerMode: lowPower,
        sinkingDive: dive,
        landedTier: landed,
        activeLabel: label,
        onTierLineCrossed: onCross,
      } = propsRef.current;

      if (!lowPower) {
        elapsedSec += dt;
      }

      // Reset crossing trackers when a new dive starts
      if (dive && prevDiveStartRef.current !== dive.startTimeMs) {
        prevDiveStartRef.current = dive.startTimeMs;
        crossedTiersRef.current.clear();
        flashedLinesRef.current.clear();
      } else if (!dive) {
        prevDiveStartRef.current = null;
      }

      // ---- CAMERA PHYSICS (Real krillion.io ep -> em -> eg) ----
      let chipDepth: number | null = null;
      let diveProgress = 0;

      if (dive) {
        const rawT = Math.min(
          1,
          Math.max(0, (now - dive.startTimeMs) / Math.max(1, dive.durationMs))
        );
        diveProgress = rawT;
        const eased = tierEase(dive.finalTier, rawT);
        chipDepth =
          dive.startDepthMeters +
          (dive.targetDepthMeters - dive.startDepthMeters) * eased;
        // Camera smoothly leads slightly below the falling chip just like real krillion.io!
        camTargetRef.current = chipDepth + 20 * (1 - rawT);
      } else if (mode === "intro") {
        // Places 0m waterline ~53% down so sky/boat sit cleanly above the bottom underwater dock
        camTargetRef.current = -18;
      } else {
        camTargetRef.current = targetDepth;
      }

      if (lowPower) {
        camSmoothRef.current = camTargetRef.current;
      } else {
        // Frame-rate independent exponential spring chasing camTargetRef
        const dampRate = dive ? 9.5 : 5.8;
        const factor = 1 - Math.exp(-dampRate * dt);
        camSmoothRef.current += (camTargetRef.current - camSmoothRef.current) * factor;
      }

      // Gentle living underwater buoyancy bob (real krillion.io: 2.2 * sin(0.45 * t))
      const bobMeters = lowPower ? 0 : 2.0 * Math.sin(0.5 * elapsedSec);
      const eg = camSmoothRef.current + (dive ? 0 : bobMeters);

      // World-to-screen Y helper (exact krillion.io formula: ey(m) = (m - eg) * 2 + height/2)
      const ey = (meters: number) =>
        (meters - eg) * PIXELS_PER_METER + height * 0.5;

      const surfaceY = ey(0);

      // Trigger landing burst once when Reveal arrives
      const landedKey =
        mode === "reveal" && landed ? `${targetDepth}-${landed}` : null;
      if (landedKey && landedKey !== prevLandedKeyRef.current) {
        prevLandedKeyRef.current = landedKey;
        if (landed && landed !== "miss") {
          const burstColor = TIER_META[landed].color;
          spawnParticles(
            width * 0.5,
            height * 0.46,
            landed === "krillion" ? 32 : landed === "deep_cut" ? 22 : 16,
            burstColor,
            "spark",
            landed === "krillion" ? 180 : 120
          );
          spawnParticles(width * 0.5, height * 0.5, 10, "#9bf2ff", "bubble");
        }
      } else if (!landedKey) {
        prevLandedKeyRef.current = null;
      }

      // ================================================================
      // 1. SEA CANVAS (Full Retina DPR: Ocean Gradient, Kelp, Fish, Sky, Smooth Wave)
      // ================================================================
      sCtx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Smooth 3-stop vertical ocean depth gradient sampled from real krillion.io palette
      const topRgb = sampleOceanRgb(eg - height * 0.25);
      const midRgb = sampleOceanRgb(eg);
      const botRgb = sampleOceanRgb(eg + height * 0.25);
      const seaGrad = sCtx!.createLinearGradient(0, 0, 0, height);
      seaGrad.addColorStop(0, rgbStr(topRgb));
      seaGrad.addColorStop(0.5, rgbStr(midRgb));
      seaGrad.addColorStop(1, rgbStr(botRgb));
      sCtx!.fillStyle = seaGrad;
      sCtx!.fillRect(0, 0, width, height);

      // Subtle swaying pixel kelp/seaweed fronds along left & right underwater edges
      if (width >= 520) {
        for (const k of KELP_FRONDS) {
          const kx = k.side === "left" ? k.xOffset : width - k.xOffset;
          const yStart = ey(k.depthStart);
          const yEnd = ey(k.depthEnd);
          drawKelpFrond(
            sCtx!,
            kx,
            yStart,
            yEnd,
            k.segments,
            k.phase,
            elapsedSec,
            0.34
          );
        }
      }

      // Wandering underwater fish silhouettes (visible on landing AND during shallow/twilight play!)
      for (const f of FISH_SCHOOL) {
        const fy = ey(f.depth);
        if (fy < Math.max(surfaceY + 18, -30) || fy > height + 30) continue;
        const xNorm = ((f.xBase + elapsedSec * f.speed * f.dir) % 1 + 1) % 1;
        const fx = xNorm * (width + 60) - 30;
        const alpha = Math.max(0.18, 0.58 - Math.max(0, eg) / 1400);
        drawFish(sCtx!, fx, fy, f.size, f.dir, alpha);
      }

      // Subtle glowing bioluminescent dots in deeper zones (800m+)
      if (eg > 550) {
        for (const dot of BIO_DOTS) {
          const dy = ey(dot.depth);
          if (dy < -20 || dy > height + 20) continue;
          const pulse = 0.22 + 0.32 * (0.5 + 0.5 * Math.sin(elapsedSec * 2.1 + dot.phase));
          const dx = dot.xFrac * width;
          sCtx!.fillStyle = `rgba(${dot.hue}, ${pulse})`;
          sCtx!.fillRect(Math.round(dx), Math.round(dy), 3, 3);
        }
      }

      // Subtle wavy bioluminescent thermocline dots around 450m–900m (just like krillion.io!)
      const thermoY = ey(640);
      if (thermoY > -40 && thermoY < height + 40) {
        sCtx!.fillStyle = "rgba(77, 227, 255, 0.16)";
        for (let tx = 16; tx < width - 48; tx += 22) {
          const wy =
            thermoY +
            Math.sin(tx * 0.014 + elapsedSec * 0.8) * 14 +
            Math.cos(tx * 0.007) * 8;
          sCtx!.fillRect(tx, Math.round(wy), 3, 3);
        }
      }

      // Background parallax marine snow
      for (const sp of BACK_SNOW) {
        const sy =
          (((sp.yMod - eg * PIXELS_PER_METER * sp.parallax - elapsedSec * sp.drift) %
            (height + 60)) +
            (height + 60)) %
            (height + 60) -
          30;
        if (sy < surfaceY + 8) continue;
        sCtx!.fillStyle = `rgba(200, 222, 255, ${sp.alpha})`;
        sCtx!.fillRect(Math.round(sp.xFrac * width), Math.round(sy), sp.r, sp.r);
      }

      // Sky, Fluffy Pixel Clouds, Glowing Pixel Sun, Boat, and Smooth Dual-Sine Waterline!
      if (surfaceY > -40) {
        const skyH = Math.max(0, Math.ceil(surfaceY + 12));
        if (skyH > 0) {
          const skyGrad = sCtx!.createLinearGradient(0, Math.max(0, surfaceY - 520), 0, skyH);
          skyGrad.addColorStop(0, "#79c2e2");
          skyGrad.addColorStop(0.42, "#a9d9eb");
          skyGrad.addColorStop(0.8, "#d9eff6");
          skyGrad.addColorStop(1, "#edf7f9");
          sCtx!.fillStyle = skyGrad;
          sCtx!.fillRect(0, 0, width, skyH);

          // Glowing Pixel Sun on the upper right
          drawPixelSun(sCtx!, width * 0.84, surfaceY - Math.min(250, height * 0.31));

          // Multi-layered fluffy pixel clouds across the sky
          const cloudDrift = lowPower ? 0 : Math.sin(elapsedSec * 0.12) * 8;
          drawPixelCloud(sCtx!, width * 0.14 + cloudDrift, surfaceY - height * 0.49, 4.6, 0.92);
          drawPixelCloud(sCtx!, width * 0.72 - cloudDrift * 0.7, surfaceY - height * 0.47, 3.4, 0.88);
          drawPixelCloud(sCtx!, width * 0.17 - cloudDrift * 0.5, surfaceY - height * 0.28, 5.2, 0.94);
          drawPixelCloud(sCtx!, width * 0.55 + cloudDrift * 0.6, surfaceY - height * 0.25, 3.6, 0.86);
          drawPixelCloud(sCtx!, width * 0.83 - cloudDrift * 0.4, surfaceY - height * 0.17, 3.2, 0.82);
        }

        // Boat rocking gently ON the smooth sine wave
        const boatX = width * 0.28;
        const boatWaveY =
          surfaceY +
          3 * Math.sin(0.02 * boatX + 1.6 * elapsedSec) +
          2.4 * Math.sin(0.011 * boatX - elapsedSec);
        const boatSlope =
          0.06 * Math.cos(0.02 * boatX + 1.6 * elapsedSec) +
          0.026 * Math.cos(0.011 * boatX - elapsedSec);
        drawBoat(sCtx!, boatX, boatWaveY - 2, lowPower ? 0 : boatSlope * 0.45);

        // Exact krillion.io smooth dual-sine waterline wave (8px polyline + soft foam crest!)
        sCtx!.beginPath();
        sCtx!.moveTo(0, surfaceY + 42);
        for (let wx = 0; wx <= width + 8; wx += 8) {
          const wy =
            surfaceY +
            3 * Math.sin(0.02 * wx + 1.6 * elapsedSec) +
            2.4 * Math.sin(0.011 * wx - elapsedSec);
          sCtx!.lineTo(wx, wy);
        }
        sCtx!.lineTo(width + 8, surfaceY + 42);
        sCtx!.closePath();
        sCtx!.fillStyle = rgbStr(sampleOceanRgb(0));
        sCtx!.fill();

        // Crisp translucent foam crest line
        sCtx!.beginPath();
        for (let wx = 0; wx <= width + 8; wx += 8) {
          const wy =
            surfaceY +
            3 * Math.sin(0.02 * wx + 1.6 * elapsedSec) +
            2.4 * Math.sin(0.011 * wx - elapsedSec);
          if (wx === 0) sCtx!.moveTo(wx, wy);
          else sCtx!.lineTo(wx, wy);
        }
        sCtx!.strokeStyle = "rgba(232, 241, 255, 0.55)";
        sCtx!.lineWidth = 2;
        sCtx!.stroke();
      }

      // Soft featherless underwater sunlight shafts drawn AFTER wave fill (0 alpha at both ends — zero hard line!)
      const rayStrength = Math.max(0, 1 - Math.max(0, eg) / 380);
      if (rayStrength > 0.01) {
        const rayTop = Math.max(-40, surfaceY + 6);
        const rayHeight = Math.min(height * 0.88, 540);
        const rayCols = [0.18, 0.46, 0.74];
        for (let i = 0; i < rayCols.length; i += 1) {
          const rx = width * rayCols[i]!;
          const wTop = 64 + i * 16;
          const grad = sCtx!.createLinearGradient(
            rx,
            rayTop,
            rx - 65,
            rayTop + rayHeight
          );
          grad.addColorStop(0, "rgba(115, 226, 255, 0)");
          grad.addColorStop(0.14, `rgba(115, 226, 255, ${0.06 * rayStrength})`);
          grad.addColorStop(0.55, `rgba(77, 227, 255, ${0.025 * rayStrength})`);
          grad.addColorStop(1, "rgba(77, 227, 255, 0)");
          sCtx!.fillStyle = grad;
          sCtx!.beginPath();
          sCtx!.moveTo(rx - wTop * 0.42, rayTop);
          sCtx!.lineTo(rx + wTop * 0.42, rayTop);
          sCtx!.lineTo(rx + wTop * 1.0 - 70, rayTop + rayHeight);
          sCtx!.lineTo(rx - wTop * 1.0 - 70, rayTop + rayHeight);
          sCtx!.closePath();
          sCtx!.fill();
        }
      }

      // ================================================================
      // 2. FOREGROUND CANVAS (Full Retina DPR: Deep-Cut Spotlight, Tier Lines, Particles, Depth Ruler)
      // ================================================================
      fCtx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      fCtx!.clearRect(0, 0, width, height);

      // Foreground faster marine snow
      for (const sp of FORE_SNOW) {
        const sy =
          (((sp.yMod - eg * PIXELS_PER_METER * sp.parallax - elapsedSec * sp.drift) %
            (height + 60)) +
            (height + 60)) %
            (height + 60) -
          30;
        if (sy < surfaceY + 12) continue;
        fCtx!.fillStyle = `rgba(224, 238, 255, ${sp.alpha})`;
        fCtx!.fillRect(Math.round(sp.xFrac * width), Math.round(sy), sp.r, sp.r);
      }

      // Compute falling chip screen coords if currently sinking
      let chipX = width * 0.5;
      let chipY = height * 0.5;
      if (dive && chipDepth !== null) {
        const swoop = chipSwoop(dive.finalTier, diveProgress);
        chipX = width * 0.5 + swoop.dx;
        chipY = ey(chipDepth);

        // Tier-specific mid-dive ambient particles!
        if (!lowPower && diveProgress < 0.96) {
          if (dive.finalTier === "plankton" && Math.random() < 0.25) {
            spawnParticles(chipX, chipY, 1, "#b4cde8", "bubble");
          } else if (dive.finalTier === "schooler" && Math.random() < 0.22) {
            spawnParticles(chipX, chipY, 1, "#4de3ff", "bubble");
          } else if (dive.finalTier === "rare" && Math.random() < 0.2) {
            spawnParticles(chipX, chipY, 1, "rgba(255, 78, 122, 0.45)", "ink");
          } else if (dive.finalTier === "deep_cut" && Math.random() < 0.28) {
            spawnParticles(chipX, chipY, 1, "#a78bfa", "spark", 55);
          } else if (dive.finalTier === "krillion" && Math.random() < 0.45) {
            spawnParticles(chipX, chipY, 2, "#ffd166", "spark", 75);
          }
        }

        // Deep-Cut dramatic underwater radial spotlight tracking the plummeting chip!
        if (dive.finalTier === "deep_cut" && diveProgress > 0.15) {
          const dimAlpha = Math.sin(Math.min(1, diveProgress) * Math.PI) * 0.55;
          const spot = fCtx!.createRadialGradient(chipX, chipY, 48, chipX, chipY, 340);
          spot.addColorStop(0, "rgba(5, 10, 20, 0)");
          spot.addColorStop(1, `rgba(2, 5, 14, ${dimAlpha})`);
          fCtx!.fillStyle = spot;
          fCtx!.fillRect(0, 0, width, height);
        }

        // Schooler flanking fish swimming alongside the plunging chip!
        if (dive.finalTier === "schooler" && diveProgress > 0.1 && diveProgress < 0.95) {
          const schoolAlpha = Math.sin(diveProgress * Math.PI) * 0.55;
          for (let fi = 0; fi < 4; fi += 1) {
            const side = fi % 2 === 0 ? -1 : 1;
            const fx = chipX + side * (95 + fi * 18) + Math.sin(elapsedSec * 4 + fi) * 8;
            const fy = chipY + (fi - 1.5) * 24;
            fCtx!.fillStyle = `rgba(77, 227, 255, ${schoolAlpha})`;
            fCtx!.fillRect(Math.round(fx - 6), Math.round(fy - 2), 12, 4);
            fCtx!.fillRect(Math.round(fx - side * 9), Math.round(fy - 4), 4, 8);
          }
        }
      }

      // Ambient world-coordinate depth landmarks
      const showRuler = mode !== "intro" && mode !== "done" && width >= 620;
      const rulerX = width - 14;
      if (mode !== "intro" && mode !== "done" && width >= 540) {
        fCtx!.font = '16px "VT323", monospace';
        fCtx!.textAlign = "right";
        fCtx!.textBaseline = "middle";
        for (const lm of LANDMARKS) {
          const ly = ey(lm.depth);
          if (ly < 110 || ly > height - 90) continue;
          if (mode === "reveal" && Math.abs(ly - height * 0.5) < 62) continue;
          fCtx!.fillStyle = lm.major
            ? "rgba(145, 174, 214, 0.42)"
            : "rgba(125, 147, 184, 0.3)";
          fCtx!.fillText(`${lm.label}  ——`, rulerX - 72, Math.round(ly));
        }
      }

      // Full-width dashed tier threshold lines during sinking (with flash & particle burst on crossing!)
      if (dive && chipDepth !== null) {
        const lineLeft = width >= 760 ? Math.max(24, width * 0.5 - 410) : 12;
        const lineRight = showRuler ? rulerX - 66 : width - 16;

        for (let idx = 0; idx < TIER_THRESHOLDS.length; idx += 1) {
          const th = TIER_THRESHOLDS[idx]!;
          const thWorldDepth = dive.startDepthMeters + th.depthOffset;
          const ty = ey(thWorldDepth);

          // Detect crossing the exact moment chipDepth passes thWorldDepth
          if (chipDepth >= thWorldDepth - 3 && !crossedTiersRef.current.has(th.id)) {
            crossedTiersRef.current.add(th.id);
            flashedLinesRef.current.set(th.id, now);
            onCross?.(idx + 1, th.id);
            spawnParticles(chipX, Math.max(80, Math.min(height - 40, ty)), 10, th.color, "spark", 130);
          }

          if (ty < 76 || ty > height - 24) continue;

          const crossed = crossedTiersRef.current.has(th.id);
          const flashStart = flashedLinesRef.current.get(th.id);
          const flashBoost =
            flashStart !== undefined
              ? Math.max(0, 1 - (now - flashStart) / 550)
              : 0;

          fCtx!.save();
          fCtx!.beginPath();
          fCtx!.setLineDash([5, 5]);
          fCtx!.lineWidth = crossed ? 2 + flashBoost * 1.5 : 1.5;
          fCtx!.strokeStyle = crossed
            ? th.color
            : "rgba(125, 147, 184, 0.34)";
          if (crossed) {
            fCtx!.shadowColor = th.color;
            fCtx!.shadowBlur = 10 + flashBoost * 18;
          }
          fCtx!.moveTo(lineLeft, Math.round(ty) + 0.5);
          fCtx!.lineTo(lineRight, Math.round(ty) + 0.5);
          fCtx!.stroke();
          fCtx!.setLineDash([]);

          fCtx!.font = '18px "VT323", monospace';
          fCtx!.textAlign = "right";
          fCtx!.textBaseline = "bottom";
          fCtx!.fillStyle = crossed ? th.color : "rgba(125, 147, 184, 0.58)";
          fCtx!.fillText(`${th.label} · ${th.points}`, lineRight - 4, Math.round(ty) - 5);
          fCtx!.restore();
        }
      } else if (mode === "reveal" && landed && landed !== "miss") {
        // Subtle landed dashed horizon rule aligned with center reveal depth
        const meta = TIER_META[landed];
        const lineLeft = width >= 760 ? Math.max(24, width * 0.5 - 410) : 12;
        const lineRight = showRuler ? rulerX - 66 : width - 16;
        const ry = ey(targetDepth);
        if (ry > 90 && ry < height - 40) {
          fCtx!.save();
          fCtx!.beginPath();
          fCtx!.setLineDash([4, 5]);
          fCtx!.lineWidth = 1.5;
          fCtx!.strokeStyle = `${meta.color}4d`;
          fCtx!.moveTo(lineLeft, Math.round(ry) + 0.5);
          fCtx!.lineTo(lineRight, Math.round(ry) + 0.5);
          fCtx!.stroke();
          fCtx!.setLineDash([]);
          fCtx!.restore();
        }
      }

      // Update & draw active FX particles (sparks, bubbles, crimson ink puffs)
      const parts = particlesRef.current;
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const p = parts[i]!;
        p.life += dt;
        if (p.life >= p.maxLife) {
          parts.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "spark") {
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
        const alpha = 1 - p.life / p.maxLife;
        if (p.kind === "ink") {
          const rad = p.size * (0.7 + p.life * 1.4);
          const inkGrad = fCtx!.createRadialGradient(p.x, p.y, 1, p.x, p.y, rad);
          inkGrad.addColorStop(0, `rgba(255, 72, 118, ${alpha * 0.35})`);
          inkGrad.addColorStop(1, "rgba(255, 72, 118, 0)");
          fCtx!.fillStyle = inkGrad;
          fCtx!.fillRect(p.x - rad, p.y - rad, rad * 2, rad * 2);
        } else if (p.kind === "bubble") {
          fCtx!.strokeStyle = `rgba(180, 238, 255, ${alpha * 0.8})`;
          fCtx!.lineWidth = 1.2;
          fCtx!.strokeRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        } else {
          fCtx!.save();
          fCtx!.globalAlpha = alpha;
          fCtx!.fillStyle = p.color;
          fCtx!.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
          fCtx!.restore();
        }
      }

      // Buttery-smooth retina Right-Edge Depth Ruler (exact krillion.io 10m / 50m / 100m ticks!)
      if (showRuler) {
        const spineTop = Math.max(138, Math.min(height, surfaceY));
        const spineBot = height - 18;

        fCtx!.strokeStyle = "rgba(125, 147, 184, 0.5)";
        fCtx!.lineWidth = 2;
        fCtx!.beginPath();
        fCtx!.moveTo(rulerX, spineTop);
        fCtx!.lineTo(rulerX, spineBot);
        fCtx!.stroke();

        const minM = Math.max(
          0,
          Math.floor((eg - (height * 0.5 - 138) / PIXELS_PER_METER) / 10) * 10
        );
        const maxM =
          Math.ceil((eg + (spineBot - height * 0.5) / PIXELS_PER_METER) / 10) * 10;

        const markerDepth = dive && chipDepth !== null ? chipDepth : targetDepth;
        const markerY = Math.max(146, Math.min(spineBot - 8, ey(markerDepth)));

        fCtx!.font = '14px "VT323", monospace';
        fCtx!.textAlign = "right";
        fCtx!.textBaseline = "middle";
        fCtx!.lineWidth = 1.5;

        for (let m = minM; m <= maxM; m += 10) {
          const y = ey(m);
          if (y < 140 || y > spineBot) continue;

          const isMajor = m % 100 === 0;
          const isHalf = !isMajor && m % 50 === 0;
          const tickLen = isMajor ? 16 : isHalf ? 10 : 5;

          fCtx!.strokeStyle = isMajor
            ? "rgba(162, 188, 224, 0.65)"
            : isHalf
              ? "rgba(125, 147, 184, 0.44)"
              : "rgba(125, 147, 184, 0.24)";
          fCtx!.beginPath();
          fCtx!.moveTo(rulerX - tickLen, Math.round(y) + 0.5);
          fCtx!.lineTo(rulerX, Math.round(y) + 0.5);
          fCtx!.stroke();

          if (isMajor && Math.abs(y - markerY) > 16) {
            fCtx!.fillStyle = "rgba(148, 174, 212, 0.72)";
            const text = m === 0 ? "0m" : `-${m.toLocaleString("en-US")}m`;
            fCtx!.fillText(text, rulerX - tickLen - 6, Math.round(y));
          }
        }

        // Pink YOU / NOW marker smoothly tracking live depth
        fCtx!.save();
        fCtx!.strokeStyle = "#ff5d8f";
        fCtx!.fillStyle = "#ff5d8f";
        fCtx!.shadowColor = "rgba(255, 93, 143, 0.85)";
        fCtx!.shadowBlur = 8;
        fCtx!.lineWidth = 2;
        fCtx!.beginPath();
        fCtx!.moveTo(rulerX - 20, Math.round(markerY) + 0.5);
        fCtx!.lineTo(rulerX + 3, Math.round(markerY) + 0.5);
        fCtx!.stroke();

        fCtx!.beginPath();
        fCtx!.moveTo(rulerX + 3, markerY);
        fCtx!.lineTo(rulerX + 11, markerY - 5);
        fCtx!.lineTo(rulerX + 11, markerY + 5);
        fCtx!.closePath();
        fCtx!.fill();

        fCtx!.font = '15px "VT323", monospace';
        fCtx!.textAlign = "right";
        fCtx!.textBaseline = "middle";
        fCtx!.fillText(label.toUpperCase(), rulerX - 24, Math.round(markerY));
        fCtx!.restore();
      }

      // ================================================================
      // 3. PERSISTENT SPRING-GLIDING KRILL MASCOT (never teleports!)
      // ================================================================
      const mascotEl = mascotRef.current;
      if (mascotEl) {
        if (mode === "done") {
          mascotEl.style.opacity = "0";
        } else {
          mascotEl.style.opacity = "1";
          let tx = width * 0.74;
          let ty = surfaceY + 86;
          let trot = 0;
          let springK = 3.2;

          if (mode === "intro") {
            tx = Math.min(width - 64, width * 0.75);
            ty = Math.min(height - 230, surfaceY + 78);
            trot = 0;
          } else if (mode === "descending" || mode === "answering") {
            tx = Math.max(46, width * 0.12);
            ty = height - 164;
            trot = 0;
          } else if (mode === "sinking" && dive && chipDepth !== null) {
            tx = Math.min(width - 54, chipX + 168);
            ty = Math.max(150, Math.min(height - 100, chipY - 12));
            trot = 26;
            springK = 7.5;
          } else if (mode === "reveal") {
            tx = Math.max(54, width * 0.16);
            ty = height * 0.34;
            trot = -8;
            springK = 3.6;
          }

          const m = mascotPosRef.current;
          if (!m.initialized || lowPower) {
            m.x = tx;
            m.y = ty;
            m.rot = trot;
            m.initialized = true;
          } else {
            const f = 1 - Math.exp(-springK * dt);
            m.x += (tx - m.x) * f;
            m.y += (ty - m.y) * f;
            m.rot += (trot - m.rot) * f;
          }

          const bobY = lowPower ? 0 : Math.sin(elapsedSec * 1.9) * 6;
          const bobRot = lowPower ? 0 : Math.sin(elapsedSec * 1.2) * 4;
          mascotEl.style.transform = `translate3d(${(m.x - 30).toFixed(1)}px, ${(
            m.y -
            30 +
            bobY
          ).toFixed(1)}px, 0) rotate(${(m.rot + bobRot).toFixed(1)}deg)`;
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    }

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const vignetteOpacity = Math.min(0.72, 0.22 + Math.max(0, depthMeters) / 2400);

  return (
    <>
      {/* Full-DPR Background Sea Canvas (Ocean, Sky, Smooth Wave, Kelp, Fish, Snow) */}
      <canvas
        ref={seaCanvasRef}
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
          zIndex: 0,
        }}
        aria-hidden="true"
      />

      {/* Full-DPR Foreground Canvas (Spotlight, Tier Threshold Lines, Particles, Depth Ruler) */}
      <canvas
        ref={foreCanvasRef}
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
          zIndex: 7,
        }}
        aria-hidden="true"
      />

      {/* Soft Depth Vignette (exact krillion.io radial-gradient) */}
      {mascotMode !== "intro" && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "none",
            zIndex: 5,
            background:
              "radial-gradient(at 50% 45%, transparent 52%, rgba(2, 4, 10, 0.85) 100%)",
            opacity: vignetteOpacity,
            transition: "opacity 600ms ease",
          }}
          aria-hidden="true"
        />
      )}

      {/* Single Persistent Spring-Gliding Krill Mascot across all phases */}
      <div
        ref={mascotRef}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "60px",
          height: "60px",
          pointerEvents: "none",
          zIndex: 11,
          willChange: "transform",
          transition: "opacity 250ms ease",
        }}
        aria-hidden="true"
      >
        <KrillSprite size={60} />
      </div>

      {/* Urgency pink vignette when timer <= 5s */}
      {isUrgent && <div className="ds-urgency-vignette" aria-hidden="true" />}

      {/* Subtle CRT Scanlines */}
      <div className="ds-crt" aria-hidden="true" />
    </>
  );
}

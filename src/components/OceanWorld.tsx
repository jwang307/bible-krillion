import { useEffect, useRef } from "react";
import { SCORED_TIERS, TIER_META } from "../engine/scoring";
import type { RarityTier } from "../types/game";
import { KrillSprite } from "./PixelSprites";

export interface SinkingDiveSpec {
  readonly startDepthMeters: number;
  readonly targetDepthMeters: number;
  readonly startTimeMs: number;
  readonly durationMs: number;
  readonly finalTier: RarityTier;
}

interface OceanWorldProps {
  depthMeters: number;
  isIntro: boolean;
  isDone: boolean;
  lowPowerMode?: boolean;
  sinkingDive?: SinkingDiveSpec | null;
  landedTier?: RarityTier | null;
  activeLabel?: string;
  isUrgent?: boolean;
}

const PIXELS_PER_METER = 1.6;

interface ColorStop {
  depth: number;
  top: [number, number, number];
  bot: [number, number, number];
}

const DEPTH_PALETTE: readonly ColorStop[] = [
  { depth: 0, top: [22, 74, 114], bot: [11, 35, 64] },
  { depth: 250, top: [13, 46, 80], bot: [7, 25, 50] },
  { depth: 800, top: [9, 28, 54], bot: [5, 15, 34] },
  { depth: 1600, top: [14, 19, 38], bot: [7, 10, 23] },
  { depth: 2600, top: [20, 12, 28], bot: [9, 6, 16] },
  { depth: 4400, top: [10, 8, 18], bot: [4, 4, 10] },
  { depth: 7000, top: [4, 5, 10], bot: [1, 2, 5] },
];

const LANDMARKS: readonly { depth: number; label: string }[] = [
  { depth: 260, label: "twilight zone" },
  { depth: 530, label: "emperor penguins dive this deep" },
  { depth: 1000, label: "the midnight zone" },
  { depth: 1850, label: "giant squid territory" },
  { depth: 3000, label: "the abyssal zone" },
  { depth: 4800, label: "hydrothermal vents below" },
  { depth: 6000, label: "the hadal zone" },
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

function sampleOceanColors(depthMeters: number): {
  top: string;
  bot: string;
} {
  const d = Math.max(0, Math.min(7000, depthMeters));
  let lower = DEPTH_PALETTE[0]!;
  let upper = DEPTH_PALETTE[DEPTH_PALETTE.length - 1]!;
  for (let i = 0; i < DEPTH_PALETTE.length - 1; i += 1) {
    const a = DEPTH_PALETTE[i]!;
    const b = DEPTH_PALETTE[i + 1]!;
    if (d >= a.depth && d <= b.depth) {
      lower = a;
      upper = b;
      break;
    }
  }
  const span = Math.max(1, upper.depth - lower.depth);
  const t = Math.max(0, Math.min(1, (d - lower.depth) / span));
  const r1 = Math.round(lerp(lower.top[0], upper.top[0], t));
  const g1 = Math.round(lerp(lower.top[1], upper.top[1], t));
  const b1 = Math.round(lerp(lower.top[2], upper.top[2], t));
  const r2 = Math.round(lerp(lower.bot[0], upper.bot[0], t));
  const g2 = Math.round(lerp(lower.bot[1], upper.bot[1], t));
  const b2 = Math.round(lerp(lower.bot[2], upper.bot[2], t));
  return {
    top: `rgb(${r1}, ${g1}, ${b1})`,
    bot: `rgb(${r2}, ${g2}, ${b2})`,
  };
}

// Deterministic ambient particles, fish, and kelp silhouettes
const SPECKS = Array.from({ length: 84 }, (_, i) => ({
  xFrac: ((i * 73 + 19) % 100) / 100,
  worldY: (i * 197 + 41) % 2400,
  size: i % 5 === 0 ? 3 : 2,
  alpha: 0.14 + ((i * 29) % 30) / 100,
  speed: 0.008 + ((i * 17) % 10) * 0.002,
}));

const FISH = Array.from({ length: 10 }, (_, i) => ({
  xBase: ((i * 37 + 11) % 100) / 100,
  depthMeters: 55 + i * 165,
  dir: i % 2 === 0 ? 1 : -1,
  speed: 0.000018 + (i % 4) * 0.000008,
  size: 2.5 + (i % 3) * 1.1,
}));

const SPIRES = [
  { xFrac: 0.12, width: 95, height: 420, depthStart: 1200 },
  { xFrac: 0.25, width: 130, height: 520, depthStart: 1550 },
  { xFrac: 0.78, width: 120, height: 490, depthStart: 1350 },
  { xFrac: 0.9, width: 105, height: 440, depthStart: 1750 },
];

export function OceanWorld({
  depthMeters,
  isIntro,
  isDone,
  lowPowerMode = false,
  sinkingDive = null,
  landedTier = null,
  activeLabel = "YOU",
  isUrgent = false,
}: OceanWorldProps) {
  const oceanCanvasRef = useRef<HTMLCanvasElement>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement>(null);

  const propsRef = useRef({
    depthMeters,
    isIntro,
    isDone,
    lowPowerMode,
    sinkingDive,
    landedTier,
    activeLabel,
  });
  propsRef.current = {
    depthMeters,
    isIntro,
    isDone,
    lowPowerMode,
    sinkingDive,
    landedTier,
    activeLabel,
  };

  const cameraDepthRef = useRef(depthMeters);

  useEffect(() => {
    const oceanCanvas = oceanCanvasRef.current;
    const hudCanvas = hudCanvasRef.current;
    if (!oceanCanvas || !hudCanvas) return;

    const oCtx = oceanCanvas.getContext("2d");
    const hCtx = hudCanvas.getContext("2d");
    if (!oCtx || !hCtx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let sceneTime = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);

      // Pixelated ocean canvas (1/2 scale for crisp retro pixel art without blur)
      const scale = 2;
      oceanCanvas!.width = Math.max(1, Math.ceil(width / scale));
      oceanCanvas!.height = Math.max(1, Math.ceil(height / scale));
      oCtx!.imageSmoothingEnabled = false;

      // Full-resolution crisp overlay canvas for right-edge depth ruler & dashed tier lines
      hudCanvas!.width = Math.max(1, Math.round(width * dpr));
      hudCanvas!.height = Math.max(1, Math.round(height * dpr));
    }

    resize();
    window.addEventListener("resize", resize);

    function drawPixelCloud(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      s: number,
      alpha: number
    ) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(x + 8 * s), Math.round(y), Math.round(14 * s), Math.round(4 * s));
      ctx.fillRect(Math.round(x + 4 * s), Math.round(y + 3 * s), Math.round(24 * s), Math.round(4 * s));
      ctx.fillStyle = "#eef7fb";
      ctx.fillRect(Math.round(x), Math.round(y + 6 * s), Math.round(34 * s), Math.round(4 * s));
      ctx.restore();
    }

    function drawBoat(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      bob: number
    ) {
      const bx = Math.round(x);
      const by = Math.round(y + bob);
      // Pink flag
      ctx.fillStyle = "#ff5d8f";
      ctx.fillRect(bx - 12, by - 22, 10, 5);
      ctx.fillRect(bx - 15, by - 20, 3, 3);
      // Mast
      ctx.fillStyle = "#0b1526";
      ctx.fillRect(bx - 2, by - 24, 2, 18);
      // Cabin
      ctx.fillRect(bx - 9, by - 11, 13, 7);
      ctx.fillStyle = "rgba(77, 227, 255, 0.65)";
      ctx.fillRect(bx - 6, by - 9, 4, 3);
      ctx.fillRect(bx, by - 9, 2, 3);
      // Hull
      ctx.fillStyle = "#0b1526";
      ctx.fillRect(bx - 24, by - 4, 46, 4);
      ctx.fillRect(bx - 20, by, 38, 4);
      ctx.fillRect(bx + 20, by - 6, 5, 4);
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
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(dir, 1);
      ctx.fillStyle = `rgba(4, 12, 24, ${alpha})`;
      ctx.fillRect(-size * 3, -size, size * 4, size * 2);
      ctx.fillRect(size, -size * 0.5, size * 1.4, size);
      ctx.fillRect(-size * 4.6, -size * 1.3, size * 1.6, size * 2.6);
      ctx.restore();
    }

    function renderFrame(now: number) {
      const dt = Math.min(48, Math.max(4, now - lastTime));
      lastTime = now;

      const {
        depthMeters: targetDepth,
        isIntro: intro,
        isDone: done,
        lowPowerMode: lowPower,
        sinkingDive: dive,
        landedTier: landed,
        activeLabel: label,
      } = propsRef.current;

      if (!lowPower) {
        sceneTime += dt;
      }

      // Compute continuous cameraDepth at 60fps
      if (dive) {
        const elapsed = Math.max(0, now - dive.startTimeMs);
        const t = Math.min(1, elapsed / Math.max(1, dive.durationMs));
        const eased = 1 - Math.pow(1 - t, 3.0);
        cameraDepthRef.current =
          dive.startDepthMeters +
          (dive.targetDepthMeters - dive.startDepthMeters) * eased;
      } else if (intro) {
        cameraDepthRef.current = 0;
      } else if (lowPower) {
        cameraDepthRef.current = targetDepth;
      } else {
        const diff = targetDepth - cameraDepthRef.current;
        if (Math.abs(diff) < 0.08) {
          cameraDepthRef.current = targetDepth;
        } else {
          cameraDepthRef.current += diff * (1 - Math.exp(-dt * 0.0085));
        }
      }

      const camDepth = cameraDepthRef.current;

      // ---- 1. DRAW PIXEL OCEAN CANVAS (1/2 scale) ----
      const ow = oceanCanvas!.width;
      const oh = oceanCanvas!.height;
      const pxPerMeterHalf = PIXELS_PER_METER / 2;

      // Where 0m waterline sits in pixel-canvas coordinates
      // On intro: 54% down screen; in gameplay: starts at 24% down at 0m and scrolls smoothly up off-screen!
      const waterlineAnchorY = intro ? oh * 0.54 : oh * 0.25;
      const surfaceY = waterlineAnchorY - camDepth * pxPerMeterHalf;

      // Continuous smooth ocean vertical gradient
      const oceanColors = sampleOceanColors(camDepth);
      const oceanGrad = oCtx!.createLinearGradient(0, 0, 0, oh);
      oceanGrad.addColorStop(0, oceanColors.top);
      oceanGrad.addColorStop(1, oceanColors.bot);
      oCtx!.fillStyle = oceanGrad;
      oCtx!.fillRect(0, 0, ow, oh);

      // Subtle dark deep-sea rock spires / abyssal silhouettes scrolling in parallax
      if (camDepth > 950 && !intro) {
        const spireAlpha = Math.min(0.28, (camDepth - 950) / 1400);
        oCtx!.fillStyle = `rgba(3, 5, 12, ${spireAlpha})`;
        for (const sp of SPIRES) {
          const sx = Math.round(sp.xFrac * ow);
          const sy = Math.round(
            oh * 0.5 + (sp.depthStart - camDepth) * pxPerMeterHalf * 0.45
          );
          if (sy < oh + 220 && sy + sp.height > -220) {
            oCtx!.beginPath();
            oCtx!.moveTo(sx - sp.width * 0.5, sy + sp.height);
            oCtx!.lineTo(sx - sp.width * 0.16, sy);
            oCtx!.lineTo(sx + sp.width * 0.16, sy);
            oCtx!.lineTo(sx + sp.width * 0.5, sy + sp.height);
            oCtx!.closePath();
            oCtx!.fill();
          }
        }
      }

      // Seamless fading underwater sunlight god-rays (fade smoothly to 0 alpha — zero hard seam!)
      const rayStrength = Math.max(0, 1 - camDepth / 480);
      if (rayStrength > 0.01 && !intro) {
        const rayStartY = Math.max(-40, surfaceY);
        const rayLength = Math.min(oh * 0.85, 320);
        const rayCenters = [0.22, 0.46, 0.7];
        for (let i = 0; i < rayCenters.length; i += 1) {
          const rx = ow * rayCenters[i]!;
          const spread = 56 + i * 10;
          const grad = oCtx!.createLinearGradient(
            rx,
            rayStartY,
            rx - 40,
            rayStartY + rayLength
          );
          grad.addColorStop(0, `rgba(110, 224, 255, ${0.095 * rayStrength})`);
          grad.addColorStop(0.55, `rgba(77, 227, 255, ${0.035 * rayStrength})`);
          grad.addColorStop(1, "rgba(77, 227, 255, 0)");

          oCtx!.fillStyle = grad;
          oCtx!.beginPath();
          oCtx!.moveTo(rx - spread * 0.35, rayStartY);
          oCtx!.lineTo(rx + spread * 0.35, rayStartY);
          oCtx!.lineTo(rx + spread * 0.8 - 44, rayStartY + rayLength);
          oCtx!.lineTo(rx - spread * 0.8 - 44, rayStartY + rayLength);
          oCtx!.closePath();
          oCtx!.fill();
        }
      }

      // Sky, pixel sun, pixel clouds, gentle waves, and bobbing boat when waterline is visible
      if (surfaceY > -30) {
        const skyHeight = Math.max(0, Math.ceil(surfaceY + 2));
        if (skyHeight > 0) {
          const skyGrad = oCtx!.createLinearGradient(0, 0, 0, Math.max(120, skyHeight));
          skyGrad.addColorStop(0, "#8bc5df");
          skyGrad.addColorStop(0.45, "#b4dbe9");
          skyGrad.addColorStop(0.84, "#dff0f5");
          skyGrad.addColorStop(1, "#edf7f9");
          oCtx!.fillStyle = skyGrad;
          oCtx!.fillRect(0, 0, ow, skyHeight);

          // Pixel sun
          const sunX = Math.round(ow * 0.82);
          const sunY = Math.round(surfaceY - oh * 0.38);
          if (sunY > -80 && sunY < skyHeight + 30) {
            const sunGlow = oCtx!.createRadialGradient(sunX, sunY, 8, sunX, sunY, 58);
            sunGlow.addColorStop(0, "rgba(255, 236, 158, 0.85)");
            sunGlow.addColorStop(1, "rgba(255, 236, 158, 0)");
            oCtx!.fillStyle = sunGlow;
            oCtx!.fillRect(sunX - 60, sunY - 60, 120, 120);

            oCtx!.fillStyle = "#ffe58f";
            oCtx!.fillRect(sunX - 18, sunY - 24, 36, 48);
            oCtx!.fillRect(sunX - 24, sunY - 18, 48, 36);
            oCtx!.fillStyle = "#fff1b8";
            oCtx!.fillRect(sunX - 15, sunY - 15, 30, 30);
          }

          // Pixel clouds
          drawPixelCloud(oCtx!, ow * 0.08, surfaceY - oh * 0.35, 3.0, 0.92);
          drawPixelCloud(oCtx!, ow * 0.37, surfaceY - oh * 0.21, 2.3, 0.84);
          drawPixelCloud(oCtx!, ow * 0.78, surfaceY - oh * 0.16, 2.0, 0.78);
        }

        // Boat rocking on waterline
        const boatBob = lowPower ? 0 : Math.sin(sceneTime * 0.0022) * 1.6;
        drawBoat(oCtx!, ow * 0.28, surfaceY, boatBob);

        // Gentle scalloped pixel wave crest along waterline
        oCtx!.fillStyle = oceanColors.top;
        const waveShift = lowPower ? 0 : (sceneTime * 0.012) % 44;
        for (let wx = -44; wx < ow + 44; wx += 44) {
          oCtx!.fillRect(Math.round(wx + waveShift), Math.round(surfaceY - 2), 24, 4);
          oCtx!.fillRect(Math.round(wx + waveShift + 5), Math.round(surfaceY - 4), 14, 2);
        }
      }

      // Drifting underwater fish silhouettes (real world depth coordinates!)
      if (!intro) {
        for (const f of FISH) {
          const fy = surfaceY + f.depthMeters * pxPerMeterHalf;
          if (fy < Math.max(surfaceY + 14, -20) || fy > oh + 20) continue;
          const xNorm = ((f.xBase + sceneTime * f.speed * f.dir) % 1 + 1) % 1;
          const fx = xNorm * (ow + 40) - 20;
          const fishAlpha = Math.max(0.12, 0.45 - camDepth / 2500);
          drawFish(oCtx!, fx, fy, f.size, f.dir, fishAlpha);
        }
      }

      // Marine snow / bioluminescent specks scrolling seamlessly with cameraDepth
      if (!intro) {
        const scrollPx = camDepth * pxPerMeterHalf;
        const speckColor = camDepth >= 1400 ? "130, 224, 255" : "212, 236, 255";
        for (const sp of SPECKS) {
          const sy =
            (((sp.worldY - scrollPx - sceneTime * sp.speed) % (oh + 80)) +
              (oh + 80)) %
              (oh + 80) -
            40;
          if (sy < surfaceY + 6) continue;
          const sx = Math.round(sp.xFrac * ow);
          oCtx!.fillStyle = `rgba(${speckColor}, ${sp.alpha})`;
          oCtx!.fillRect(sx, Math.round(sy), sp.size * 0.65, sp.size * 0.65);
        }
      }

      // ---- 2. DRAW CRISP OVERLAY CANVAS (Ruler, Landmarks, Full-Width Tier Threshold Lines) ----
      hCtx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      hCtx!.clearRect(0, 0, width, height);

      if (!intro) {
        const centerY = height * 0.5;
        const showRuler = !done && width >= 640;
        const rulerRightX = width - 10;

        // Ambient world-coordinate depth landmarks (e.g. "emperor penguins dive this deep —")
        if (!done && width >= 540) {
          hCtx!.font = '16px "VT323", monospace';
          hCtx!.textAlign = "right";
          hCtx!.textBaseline = "middle";
          for (const lm of LANDMARKS) {
            const ly = centerY + (lm.depth - camDepth) * PIXELS_PER_METER;
            if (ly < 110 || ly > height - 90) continue;
            // Avoid overlapping centered reveal text
            if (landed && Math.abs(ly - centerY) < 55) continue;
            hCtx!.fillStyle = "rgba(125, 147, 184, 0.34)";
            hCtx!.fillText(`${lm.label}  ——`, rulerRightX - 74, Math.round(ly));
          }
        }

        // Full-width dashed tier threshold lines during sinking (or landed line on Reveal!)
        if (dive) {
          for (const th of TIER_THRESHOLDS) {
            const thWorldDepth = dive.startDepthMeters + th.depthOffset;
            const ty = centerY + (thWorldDepth - camDepth) * PIXELS_PER_METER;
            if (ty < 72 || ty > height - 30) continue;

            const crossed = camDepth >= thWorldDepth - 1;
            const lineRight = showRuler ? rulerRightX - 66 : width - 18;

            hCtx!.save();
            hCtx!.beginPath();
            hCtx!.setLineDash([4, 4]);
            hCtx!.lineWidth = crossed ? 2 : 1.5;
            hCtx!.strokeStyle = crossed
              ? th.color
              : "rgba(125, 147, 184, 0.32)";
            hCtx!.moveTo(0, Math.round(ty) + 0.5);
            hCtx!.lineTo(lineRight, Math.round(ty) + 0.5);
            hCtx!.stroke();
            hCtx!.setLineDash([]);

            // Right-aligned tier label on the threshold line (just like real krillion.io!)
            hCtx!.font = '18px "VT323", monospace';
            hCtx!.textAlign = "right";
            hCtx!.textBaseline = "bottom";
            if (crossed) {
              hCtx!.shadowColor = th.color;
              hCtx!.shadowBlur = 10;
              hCtx!.fillStyle = th.color;
            } else {
              hCtx!.fillStyle = "rgba(125, 147, 184, 0.55)";
            }
            hCtx!.fillText(`${th.label} · ${th.points}`, lineRight - 4, Math.round(ty) - 4);
            hCtx!.restore();
          }
        } else if (landed && landed !== "miss") {
          // Subtle landed tier line pinned right at centerY (no duplicate label overlapping the giant tier title)
          const meta = TIER_META[landed];
          const lineRight = showRuler ? rulerRightX - 66 : width - 18;
          hCtx!.save();
          hCtx!.beginPath();
          hCtx!.setLineDash([4, 5]);
          hCtx!.lineWidth = 1.5;
          hCtx!.strokeStyle = `${meta.color}55`;
          hCtx!.moveTo(0, Math.round(centerY) + 0.5);
          hCtx!.lineTo(lineRight, Math.round(centerY) + 0.5);
          hCtx!.stroke();
          hCtx!.setLineDash([]);
          hCtx!.restore();
        }

        // Buttery-smooth pixel-accurate right-edge depth ruler!
        if (showRuler) {
          const topY = 140;
          const botY = height - 20;

          // Vertical spine
          hCtx!.strokeStyle = "rgba(125, 147, 184, 0.28)";
          hCtx!.lineWidth = 1;
          hCtx!.beginPath();
          hCtx!.moveTo(rulerRightX + 0.5, topY);
          hCtx!.lineTo(rulerRightX + 0.5, botY);
          hCtx!.stroke();

          // Determine visible meter range for every 10m tick
          const minVisibleM = Math.max(
            0,
            Math.floor((camDepth - (centerY - topY) / PIXELS_PER_METER) / 10) * 10
          );
          const maxVisibleM =
            Math.ceil((camDepth + (botY - centerY) / PIXELS_PER_METER) / 10) * 10;

          hCtx!.font = '14px "VT323", monospace';
          hCtx!.textAlign = "right";
          hCtx!.textBaseline = "middle";

          for (let m = minVisibleM; m <= maxVisibleM; m += 10) {
            const y = centerY + (m - camDepth) * PIXELS_PER_METER;
            if (y < topY || y > botY) continue;

            const isMajor = m % 100 === 0;
            const isHalf = !isMajor && m % 50 === 0;
            const tickLen = isMajor ? 14 : isHalf ? 9 : 5;

            hCtx!.strokeStyle = isMajor
              ? "rgba(162, 188, 224, 0.55)"
              : isHalf
                ? "rgba(125, 147, 184, 0.38)"
                : "rgba(125, 147, 184, 0.2)";
            hCtx!.beginPath();
            hCtx!.moveTo(rulerRightX - tickLen, Math.round(y) + 0.5);
            hCtx!.lineTo(rulerRightX, Math.round(y) + 0.5);
            hCtx!.stroke();

            // Major depth label (skip if right on top of the pinned YOU marker)
            if (isMajor && Math.abs(y - centerY) > 15) {
              hCtx!.fillStyle = "rgba(140, 166, 204, 0.65)";
              const text = m === 0 ? "0m" : `-${m.toLocaleString("en-US")}m`;
              hCtx!.fillText(text, rulerRightX - 19, Math.round(y));
            }
          }

          // Pinned pink YOU / NOW pointer right at vertical center!
          hCtx!.save();
          hCtx!.strokeStyle = "#ff5d8f";
          hCtx!.fillStyle = "#ff5d8f";
          hCtx!.shadowColor = "rgba(255, 93, 143, 0.85)";
          hCtx!.shadowBlur = 8;
          hCtx!.lineWidth = 2;
          hCtx!.beginPath();
          hCtx!.moveTo(rulerRightX - 18, Math.round(centerY) + 0.5);
          hCtx!.lineTo(rulerRightX, Math.round(centerY) + 0.5);
          hCtx!.stroke();

          // Small left-pointing triangle on the right edge
          hCtx!.beginPath();
          hCtx!.moveTo(rulerRightX + 1, centerY);
          hCtx!.lineTo(rulerRightX + 7, centerY - 4);
          hCtx!.lineTo(rulerRightX + 7, centerY + 4);
          hCtx!.closePath();
          hCtx!.fill();

          hCtx!.font = '15px "VT323", monospace';
          hCtx!.textAlign = "right";
          hCtx!.textBaseline = "middle";
          hCtx!.fillText(label.toUpperCase(), rulerRightX - 22, Math.round(centerY));
          hCtx!.restore();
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

  return (
    <>
      {/* Continuous 60fps Pixel Ocean Canvas */}
      <canvas
        ref={oceanCanvasRef}
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100vh",
          imageRendering: "pixelated",
          pointerEvents: "none",
          zIndex: 0,
        }}
        aria-hidden="true"
      />

      {/* Crisp Retina Depth Ruler, Landmarks & Full-Screen Tier Threshold Lines */}
      <canvas
        ref={hudCanvasRef}
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
          zIndex: 6,
        }}
        aria-hidden="true"
      />

      {/* Floating Companion Krill during gameplay (hidden during centered sinking plunge) */}
      {!isIntro && !isDone && !sinkingDive && (
        <div
          className="anim-krill"
          style={{
            position: "fixed",
            left: "clamp(14px, 7vw, 110px)",
            top: "clamp(170px, 36vh, 310px)",
            zIndex: 8,
            pointerEvents: "none",
          }}
          aria-hidden="true"
        >
          <KrillSprite size={52} />
        </div>
      )}

      {/* Urgency pink vignette when timer <= 5s */}
      {isUrgent && <div className="ds-urgency-vignette" aria-hidden="true" />}

      {/* CRT Scanlines */}
      <div className="ds-crt" aria-hidden="true" />
    </>
  );
}

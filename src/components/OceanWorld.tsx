import { BoatSprite, FishSilhouette, KrillSprite } from "./PixelSprites";

interface OceanWorldProps {
  depthMeters: number;
  isIntro: boolean;
  isDone: boolean;
  hideAmbientKrill?: boolean;
  activeLabel?: string;
  isUrgent?: boolean;
}

function getOceanZone(depthMeters: number): {
  label: string;
  topColor: string;
  bottomColor: string;
  rayOpacity: number;
} {
  if (depthMeters < 200) {
    return {
      label: "SUNLIGHT ZONE",
      topColor: "#143d63",
      bottomColor: "#08182e",
      rayOpacity: 0.9,
    };
  }
  if (depthMeters < 1000) {
    return {
      label: "TWILIGHT ZONE",
      topColor: "#0c2745",
      bottomColor: "#061122",
      rayOpacity: 0.45,
    };
  }
  if (depthMeters < 2500) {
    return {
      label: "THE MIDNIGHT ZONE",
      topColor: "#07162b",
      bottomColor: "#040a16",
      rayOpacity: 0.14,
    };
  }
  if (depthMeters < 4500) {
    return {
      label: "THE ABYSSAL ZONE",
      topColor: "#050d1c",
      bottomColor: "#030710",
      rayOpacity: 0.04,
    };
  }
  return {
    label: "THE HADAL ZONE",
    topColor: "#030710",
    bottomColor: "#010308",
    rayOpacity: 0,
  };
}

const SPECKS = [
  { left: "12%", top: "24%", size: 2, opacity: 0.35 },
  { left: "26%", top: "58%", size: 3, opacity: 0.28 },
  { left: "41%", top: "33%", size: 2, opacity: 0.3 },
  { left: "58%", top: "71%", size: 2, opacity: 0.4 },
  { left: "73%", top: "42%", size: 3, opacity: 0.25 },
  { left: "84%", top: "64%", size: 2, opacity: 0.32 },
  { left: "19%", top: "82%", size: 2, opacity: 0.3 },
  { left: "66%", top: "19%", size: 2, opacity: 0.22 },
  { left: "34%", top: "76%", size: 2, opacity: 0.28 },
  { left: "78%", top: "28%", size: 2, opacity: 0.36 },
  { left: "9%", top: "48%", size: 2, opacity: 0.26 },
  { left: "52%", top: "51%", size: 2, opacity: 0.2 },
];

export function OceanWorld({
  depthMeters,
  isIntro,
  isDone,
  hideAmbientKrill = false,
  activeLabel = "YOU",
  isUrgent = false,
}: OceanWorldProps) {
  const zone = getOceanZone(depthMeters);
  const showSky = isIntro || (!isDone && depthMeters < 150);
  const skyTranslate = isIntro ? "0%" : depthMeters === 0 ? "-52%" : "-110%";
  const waterlineTop = isIntro ? "53vh" : depthMeters === 0 ? "24vh" : "-12vh";

  // Dynamic right-edge ruler window centered around current depth
  const windowBase = Math.max(0, Math.floor(depthMeters / 100) * 100 - 100);
  const tickValues = [
    windowBase,
    windowBase + 100,
    windowBase + 200,
    windowBase + 300,
    windowBase + 400,
  ];
  const minTick = tickValues[0]!;
  const maxTick = tickValues[tickValues.length - 1]!;
  const markerPct = Math.min(
    96,
    Math.max(4, ((depthMeters - minTick) / Math.max(1, maxTick - minTick)) * 100)
  );

  return (
    <>
      {/* Deep Ocean Gradient */}
      <div
        className="ds-ocean-canvas"
        style={{
          background: `linear-gradient(180deg, ${zone.topColor} 0%, ${zone.bottomColor} 100%)`,
        }}
        aria-hidden="true"
      />

      {/* Sunlit Surface Sky Band (visible at 0m & landing) */}
      <div
        className="ds-sky-band"
        style={{
          transform: `translateY(${skyTranslate})`,
          opacity: showSky ? 1 : 0,
        }}
        aria-hidden="true"
      >
        {/* Pixel Sun */}
        <svg
          width="136"
          height="136"
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          style={{
            position: "absolute",
            top: "12%",
            right: "10%",
            filter: "drop-shadow(0 0 32px rgba(255, 232, 148, 0.9))",
          }}
        >
          <rect x="5" y="2" width="6" height="12" fill="#ffe799" />
          <rect x="3" y="4" width="10" height="8" fill="#ffe799" />
          <rect x="2" y="5" width="12" height="6" fill="#ffdf7d" />
          <rect x="4" y="4" width="8" height="8" fill="#fff0b8" />
        </svg>

        {/* Pixel Clouds */}
        <svg
          width="210"
          height="78"
          viewBox="0 0 28 10"
          shapeRendering="crispEdges"
          style={{ position: "absolute", top: "18%", left: "9%", opacity: 0.92 }}
        >
          <rect x="8" y="2" width="10" height="3" fill="#ffffff" />
          <rect x="5" y="4" width="16" height="3" fill="#ffffff" />
          <rect x="2" y="6" width="24" height="3" fill="#f3f9fc" />
          <rect x="0" y="7" width="28" height="2" fill="#e5f2f8" />
        </svg>
        <svg
          width="170"
          height="62"
          viewBox="0 0 24 9"
          shapeRendering="crispEdges"
          style={{ position: "absolute", top: "38%", left: "36%", opacity: 0.85 }}
        >
          <rect x="7" y="2" width="9" height="3" fill="#ffffff" />
          <rect x="4" y="4" width="15" height="3" fill="#f7fbfd" />
          <rect x="1" y="6" width="21" height="2" fill="#e5f2f8" />
        </svg>
        <svg
          width="150"
          height="54"
          viewBox="0 0 22 8"
          shapeRendering="crispEdges"
          style={{ position: "absolute", top: "46%", right: "2%", opacity: 0.8 }}
        >
          <rect x="6" y="2" width="8" height="2" fill="#ffffff" />
          <rect x="3" y="4" width="15" height="2" fill="#f7fbfd" />
          <rect x="0" y="6" width="21" height="2" fill="#e3f1f7" />
        </svg>
      </div>

      {/* Waterline & Rocking Boat */}
      <div
        className="ds-waterline"
        style={{
          top: waterlineTop,
          opacity: showSky ? 1 : 0,
        }}
        aria-hidden="true"
      >
        <div
          className="anim-boat"
          style={{
            position: "absolute",
            left: "24%",
            bottom: "10px",
          }}
        >
          <BoatSprite size={114} />
        </div>
      </div>

      {/* Underwater Sunlight Rays */}
      <div
        className="ds-light-rays"
        style={{ opacity: isIntro ? 0.15 : zone.rayOpacity }}
        aria-hidden="true"
      />

      {/* Ambient Marine Snow / Bioluminescent Specks */}
      {!isIntro && (
        <div
          style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 1 }}
          aria-hidden="true"
        >
          {SPECKS.map((s, idx) => (
            <span
              key={idx}
              style={{
                position: "absolute",
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                background: depthMeters >= 1500 ? "#4de3ff" : "#cfe8ff",
                opacity: s.opacity,
              }}
            />
          ))}

          {/* Subtle Fish Silhouettes */}
          {depthMeters < 1800 && (
            <>
              <div style={{ position: "absolute", left: "14%", top: "44%", opacity: 0.5 }}>
                <FishSilhouette size={34} facing="right" />
              </div>
              <div style={{ position: "absolute", right: "14%", top: "52%", opacity: 0.45 }}>
                <FishSilhouette size={28} facing="left" />
              </div>
              <div style={{ position: "absolute", left: "36%", top: "68%", opacity: 0.35 }}>
                <FishSilhouette size={38} facing="right" />
              </div>
            </>
          )}

          {/* Zone Landmark Watermark */}
          {!isDone && !hideAmbientKrill && (
            <div
              className="ds-zone-watermark"
              style={{
                position: "absolute",
                left: "24px",
                bottom: "110px",
                fontSize: "14px",
                letterSpacing: "0.28em",
                color: "rgba(125, 147, 184, 0.35)",
                textTransform: "uppercase",
              }}
            >
              {zone.label}
            </div>
          )}

          {/* Floating Companion Krill during gameplay */}
          {!isDone && !hideAmbientKrill && (
            <div
              className="anim-krill"
              style={{
                position: "fixed",
                left: "clamp(14px, 7vw, 110px)",
                top: "clamp(160px, 34vh, 300px)",
                zIndex: 5,
                pointerEvents: "none",
              }}
            >
              <KrillSprite size={52} />
            </div>
          )}
        </div>
      )}

      {/* Right-edge Depth Ruler */}
      {!isIntro && !isDone && (
        <aside className="ds-ruler tabular-nums" aria-hidden="true">
          {tickValues.map((val) => (
            <div key={val} className="ds-ruler-tick">
              <span>{val === 0 ? "0m" : `-${val.toLocaleString("en-US")}m`}</span>
            </div>
          ))}

          <div
            className="ds-ruler-you"
            style={{ top: `${markerPct}%`, right: "4px" }}
          >
            <span>{activeLabel.toUpperCase()}</span>
            <span>◀</span>
          </div>
        </aside>
      )}

      {/* Urgency pink vignette when timer <= 5s */}
      {isUrgent && <div className="ds-urgency-vignette" aria-hidden="true" />}

      {/* CRT Scanlines */}
      <div className="ds-crt" aria-hidden="true" />
    </>
  );
}

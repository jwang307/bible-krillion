import type { RarityTier } from "../types/game";

interface SpriteProps {
  size?: number;
  className?: string;
}

/** Iconic glowing pink/red curled pixel Krill mascot */
export function KrillSprite({ size = 56, className = "" }: SpriteProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      style={{ filter: "drop-shadow(0 0 8px rgba(255, 93, 143, 0.65))" }}
      aria-hidden="true"
    >
      {/* Antennae */}
      <rect x="4" y="2" width="1" height="2" fill="#ff9eb9" />
      <rect x="5" y="1" width="3" height="1" fill="#ff9eb9" />
      <rect x="3" y="4" width="2" height="1" fill="#ff5d8f" />
      {/* Head & eye */}
      <rect x="5" y="4" width="4" height="2" fill="#ff4d7e" />
      <rect x="6" y="5" width="1" height="1" fill="#050a14" />
      {/* Curled body segments */}
      <rect x="7" y="6" width="4" height="2" fill="#ff5d8f" />
      <rect x="9" y="8" width="3" height="2" fill="#ff3b6f" />
      <rect x="8" y="10" width="4" height="2" fill="#ff5d8f" />
      <rect x="5" y="11" width="4" height="2" fill="#e62e62" />
      {/* Highlights */}
      <rect x="8" y="6" width="2" height="1" fill="#ffadc5" />
      <rect x="10" y="9" width="1" height="1" fill="#ffadc5" />
      {/* Legs */}
      <rect x="6" y="8" width="2" height="1" fill="#ff9eb9" />
      <rect x="7" y="9" width="1" height="1" fill="#ff9eb9" />
      {/* Tail fan */}
      <rect x="3" y="10" width="2" height="2" fill="#ff5d8f" />
      <rect x="2" y="11" width="2" height="2" fill="#ff9eb9" />
    </svg>
  );
}

/** Silhouette fishing boat with pink flag on the waterline */
export function BoatSprite({ size = 110, className = "" }: SpriteProps) {
  const height = Math.round((size * 9) / 16);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 32 18"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Pink flag */}
      <rect x="10" y="2" width="6" height="3" fill="#ff5d8f" />
      <rect x="8" y="3" width="2" height="2" fill="#ff5d8f" />
      {/* Mast */}
      <rect x="16" y="1" width="1" height="11" fill="#0b1526" />
      {/* Cabin */}
      <rect x="12" y="9" width="7" height="4" fill="#0b1526" />
      <rect x="14" y="10" width="2" height="2" fill="#4de3ff" opacity="0.65" />
      <rect x="17" y="10" width="1" height="2" fill="#4de3ff" opacity="0.45" />
      {/* Hull */}
      <rect x="3" y="13" width="25" height="2" fill="#0b1526" />
      <rect x="5" y="15" width="21" height="2" fill="#0b1526" />
      <rect x="26" y="12" width="3" height="2" fill="#0b1526" />
    </svg>
  );
}

/** Ambient pixel fish silhouette */
export function FishSilhouette({
  size = 34,
  facing = "right",
  opacity = 0.45,
}: {
  size?: number;
  facing?: "left" | "right";
  opacity?: number;
}) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.55)}
      viewBox="0 0 14 8"
      shapeRendering="crispEdges"
      style={{
        opacity,
        transform: facing === "left" ? "scaleX(-1)" : undefined,
      }}
      aria-hidden="true"
    >
      <rect x="1" y="2" width="2" height="4" fill="#061221" />
      <rect x="3" y="3" width="2" height="2" fill="#061221" />
      <rect x="5" y="2" width="6" height="4" fill="#061221" />
      <rect x="6" y="1" width="3" height="1" fill="#061221" />
      <rect x="11" y="3" width="2" height="2" fill="#061221" />
    </svg>
  );
}

/** Tier creature sprite matching Krillion rarity levels */
export function TierSprite({
  tier,
  size = 56,
}: {
  tier: RarityTier;
  size?: number;
}) {
  switch (tier) {
    case "miss":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="5" y="2" width="6" height="1" fill="#4c6288" />
          <rect x="13" y="5" width="1" height="6" fill="#4c6288" />
          <rect x="5" y="13" width="6" height="1" fill="#4c6288" />
          <rect x="2" y="5" width="1" height="6" fill="#4c6288" />
          <rect x="6" y="6" width="1" height="1" fill="#4c6288" />
          <rect x="9" y="6" width="1" height="1" fill="#4c6288" />
          <rect x="7" y="7" width="2" height="2" fill="#4c6288" />
          <rect x="6" y="9" width="1" height="1" fill="#4c6288" />
          <rect x="9" y="9" width="1" height="1" fill="#4c6288" />
        </svg>
      );

    case "plankton":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          style={{ filter: "drop-shadow(0 0 8px rgba(156, 180, 216, 0.65))" }}
          aria-hidden="true"
        >
          <rect x="6" y="5" width="4" height="6" fill="#9cb4d8" />
          <rect x="5" y="6" width="6" height="4" fill="#c7dbf5" />
          <rect x="7" y="7" width="2" height="2" fill="#e8f1ff" />
          <rect x="4" y="4" width="1" height="1" fill="#9cb4d8" />
          <rect x="11" y="4" width="1" height="1" fill="#9cb4d8" />
          <rect x="3" y="9" width="1" height="1" fill="#7d93b8" />
          <rect x="12" y="10" width="1" height="1" fill="#7d93b8" />
          <rect x="7" y="12" width="2" height="2" fill="#7d93b8" />
        </svg>
      );

    case "too_clever":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          style={{ filter: "drop-shadow(0 0 10px rgba(255, 159, 67, 0.65))" }}
          aria-hidden="true"
        >
          {/* Glowing orange jellyfish / puffer */}
          <rect x="5" y="3" width="6" height="2" fill="#ff9f43" />
          <rect x="4" y="5" width="8" height="4" fill="#ffbe76" />
          <rect x="5" y="5" width="6" height="2" fill="#ff9f43" />
          <rect x="6" y="6" width="1" height="1" fill="#050a14" />
          <rect x="9" y="6" width="1" height="1" fill="#050a14" />
          <rect x="5" y="9" width="1" height="4" fill="#ff9f43" />
          <rect x="8" y="9" width="1" height="5" fill="#ffbe76" />
          <rect x="10" y="9" width="1" height="4" fill="#ff9f43" />
        </svg>
      );

    case "schooler":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          style={{ filter: "drop-shadow(0 0 10px rgba(77, 227, 255, 0.7))" }}
          aria-hidden="true"
        >
          {/* Cyan pixel fish */}
          <rect x="2" y="6" width="2" height="4" fill="#25b4d6" />
          <rect x="4" y="7" width="1" height="2" fill="#4de3ff" />
          <rect x="5" y="5" width="7" height="6" fill="#4de3ff" />
          <rect x="7" y="4" width="3" height="1" fill="#9bf2ff" />
          <rect x="12" y="6" width="2" height="4" fill="#4de3ff" />
          <rect x="11" y="7" width="1" height="1" fill="#050a14" />
          <rect x="7" y="6" width="3" height="1" fill="#c7f8ff" />
        </svg>
      );

    case "rare":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          style={{ filter: "drop-shadow(0 0 12px rgba(255, 93, 143, 0.75))" }}
          aria-hidden="true"
        >
          {/* Iconic Krillion coral-red squid */}
          <rect x="5" y="2" width="1" height="5" fill="#ff5d8f" />
          <rect x="7" y="1" width="1" height="6" fill="#ff85aa" />
          <rect x="9" y="1" width="1" height="6" fill="#ff5d8f" />
          <rect x="11" y="2" width="1" height="5" fill="#ff3b6f" />
          <rect x="6" y="7" width="5" height="4" fill="#ff5d8f" />
          <rect x="7" y="8" width="1" height="1" fill="#050a14" />
          <rect x="9" y="8" width="1" height="1" fill="#050a14" />
          <rect x="7" y="11" width="3" height="3" fill="#ff3b6f" />
          <rect x="8" y="14" width="1" height="1" fill="#ff85aa" />
        </svg>
      );

    case "deep_cut":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          style={{ filter: "drop-shadow(0 0 12px rgba(167, 139, 250, 0.8))" }}
          aria-hidden="true"
        >
          {/* Glowing purple anglerfish */}
          <rect x="10" y="2" width="3" height="1" fill="#a78bfa" />
          <rect x="12" y="3" width="2" height="2" fill="#ffd166" />
          <rect x="9" y="3" width="1" height="3" fill="#7c5cdb" />
          <rect x="4" y="6" width="8" height="6" fill="#8b5cf6" />
          <rect x="5" y="5" width="5" height="1" fill="#a78bfa" />
          <rect x="2" y="7" width="2" height="4" fill="#6d28d9" />
          <rect x="9" y="7" width="1" height="1" fill="#e8f1ff" />
          <rect x="9" y="10" width="3" height="1" fill="#050a14" />
          <rect x="10" y="9" width="1" height="1" fill="#e8f1ff" />
          <rect x="11" y="11" width="1" height="1" fill="#e8f1ff" />
        </svg>
      );

    case "krillion":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          style={{ filter: "drop-shadow(0 0 14px rgba(255, 209, 102, 0.9))" }}
          aria-hidden="true"
        >
          {/* Radiant golden One-in-a-Krillion leviathan krill + sparkles */}
          <rect x="2" y="2" width="1" height="1" fill="#fff3c4" />
          <rect x="13" y="3" width="1" height="1" fill="#fff3c4" />
          <rect x="13" y="12" width="1" height="1" fill="#ffd166" />
          <rect x="5" y="2" width="3" height="1" fill="#ffe599" />
          <rect x="4" y="3" width="1" height="2" fill="#ffd166" />
          <rect x="5" y="4" width="5" height="2" fill="#ffd166" />
          <rect x="6" y="5" width="1" height="1" fill="#050a14" />
          <rect x="7" y="6" width="5" height="2" fill="#ffbe3b" />
          <rect x="9" y="8" width="3" height="2" fill="#ffd166" />
          <rect x="7" y="10" width="5" height="2" fill="#ffbe3b" />
          <rect x="4" y="11" width="4" height="2" fill="#e09a14" />
          <rect x="2" y="10" width="2" height="2" fill="#ffd166" />
          <rect x="8" y="6" width="2" height="1" fill="#fff3c4" />
        </svg>
      );

    default: {
      const _exhaustive: never = tier;
      return _exhaustive;
    }
  }
}

export function IconMenu() {
  return (
    <svg width="20" height="20" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="3" width="12" height="2" fill="currentColor" />
      <rect x="2" y="7" width="12" height="2" fill="currentColor" />
      <rect x="2" y="11" width="12" height="2" fill="currentColor" />
    </svg>
  );
}

export function IconSound({ enabled }: { enabled: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="6" width="3" height="4" fill="currentColor" />
      <rect x="5" y="5" width="2" height="6" fill="currentColor" />
      <rect x="7" y="3" width="2" height="10" fill="currentColor" />
      {enabled ? (
        <>
          <rect x="11" y="5" width="1" height="6" fill="currentColor" />
          <rect x="13" y="3" width="1" height="10" fill="currentColor" />
        </>
      ) : (
        <>
          <rect x="11" y="6" width="1" height="1" fill="#ff5d8f" />
          <rect x="12" y="7" width="1" height="2" fill="#ff5d8f" />
          <rect x="13" y="6" width="1" height="1" fill="#ff5d8f" />
          <rect x="11" y="9" width="1" height="1" fill="#ff5d8f" />
          <rect x="13" y="9" width="1" height="1" fill="#ff5d8f" />
        </>
      )}
    </svg>
  );
}

export function IconSettings() {
  return (
    <svg width="20" height="20" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="7" y="2" width="2" height="2" fill="currentColor" />
      <rect x="7" y="12" width="2" height="2" fill="currentColor" />
      <rect x="2" y="7" width="2" height="2" fill="currentColor" />
      <rect x="12" y="7" width="2" height="2" fill="currentColor" />
      <rect x="4" y="4" width="2" height="2" fill="currentColor" />
      <rect x="10" y="4" width="2" height="2" fill="currentColor" />
      <rect x="4" y="10" width="2" height="2" fill="currentColor" />
      <rect x="10" y="10" width="2" height="2" fill="currentColor" />
      <rect x="5" y="5" width="6" height="6" fill="currentColor" />
      <rect x="7" y="7" width="2" height="2" fill="#0b1526" />
    </svg>
  );
}

export function IconUsers() {
  return (
    <svg width="20" height="20" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="3" width="3" height="3" fill="currentColor" />
      <rect x="2" y="7" width="7" height="5" fill="currentColor" />
      <rect x="10" y="4" width="3" height="3" fill="currentColor" opacity="0.7" />
      <rect x="9" y="8" width="5" height="4" fill="currentColor" opacity="0.7" />
    </svg>
  );
}

import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  Sequence,
  Easing,
} from "remotion";

/* ─────────────────────────────────────────────
   PARTICLES — ambient floating dots
   ───────────────────────────────────────────── */
const PARTICLE_COUNT = 60;

// Deterministic pseudo-random using a seed
const seededRandom = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
};

const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  x: seededRandom(i * 3 + 1) * 1080,
  y: seededRandom(i * 3 + 2) * 1920,
  size: seededRandom(i * 3 + 3) * 3 + 1,
  speed: seededRandom(i * 7 + 4) * 0.8 + 0.2,
  delay: seededRandom(i * 7 + 5) * 60,
  hue: seededRandom(i * 7 + 6) * 60 + 180, // cyan-blue range
}));

const Particles: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 40], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ position: "absolute", inset: 0, opacity }}>
      {particles.map((p, i) => {
        const y = (p.y - frame * p.speed * 1.5) % 1920;
        const adjustedY = y < 0 ? y + 1920 : y;
        const particleOpacity = interpolate(
          frame,
          [p.delay, p.delay + 20],
          [0, 0.4 + seededRandom(i * 11) * 0.3],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x,
              top: adjustedY,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              background: `hsla(${p.hue}, 80%, 70%, ${particleOpacity})`,
              filter: `blur(${p.size > 2.5 ? 1 : 0}px)`,
            }}
          />
        );
      })}
    </div>
  );
};

/* ─────────────────────────────────────────────
   RADIAL PULSE — Impact flash
   ───────────────────────────────────────────── */
const ImpactFlash: React.FC<{ startFrame: number; color: string }> = ({
  startFrame,
  color,
}) => {
  const frame = useCurrentFrame();
  const localFrame = frame - startFrame;
  if (localFrame < 0 || localFrame > 20) return null;

  const scale = interpolate(localFrame, [0, 20], [0.5, 4], {
    extrapolateRight: "clamp",
  });
  const opacity = interpolate(localFrame, [0, 5, 20], [0.8, 0.5, 0], {
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        width: 300,
        height: 300,
        marginLeft: -150,
        marginTop: -150,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${color}44 0%, transparent 70%)`,
        transform: `scale(${scale})`,
        opacity,
      }}
    />
  );
};

/* ─────────────────────────────────────────────
   SCREEN SHAKE
   ───────────────────────────────────────────── */
const useScreenShake = (startFrame: number, intensity: number = 8) => {
  const frame = useCurrentFrame();
  const localFrame = frame - startFrame;
  if (localFrame < 0 || localFrame > 12) return { x: 0, y: 0 };
  const decay = interpolate(localFrame, [0, 12], [1, 0], {
    extrapolateRight: "clamp",
  });
  const x =
    Math.sin(localFrame * 15) * intensity * decay;
  const y =
    Math.cos(localFrame * 12) * intensity * 0.6 * decay;
  return { x, y };
};

/* ─────────────────────────────────────────────
   HORIZONTAL RULE LINE — decorative accent
   ───────────────────────────────────────────── */
const AccentLine: React.FC<{
  startFrame: number;
  y: number;
  color: string;
}> = ({ startFrame, y, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 20, stiffness: 80, mass: 0.8 },
  });

  return (
    <div
      style={{
        position: "absolute",
        top: y,
        left: "50%",
        height: 3,
        width: interpolate(progress, [0, 1], [0, 400]),
        marginLeft: interpolate(progress, [0, 1], [0, -200]),
        background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
        borderRadius: 2,
        opacity: interpolate(progress, [0, 0.3, 1], [0, 1, 0.7]),
      }}
    />
  );
};

/* ─────────────────────────────────────────────
   LIGHT RAYS — for "FREEDOM" explosion
   ───────────────────────────────────────────── */
const LightRays: React.FC<{ startFrame: number }> = ({ startFrame }) => {
  const frame = useCurrentFrame();
  const localFrame = frame - startFrame;
  if (localFrame < 0) return null;

  const opacity = interpolate(localFrame, [0, 10, 40, 70], [0, 0.6, 0.3, 0], {
    extrapolateRight: "clamp",
  });
  const rotation = interpolate(localFrame, [0, 70], [0, 15]);

  const rays = Array.from({ length: 12 }, (_, i) => {
    const angle = (360 / 12) * i;
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 3,
          height: interpolate(localFrame, [0, 30], [0, 600], {
            extrapolateRight: "clamp",
          }),
          marginLeft: -1.5,
          background: `linear-gradient(to bottom, #00D4FF88, transparent)`,
          transformOrigin: "top center",
          transform: `rotate(${angle + rotation}deg)`,
        }}
      />
    );
  });

  return (
    <div style={{ position: "absolute", inset: 0, opacity }}>{rays}</div>
  );
};

/* ─────────────────────────────────────────────
   GLOW ORB — behind "FREEDOM"
   ───────────────────────────────────────────── */
const GlowOrb: React.FC<{ startFrame: number }> = ({ startFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - startFrame;
  if (localFrame < 0) return null;

  const scale = spring({
    frame: localFrame,
    fps,
    config: { damping: 8, stiffness: 40, mass: 1.2 },
  });

  const opacity = interpolate(localFrame, [0, 15, 60, 80], [0, 0.5, 0.35, 0.2], {
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        width: 700,
        height: 700,
        marginLeft: -350,
        marginTop: -100,
        borderRadius: "50%",
        background:
          "radial-gradient(circle, rgba(0,212,255,0.35) 0%, rgba(0,100,255,0.1) 40%, transparent 70%)",
        transform: `scale(${scale})`,
        opacity,
        filter: "blur(40px)",
      }}
    />
  );
};

/* ═════════════════════════════════════════════
   MAIN COMPOSITION — KineticTypography
   ═════════════════════════════════════════════ */
export const KineticTypography: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // ── Screen shake on "DISCIPLINE" impact ──
  const shake = useScreenShake(35, 10);

  // ── DISCIPLINE animation (frames 30–90) ──
  const disciplineSlam = spring({
    frame: frame - 30,
    fps,
    config: { damping: 8, stiffness: 200, mass: 0.6 },
  });
  const disciplineY = interpolate(disciplineSlam, [0, 1], [-300, 0]);
  const disciplineScale = interpolate(disciplineSlam, [0, 1], [1.8, 1]);
  const disciplineOpacity = interpolate(
    frame,
    [30, 35],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Subtle breathing after landing
  const disciplineBreath =
    frame > 55
      ? 1 + Math.sin((frame - 55) * 0.08) * 0.015
      : 1;

  // ── BUILDS animation (frames 75–120) ──
  const buildsProgress = spring({
    frame: frame - 78,
    fps,
    config: { damping: 18, stiffness: 100, mass: 0.7 },
  });
  const buildsOpacity = interpolate(
    frame,
    [78, 88],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Letter-by-letter reveal for "BUILDS"
  const buildsText = "BUILDS";
  const buildsLetters = buildsText.split("").map((letter, i) => {
    const letterDelay = 78 + i * 4;
    const letterSpring = spring({
      frame: frame - letterDelay,
      fps,
      config: { damping: 12, stiffness: 150, mass: 0.5 },
    });
    const letterY = interpolate(letterSpring, [0, 1], [30, 0]);
    const letterOpacity = interpolate(
      frame,
      [letterDelay, letterDelay + 6],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    return { letter, y: letterY, opacity: letterOpacity };
  });

  // ── FREEDOM animation (frames 120–180) ──
  const freedomEntry = spring({
    frame: frame - 125,
    fps,
    config: { damping: 6, stiffness: 60, mass: 1.4 },
  });
  const freedomScale = interpolate(freedomEntry, [0, 1], [0.3, 1]);
  const freedomOpacity = interpolate(
    frame,
    [125, 135],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  // Expansive breathing
  const freedomBreath =
    frame > 145
      ? 1 + Math.sin((frame - 145) * 0.06) * 0.02
      : 1;
  // Letter spacing expansion
  const freedomSpacing = interpolate(
    freedomEntry,
    [0, 0.5, 1],
    [0, 5, 18],
    { extrapolateRight: "clamp" }
  );

  // ── GLOBAL fadeout (last 15 frames) ──
  const globalOpacity = interpolate(
    frame,
    [195, 210],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // ── Background gradient shift ──
  const bgHue = interpolate(frame, [0, 210], [220, 260]);
  const bgBrightness = interpolate(
    frame,
    [0, 125, 145, 210],
    [2, 2, 4, 3],
    { extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#050505",
        overflow: "hidden",
      }}
    >
      {/* ── Deep gradient background ── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at 50% 60%, hsla(${bgHue}, 60%, ${bgBrightness}%, 1) 0%, #050505 70%)`,
        }}
      />

      {/* ── Content layer with screen shake ── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${shake.x}px, ${shake.y}px)`,
          opacity: globalOpacity,
        }}
      >
        {/* Ambient particles */}
        <Particles />

        {/* Impact flash on DISCIPLINE slam */}
        <ImpactFlash startFrame={35} color="#FFFFFF" />

        {/* ── "DISCIPLINE" ── */}
        <Sequence from={30}>
          <div
            style={{
              position: "absolute",
              top: "34%",
              width: "100%",
              textAlign: "center",
              transform: `translateY(${disciplineY}px) scale(${disciplineScale * disciplineBreath})`,
              opacity: disciplineOpacity,
            }}
          >
            <div
              style={{
                fontFamily:
                  "'Inter', 'Helvetica Neue', Arial, sans-serif",
                fontSize: 110,
                fontWeight: 900,
                color: "#FFFFFF",
                letterSpacing: 8,
                textTransform: "uppercase",
                textShadow:
                  "0 0 40px rgba(255,255,255,0.3), 0 4px 20px rgba(0,0,0,0.8)",
                lineHeight: 1,
              }}
            >
              DISCIPLINE
            </div>
          </div>
        </Sequence>

        {/* Accent line under DISCIPLINE */}
        <AccentLine startFrame={50} y="42%" color="#C4A35A" />

        {/* ── "BUILDS" ── */}
        <Sequence from={78}>
          <div
            style={{
              position: "absolute",
              top: "47%",
              width: "100%",
              textAlign: "center",
              display: "flex",
              justifyContent: "center",
              gap: 2,
            }}
          >
            {buildsLetters.map((l, i) => (
              <span
                key={i}
                style={{
                  fontFamily:
                    "'Inter', 'Helvetica Neue', Arial, sans-serif",
                  fontSize: 58,
                  fontWeight: 500,
                  color: "#C4A35A",
                  letterSpacing: 12,
                  textTransform: "uppercase",
                  transform: `translateY(${l.y}px)`,
                  opacity: l.opacity,
                  display: "inline-block",
                  textShadow: "0 0 30px rgba(196,163,90,0.4)",
                }}
              >
                {l.letter}
              </span>
            ))}
          </div>
        </Sequence>

        {/* ── Glow + Light Rays for FREEDOM ── */}
        <GlowOrb startFrame={122} />
        <LightRays startFrame={125} />

        {/* ── "FREEDOM." ── */}
        <Sequence from={125}>
          <div
            style={{
              position: "absolute",
              top: "55%",
              width: "100%",
              textAlign: "center",
              transform: `scale(${freedomScale * freedomBreath})`,
              opacity: freedomOpacity,
            }}
          >
            <div
              style={{
                fontFamily:
                  "'Inter', 'Helvetica Neue', Arial, sans-serif",
                fontSize: 120,
                fontWeight: 900,
                letterSpacing: freedomSpacing,
                textTransform: "uppercase",
                background:
                  "linear-gradient(135deg, #00D4FF 0%, #0088FF 40%, #00FFD4 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: `drop-shadow(0 0 30px rgba(0,212,255,0.5)) drop-shadow(0 0 60px rgba(0,136,255,0.25))`,
                lineHeight: 1,
              }}
            >
              FREEDOM.
            </div>
          </div>
        </Sequence>

        {/* ── Second accent line under FREEDOM ── */}
        <AccentLine startFrame={145} y="65%" color="#00D4FF" />

        {/* ── Subtle tagline at bottom ── */}
        <Sequence from={155}>
          <div
            style={{
              position: "absolute",
              bottom: "18%",
              width: "100%",
              textAlign: "center",
              opacity: interpolate(
                frame,
                [155, 170],
                [0, 0.5],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              ),
            }}
          >
            <div
              style={{
                fontFamily:
                  "'Inter', 'Helvetica Neue', Arial, sans-serif",
                fontSize: 22,
                fontWeight: 300,
                color: "#FFFFFF88",
                letterSpacing: 6,
                textTransform: "uppercase",
              }}
            >
              START TODAY
            </div>
          </div>
        </Sequence>

        {/* ── Vignette overlay ── */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.6) 100%)",
            pointerEvents: "none",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

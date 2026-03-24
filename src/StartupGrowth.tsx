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

/* ═══════════════════════════════════════════════════
   DESIGN TOKENS
   ═══════════════════════════════════════════════════ */
const COLORS = {
  bg: "#0B1120",
  bgCard: "#111B2E",
  accent: "#3B82F6",   // blue
  green: "#10B981",    // emerald
  purple: "#8B5CF6",
  gold: "#F59E0B",
  white: "#F8FAFC",
  muted: "#94A3B8",
  gridLine: "#1E293B",
};

const FONT = "'Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

/* ═══════════════════════════════════════════════════
   HELPER — Deterministic random
   ═══════════════════════════════════════════════════ */
const sr = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
};

/* ═══════════════════════════════════════════════════
   ANIMATED COUNTER
   ═══════════════════════════════════════════════════ */
const AnimatedCounter: React.FC<{
  from: number;
  to: number;
  startFrame: number;
  duration: number;
  prefix?: string;
  suffix?: string;
  color: string;
  fontSize?: number;
}> = ({ from, to, startFrame, duration, prefix = "", suffix = "", color, fontSize = 72 }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(
    frame,
    [startFrame, startFrame + duration],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }
  );
  const value = Math.round(from + (to - from) * progress);
  const formatted = value >= 1000
    ? value >= 1000000
      ? `${(value / 1000000).toFixed(1)}M`
      : `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}K`
    : value.toString();

  const opacity = interpolate(frame, [startFrame, startFrame + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ opacity, textAlign: "center" }}>
      <div
        style={{
          fontFamily: FONT,
          fontSize,
          fontWeight: 800,
          color,
          letterSpacing: -2,
          lineHeight: 1,
        }}
      >
        {prefix}{formatted}{suffix}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   ANIMATED LINE CHART
   ═══════════════════════════════════════════════════ */
const LineChart: React.FC<{
  data: number[];
  startFrame: number;
  color: string;
  width: number;
  height: number;
  fillOpacity?: number;
}> = ({ data, startFrame, color, width, height, fillOpacity = 0.15 }) => {
  const frame = useCurrentFrame();
  const drawProgress = interpolate(
    frame,
    [startFrame, startFrame + 60],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }
  );

  const max = Math.max(...data);
  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - (v / max) * height * 0.85 - height * 0.05,
  }));

  const visibleCount = Math.ceil(drawProgress * points.length);
  const visible = points.slice(0, visibleCount);
  if (visible.length < 2) return null;

  const linePath = visible.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const fillPath = `${linePath} L ${visible[visible.length - 1].x} ${height} L ${visible[0].x} ${height} Z`;

  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      {/* Grid lines */}
      {[0.25, 0.5, 0.75].map((frac) => (
        <line
          key={frac}
          x1={0} y1={height * (1 - frac)} x2={width} y2={height * (1 - frac)}
          stroke={COLORS.gridLine} strokeWidth={1} strokeDasharray="6 6"
        />
      ))}
      {/* Fill */}
      <path d={fillPath} fill={color} opacity={fillOpacity} />
      {/* Line */}
      <path d={linePath} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      {/* Dot at end */}
      {visible.length > 0 && (
        <circle
          cx={visible[visible.length - 1].x}
          cy={visible[visible.length - 1].y}
          r={6}
          fill={color}
          stroke="#0B1120"
          strokeWidth={3}
        />
      )}
    </svg>
  );
};

/* ═══════════════════════════════════════════════════
   BAR CHART — for market expansion
   ═══════════════════════════════════════════════════ */
const BarChart: React.FC<{
  values: { label: string; value: number; color: string }[];
  startFrame: number;
  width: number;
  height: number;
}> = ({ values, startFrame, width, height }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const max = Math.max(...values.map((v) => v.value));
  const barWidth = (width / values.length) * 0.6;
  const gap = (width / values.length) * 0.4;

  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: gap / 2, height }}>
      {values.map((v, i) => {
        const delay = startFrame + i * 8;
        const barSpring = spring({
          frame: frame - delay,
          fps,
          config: { damping: 12, stiffness: 100, mass: 0.8 },
        });
        const barHeight = (v.value / max) * height * 0.75 * barSpring;
        const opacity = interpolate(frame, [delay, delay + 8], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity }}>
            <div
              style={{
                width: barWidth,
                height: barHeight,
                background: `linear-gradient(to top, ${v.color}CC, ${v.color})`,
                borderRadius: "6px 6px 0 0",
                boxShadow: `0 0 20px ${v.color}33`,
              }}
            />
            <div
              style={{
                fontFamily: FONT,
                fontSize: 18,
                color: COLORS.muted,
                marginTop: 10,
                letterSpacing: 1,
                fontWeight: 500,
              }}
            >
              {v.label}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   SECTION LABEL
   ═══════════════════════════════════════════════════ */
const SectionLabel: React.FC<{
  text: string;
  startFrame: number;
  color?: string;
}> = ({ text, startFrame, color = COLORS.muted }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [startFrame, startFrame + 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const y = interpolate(frame, [startFrame, startFrame + 15], [15, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        fontFamily: FONT,
        fontSize: 22,
        fontWeight: 600,
        color,
        letterSpacing: 4,
        textTransform: "uppercase",
        textAlign: "center",
        opacity,
        transform: `translateY(${y}px)`,
      }}
    >
      {text}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   CARD WRAPPER
   ═══════════════════════════════════════════════════ */
const Card: React.FC<{
  startFrame: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ startFrame, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const s = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 14, stiffness: 80, mass: 0.8 },
  });
  const scale = interpolate(s, [0, 1], [0.9, 1]);
  const opacity = interpolate(s, [0, 1], [0, 1]);

  return (
    <div
      style={{
        background: COLORS.bgCard,
        borderRadius: 20,
        padding: "36px 40px",
        border: `1px solid ${COLORS.gridLine}`,
        transform: `scale(${scale})`,
        opacity,
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   WORLD MAP DOTS — simple representational dots
   ═══════════════════════════════════════════════════ */
const worldDots = [
  // Clustered by region
  { x: 260, y: 140, region: "NA" },   // New York
  { x: 200, y: 155, region: "NA" },   // Chicago
  { x: 150, y: 160, region: "NA" },   // SF
  { x: 520, y: 140, region: "EU" },   // London
  { x: 560, y: 135, region: "EU" },   // Paris
  { x: 590, y: 130, region: "EU" },   // Berlin
  { x: 730, y: 180, region: "AS" },   // India
  { x: 810, y: 170, region: "AS" },   // Singapore
  { x: 860, y: 155, region: "AS" },   // Tokyo
  { x: 550, y: 280, region: "AF" },   // Lagos
  { x: 310, y: 320, region: "SA" },   // São Paulo
  { x: 870, y: 310, region: "OC" },   // Sydney
];

const WorldMap: React.FC<{ startFrame: number }> = ({ startFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <svg width={960} height={420} viewBox="0 0 960 420">
      {/* Connection lines */}
      {worldDots.map((dot, i) =>
        worldDots.slice(i + 1).filter((_, j) => (i + j) % 3 === 0).map((dot2, j) => {
          const delay = startFrame + i * 6 + 15;
          const lineOp = interpolate(frame, [delay, delay + 20], [0, 0.15], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <line
              key={`${i}-${j}`}
              x1={dot.x} y1={dot.y} x2={dot2.x} y2={dot2.y}
              stroke={COLORS.accent} strokeWidth={1} opacity={lineOp}
            />
          );
        })
      )}
      {/* Dots */}
      {worldDots.map((dot, i) => {
        const delay = startFrame + i * 6;
        const dotSpring = spring({
          frame: frame - delay,
          fps,
          config: { damping: 10, stiffness: 120, mass: 0.6 },
        });
        const pulseRadius = 6 + Math.sin((frame - delay) * 0.08) * 2;

        return (
          <g key={i}>
            <circle
              cx={dot.x} cy={dot.y} r={pulseRadius * 3}
              fill={COLORS.accent} opacity={dotSpring * 0.1}
            />
            <circle
              cx={dot.x} cy={dot.y} r={pulseRadius}
              fill={COLORS.accent}
              opacity={dotSpring}
              style={{ filter: "drop-shadow(0 0 8px rgba(59,130,246,0.5))" }}
            />
          </g>
        );
      })}
    </svg>
  );
};

/* ═══════════════════════════════════════════════════
   FLOATING PARTICLES — subtle background
   ═══════════════════════════════════════════════════ */
const BGParticles: React.FC = () => {
  const frame = useCurrentFrame();
  const dots = Array.from({ length: 30 }, (_, i) => ({
    x: sr(i * 5 + 1) * 1080,
    y: sr(i * 5 + 2) * 1920,
    size: sr(i * 5 + 3) * 2 + 1,
    speed: sr(i * 5 + 4) * 0.4 + 0.1,
  }));

  return (
    <div style={{ position: "absolute", inset: 0, opacity: 0.4 }}>
      {dots.map((d, i) => {
        const y = (d.y - frame * d.speed) % 1920;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: d.x,
              top: y < 0 ? y + 1920 : y,
              width: d.size,
              height: d.size,
              borderRadius: "50%",
              background: COLORS.accent,
              opacity: 0.3,
            }}
          />
        );
      })}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   MAIN — StartupGrowth Composition
   ═══════════════════════════════════════════════════ */

// Revenue data (monthly, showing hockey stick growth)
const revenueData = [
  2, 3, 4, 5, 7, 8, 12, 18, 25, 38, 55, 72, 95, 130, 175, 240, 320, 450, 600, 820,
];

// Market expansion bars
const markets = [
  { label: "USA", value: 85, color: COLORS.accent },
  { label: "EU", value: 62, color: COLORS.green },
  { label: "APAC", value: 45, color: COLORS.purple },
  { label: "LATAM", value: 28, color: COLORS.gold },
];

export const StartupGrowth: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // ── Phase transitions ──
  // Phase 1: Title/Intro (0-70)
  // Phase 2: Revenue Growth (70-170)
  // Phase 3: User Growth (170-260)
  // Phase 4: Market Expansion (260-370)
  // Phase 5: The Future / Finale (370-420)

  // Global fade in/out
  const fadeIn = interpolate(frame, [0, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fadeOut = interpolate(frame, [durationInFrames - 20, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // Phase cross-fades
  const phase1Opacity = interpolate(frame, [0, 15, 60, 75], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const phase2Opacity = interpolate(frame, [65, 80, 160, 175], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const phase3Opacity = interpolate(frame, [165, 180, 250, 265], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const phase4Opacity = interpolate(frame, [255, 270, 360, 375], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const phase5Opacity = interpolate(frame, [365, 385, 410, 420], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: "hidden" }}>
      {/* Subtle gradient background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at 50% 30%, #111B2E 0%, ${COLORS.bg} 70%)`,
        }}
      />
      <BGParticles />

      <div style={{ position: "absolute", inset: 0, opacity: fadeIn * fadeOut }}>

        {/* ────────── PHASE 1: Title / Intro ────────── */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            opacity: phase1Opacity,
          }}
        >
          <div style={{ marginBottom: 30 }}>
            <SectionLabel text="A Growth Story" startFrame={5} color={COLORS.accent} />
          </div>

          {/* Company name */}
          <div
            style={{
              fontFamily: FONT,
              fontSize: 96,
              fontWeight: 800,
              color: COLORS.white,
              letterSpacing: -3,
              textAlign: "center",
              opacity: interpolate(frame, [12, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
              transform: `translateY(${interpolate(frame, [12, 30], [25, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) })}px)`,
            }}
          >
            NovaTech
          </div>

          <div
            style={{
              fontFamily: FONT,
              fontSize: 28,
              fontWeight: 400,
              color: COLORS.muted,
              marginTop: 20,
              textAlign: "center",
              opacity: interpolate(frame, [30, 45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            }}
          >
            From idea to industry leader
          </div>

          {/* Small decorative line */}
          <div
            style={{
              width: interpolate(frame, [40, 55], [0, 120], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
              height: 3,
              background: `linear-gradient(90deg, transparent, ${COLORS.accent}, transparent)`,
              marginTop: 30,
              borderRadius: 2,
            }}
          />
        </div>

        {/* ────────── PHASE 2: Revenue Growth ────────── */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 60px",
            opacity: phase2Opacity,
          }}
        >
          <SectionLabel text="Revenue" startFrame={75} />
          <div style={{ marginTop: 24, marginBottom: 40 }}>
            <AnimatedCounter
              from={0}
              to={8200000}
              startFrame={82}
              duration={70}
              prefix="$"
              suffix=""
              color={COLORS.green}
              fontSize={88}
            />
          </div>
          <div style={{ fontFamily: FONT, fontSize: 20, color: COLORS.muted, marginBottom: 30, textAlign: "center" }}>
            Annual Recurring Revenue
          </div>
          <Card startFrame={85} style={{ width: "100%" }}>
            <LineChart
              data={revenueData}
              startFrame={90}
              color={COLORS.green}
              width={880}
              height={350}
            />
          </Card>
          <div
            style={{
              fontFamily: FONT,
              fontSize: 20,
              fontWeight: 500,
              color: COLORS.green,
              marginTop: 24,
              opacity: interpolate(frame, [140, 155], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            }}
          >
            ▲ 320% year-over-year growth
          </div>
        </div>

        {/* ────────── PHASE 3: User Growth ────────── */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 60px",
            opacity: phase3Opacity,
          }}
        >
          <SectionLabel text="Active Users" startFrame={175} />
          <div style={{ marginTop: 24, marginBottom: 16 }}>
            <AnimatedCounter
              from={0}
              to={247000}
              startFrame={180}
              duration={60}
              prefix=""
              suffix=""
              color={COLORS.accent}
              fontSize={96}
            />
          </div>
          <div style={{ fontFamily: FONT, fontSize: 22, color: COLORS.muted, marginBottom: 40, textAlign: "center" }}>
            and counting
          </div>

          {/* User milestone cards */}
          <div style={{ display: "flex", gap: 20, width: "100%" }}>
            {[
              { label: "DAU", value: "42K", delay: 195, color: COLORS.accent },
              { label: "Retention", value: "89%", delay: 203, color: COLORS.green },
              { label: "NPS", value: "72", delay: 211, color: COLORS.purple },
            ].map((item, i) => (
              <Card key={i} startFrame={item.delay} style={{ flex: 1, textAlign: "center" }}>
                <div style={{ fontFamily: FONT, fontSize: 44, fontWeight: 800, color: item.color, marginBottom: 8 }}>
                  {item.value}
                </div>
                <div style={{ fontFamily: FONT, fontSize: 18, color: COLORS.muted, letterSpacing: 2 }}>
                  {item.label}
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* ────────── PHASE 4: Market Expansion ────────── */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 40px",
            opacity: phase4Opacity,
          }}
        >
          <SectionLabel text="Global Expansion" startFrame={265} />
          <div
            style={{
              fontFamily: FONT,
              fontSize: 42,
              fontWeight: 700,
              color: COLORS.white,
              marginTop: 20,
              marginBottom: 10,
              textAlign: "center",
              opacity: interpolate(frame, [270, 285], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            }}
          >
            4 Continents. 12 Countries.
          </div>

          {/* World map */}
          <Card startFrame={275} style={{ padding: "20px 24px", marginBottom: 30, width: "100%" }}>
            <WorldMap startFrame={280} />
          </Card>

          {/* Bar chart */}
          <Card startFrame={310} style={{ padding: "30px 40px", width: "100%" }}>
            <BarChart
              values={markets}
              startFrame={315}
              width={880}
              height={220}
            />
          </Card>
        </div>

        {/* ────────── PHASE 5: Finale ────────── */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            opacity: phase5Opacity,
          }}
        >
          {/* Glow */}
          <div
            style={{
              position: "absolute",
              top: "40%",
              left: "50%",
              width: 600,
              height: 600,
              marginLeft: -300,
              marginTop: -300,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${COLORS.accent}22 0%, transparent 70%)`,
              filter: "blur(60px)",
              opacity: interpolate(frame, [375, 395], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            }}
          />

          <div
            style={{
              fontFamily: FONT,
              fontSize: 72,
              fontWeight: 800,
              color: COLORS.white,
              textAlign: "center",
              lineHeight: 1.2,
              opacity: interpolate(frame, [375, 395], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
              transform: `scale(${interpolate(frame, [375, 395], [0.9, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) })})`,
            }}
          >
            The best is{"\n"}yet to come.
          </div>

          <div
            style={{
              fontFamily: FONT,
              fontSize: 24,
              color: COLORS.muted,
              marginTop: 30,
              letterSpacing: 6,
              textTransform: "uppercase",
              opacity: interpolate(frame, [390, 405], [0, 0.7], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            }}
          >
            NovaTech — Series B
          </div>
        </div>

        {/* Vignette */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.5) 100%)",
            pointerEvents: "none",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

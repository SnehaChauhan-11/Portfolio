import React, { useEffect, useRef } from "react";

interface UniverseOrbitProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

interface OrbitStar {
  angle: number;
  dist: number; // multiplier of baseRadius
  size: number;
  alpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  color: string;
  isSpark: boolean;
  speed: number;
}

interface Planet {
  rx: number; // horizontal radius multiplier
  ry: number; // vertical radius multiplier
  tilt: number; // radians
  angle: number;
  speed: number;
  radius: number;
  colorLight: string;
  colorMid: string;
  colorDark: string;
  glow: string;
  hasRing?: boolean;
  ringColor?: string;
  hasTail?: boolean;
  moon?: {
    dist: number;
    angle: number;
    speed: number;
    radius: number;
  };
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
  color: string;
}

interface ConstellationEdge {
  a: number;
  b: number;
}

const STAR_COLORS = ["#f8fafc", "#bae6fd", "#c7d2fe", "#e9d5ff", "#fde68a", "#a5f3fc"];

function createStars(count: number): OrbitStar[] {
  return Array.from({ length: count }, (_, i) => {
    const isBand = i < count * 0.52;
    return {
      angle: Math.random() * Math.PI * 2,
      dist: isBand ? 0.96 + Math.random() * 0.68 : 0.85 + Math.random() * 0.95,
      size: isBand ? 0.7 + Math.random() * 1.9 : 0.5 + Math.random() * 1.35,
      alpha: 0.3 + Math.random() * 0.68,
      twinkleSpeed: 0.015 + Math.random() * 0.04,
      twinklePhase: Math.random() * Math.PI * 2,
      color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      isSpark: Math.random() < 0.16,
      speed: (0.00018 + Math.random() * 0.00055) * (isBand ? 1.25 : 0.8),
    };
  });
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number
) {
  ctx.beginPath();
  const inner = radius * 0.24;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const angle = (i * Math.PI) / 4;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function getOrbitPoint(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tilt: number,
  angle: number
) {
  const lx = Math.cos(angle) * rx;
  const ly = Math.sin(angle) * ry;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  return {
    x: cx + lx * cosT - ly * sinT,
    y: cy + lx * sinT + ly * cosT,
    depth: Math.sin(angle), // < 0 behind, >= 0 in front
  };
}

function drawOrbitArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tilt: number,
  front: boolean,
  strokeStyle: string,
  lineWidth: number,
  dashed = false
) {
  ctx.save();
  ctx.beginPath();
  const start = front ? 0 : Math.PI;
  const end = front ? Math.PI : Math.PI * 2;
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const a = start + ((end - start) * i) / steps;
    const p = getOrbitPoint(cx, cy, rx, ry, tilt, a);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([4, 6]);
  ctx.stroke();
  ctx.restore();
}

function drawPlanet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  planet: Planet,
  scaleFactor: number
) {
  const r = planet.radius * scaleFactor;

  // Soft outer planet atmosphere glow
  ctx.save();
  const aura = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
  aura.addColorStop(0, planet.glow);
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Back ring half (if ringed)
  if (planet.hasRing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.95, r * 0.56, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = planet.ringColor || "rgba(165,243,252,0.75)";
    ctx.lineWidth = Math.max(1.2, r * 0.26);
    ctx.stroke();
    ctx.restore();
  }

  // Shaded 3D sphere
  ctx.save();
  const grad = ctx.createRadialGradient(
    x - r * 0.35,
    y - r * 0.35,
    r * 0.1,
    x,
    y,
    r
  );
  grad.addColorStop(0, planet.colorLight);
  grad.addColorStop(0.52, planet.colorMid);
  grad.addColorStop(1, planet.colorDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Front ring half (if ringed)
  if (planet.hasRing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.95, r * 0.56, 0, 0, Math.PI);
    ctx.strokeStyle = planet.ringColor || "rgba(165,243,252,0.88)";
    ctx.lineWidth = Math.max(1.2, r * 0.26);
    ctx.stroke();
    ctx.restore();
  }
}

export const UniverseOrbit: React.FC<UniverseOrbitProps> = ({
  sectionRef,
  children,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const backCanvas = backCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!backCanvas || !frontCanvas) return;

    const backCtx = backCanvas.getContext("2d");
    const frontCtx = frontCanvas.getContext("2d");
    if (!backCtx || !frontCtx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let size = 560;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    // Gentle cursor parallax offset for the whole universe
    const targetOffset = { x: 0, y: 0 };
    const currentOffset = { x: 0, y: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      const container = sectionRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetOffset.x = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      targetOffset.y = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
    };

    const handlePointerLeave = () => {
      targetOffset.x = 0;
      targetOffset.y = 0;
    };

    const section = sectionRef.current;
    section?.addEventListener("pointermove", handlePointerMove, { passive: true });
    section?.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    const stars = createStars(92);

    // Pick a few close star pairs for subtle constellation lines
    const constellationEdges: ConstellationEdge[] = [
      { a: 4, b: 11 },
      { a: 11, b: 19 },
      { a: 27, b: 34 },
      { a: 34, b: 42 },
      { a: 55, b: 61 },
    ];

    const planets: Planet[] = [
      // 1. Ringed Cyan Saturn-like hero planet on main tilted orbit
      {
        rx: 1.48,
        ry: 0.52,
        tilt: -0.34,
        angle: 0.55,
        speed: 0.0046,
        radius: 9.5,
        colorLight: "#e0f2fe",
        colorMid: "#22d3ee",
        colorDark: "#0e7490",
        glow: "rgba(34, 211, 238, 0.52)",
        hasRing: true,
        ringColor: "rgba(186, 230, 253, 0.78)",
      },
      // 2. Soft Violet/Indigo cosmic moon orbiting higher tilted plane
      {
        rx: 1.32,
        ry: 0.62,
        tilt: 0.42,
        angle: 3.45,
        speed: -0.0038,
        radius: 7,
        colorLight: "#ede9fe",
        colorMid: "#818cf8",
        colorDark: "#3730a3",
        glow: "rgba(139, 92, 246, 0.5)",
        moon: {
          dist: 17,
          angle: 0,
          speed: 0.025,
          radius: 2.3,
        },
      },
      // 3. Warm Amber-Gold comet planet with trailing stardust tail
      {
        rx: 1.66,
        ry: 0.48,
        tilt: 0.22,
        angle: 2.15,
        speed: 0.0058,
        radius: 5.2,
        colorLight: "#fef9c3",
        colorMid: "#fbbf24",
        colorDark: "#b45309",
        glow: "rgba(251, 191, 36, 0.58)",
        hasTail: true,
      },
      // 4. Tiny Rose/Magenta starlet on steep outer ellipse
      {
        rx: 1.24,
        ry: 1.02,
        tilt: -0.58,
        angle: 4.9,
        speed: 0.0032,
        radius: 4.2,
        colorLight: "#fce7f3",
        colorMid: "#c084fc",
        colorDark: "#581c87",
        glow: "rgba(192, 132, 252, 0.5)",
      },
    ];

    const shootingStars: ShootingStar[] = [];
    let shootTimer = 90;

    const resize = () => {
      const parent = wrapperRef.current;
      const portraitWidth = parent ? parent.clientWidth : 320;
      // Universe canvas spans comfortably around the portrait
      size = Math.max(400, Math.min(620, Math.round(portraitWidth * 1.92)));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (const c of [backCanvas, frontCanvas]) {
        c.width = Math.max(1, Math.floor(size * dpr));
        c.height = Math.max(1, Math.floor(size * dpr));
        c.style.width = `${size}px`;
        c.style.height = `${size}px`;
      }
      backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const renderFrame = (animate: boolean) => {
      backCtx.clearRect(0, 0, size, size);
      frontCtx.clearRect(0, 0, size, size);

      if (animate) {
        currentOffset.x += (targetOffset.x - currentOffset.x) * 0.05;
        currentOffset.y += (targetOffset.y - currentOffset.y) * 0.05;
      }

      const cx = size / 2 + currentOffset.x * 6;
      const cy = size / 2 + currentOffset.y * 5;
      const baseRadius = size * 0.275; // matches the circular portrait radius closely
      const scaleFactor = size / 560;

      // 1. Subtle deep-space spiral galaxy dust band (back layer)
      backCtx.save();
      backCtx.translate(cx, cy);
      backCtx.rotate(-0.34);
      const bandGrad = backCtx.createRadialGradient(0, 0, baseRadius * 0.85, 0, 0, baseRadius * 1.72);
      bandGrad.addColorStop(0, "rgba(34, 211, 238, 0.14)");
      bandGrad.addColorStop(0.35, "rgba(99, 102, 241, 0.12)");
      bandGrad.addColorStop(0.68, "rgba(139, 92, 246, 0.06)");
      bandGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      backCtx.scale(1.15, 0.48);
      backCtx.fillStyle = bandGrad;
      backCtx.beginPath();
      backCtx.arc(0, 0, baseRadius * 1.72, 0, Math.PI * 2);
      backCtx.fill();
      backCtx.restore();

      // 2. Compute star positions & draw constellation lines on back canvas
      const starCoords: { x: number; y: number; alpha: number }[] = [];
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (animate) {
          s.angle += s.speed;
          s.twinklePhase += s.twinkleSpeed;
        }
        const sx = cx + Math.cos(s.angle) * baseRadius * s.dist;
        const sy = cy + Math.sin(s.angle) * baseRadius * s.dist * 0.94;
        const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(s.twinklePhase));
        const alpha = s.alpha * twinkle;
        starCoords.push({ x: sx, y: sy, alpha });
      }

      // Faint constellation hairlines
      backCtx.save();
      backCtx.lineWidth = 0.7;
      for (const edge of constellationEdges) {
        const pa = starCoords[edge.a];
        const pb = starCoords[edge.b];
        if (!pa || !pb) continue;
        const lineDist = Math.hypot(pa.x - pb.x, pa.y - pb.y);
        if (lineDist < size * 0.34) {
          backCtx.strokeStyle = `rgba(165, 243, 252, ${(Math.min(pa.alpha, pb.alpha) * 0.24).toFixed(3)})`;
          backCtx.beginPath();
          backCtx.moveTo(pa.x, pa.y);
          backCtx.lineTo(pb.x, pb.y);
          backCtx.stroke();
        }
      }
      backCtx.restore();

      // Render stars on back canvas
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const { x, y, alpha } = starCoords[i];
        const r = s.size * scaleFactor;
        backCtx.save();
        backCtx.globalAlpha = alpha;
        backCtx.fillStyle = s.color;
        if (s.isSpark) {
          backCtx.shadowBlur = 10 * scaleFactor;
          backCtx.shadowColor = s.color;
          drawFourPointStar(backCtx, x, y, r * 2.5);
        } else {
          backCtx.beginPath();
          backCtx.arc(x, y, r, 0, Math.PI * 2);
          backCtx.fill();
        }
        backCtx.restore();
      }

      // 3. Draw back halves of orbital rings
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        const stroke =
          i === 0
            ? "rgba(103, 232, 249, 0.24)"
            : i === 1
            ? "rgba(165, 180, 252, 0.2)"
            : i === 2
            ? "rgba(253, 230, 138, 0.16)"
            : "rgba(192, 132, 252, 0.16)";
        drawOrbitArc(
          backCtx,
          cx,
          cy,
          baseRadius * p.rx,
          baseRadius * p.ry,
          p.tilt,
          false,
          stroke,
          i === 0 ? 1.15 : 0.85,
          i === 2
        );
      }

      // 4. Draw front halves of orbital rings (sweeping gracefully across bottom rim)
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        // Only sweep front ring boldly on outer/lower orbits, subtly fading mid-face
        const stroke =
          i === 0
            ? "rgba(103, 232, 249, 0.34)"
            : i === 1
            ? "rgba(165, 180, 252, 0.22)"
            : i === 2
            ? "rgba(253, 230, 138, 0.22)"
            : "rgba(192, 132, 252, 0.18)";
        drawOrbitArc(
          frontCtx,
          cx,
          cy,
          baseRadius * p.rx,
          baseRadius * p.ry,
          p.tilt,
          true,
          stroke,
          i === 0 ? 1.25 : 0.85,
          i === 2
        );
      }

      // 5. Update & draw planets on back or front canvas depending on 3D depth
      for (const planet of planets) {
        if (animate) {
          planet.angle = (planet.angle + planet.speed) % (Math.PI * 2);
          if (planet.moon) planet.moon.angle += planet.moon.speed;
        }
        const pos = getOrbitPoint(
          cx,
          cy,
          baseRadius * planet.rx,
          baseRadius * planet.ry,
          planet.tilt,
          planet.angle
        );

        const targetCtx = pos.depth >= 0 ? frontCtx : backCtx;

        // Avoid blocking central face region if a steep planet ever passes straight across center
        const distFromCenter = Math.hypot(pos.x - cx, pos.y - cy);
        const faceFade =
          pos.depth >= 0 && distFromCenter < baseRadius * 0.72
            ? Math.max(0.28, (distFromCenter / (baseRadius * 0.72)) * 0.85)
            : 1;

        targetCtx.save();
        targetCtx.globalAlpha = faceFade;

        // Optional comet stardust tail
        if (planet.hasTail) {
          const tailSteps = 12;
          for (let t = 1; t <= tailSteps; t++) {
            const ta = planet.angle - t * 0.045 * Math.sign(planet.speed);
            const tp = getOrbitPoint(
              cx,
              cy,
              baseRadius * planet.rx,
              baseRadius * planet.ry,
              planet.tilt,
              ta
            );
            const ratio = 1 - t / tailSteps;
            targetCtx.fillStyle = `rgba(253, 224, 71, ${(ratio * 0.55).toFixed(3)})`;
            targetCtx.beginPath();
            targetCtx.arc(tp.x, tp.y, planet.radius * scaleFactor * ratio * 0.65, 0, Math.PI * 2);
            targetCtx.fill();
          }
        }

        const depthScale = 0.86 + (pos.depth + 1) * 0.14;
        drawPlanet(targetCtx, pos.x, pos.y, planet, scaleFactor * depthScale);

        // Optional orbiting mini moon
        if (planet.moon) {
          const mx = pos.x + Math.cos(planet.moon.angle) * planet.moon.dist * scaleFactor;
          const my = pos.y + Math.sin(planet.moon.angle) * planet.moon.dist * 0.55 * scaleFactor;
          targetCtx.fillStyle = "#e2e8f0";
          targetCtx.shadowBlur = 6 * scaleFactor;
          targetCtx.shadowColor = "rgba(226, 232, 240, 0.8)";
          targetCtx.beginPath();
          targetCtx.arc(mx, my, planet.moon.radius * scaleFactor, 0, Math.PI * 2);
          targetCtx.fill();
        }

        targetCtx.restore();
      }

      // 6. Occasional shooting star streaking behind the portrait
      if (animate) {
        shootTimer--;
        if (shootTimer <= 0 && shootingStars.length < 2) {
          const fromTopLeft = Math.random() < 0.6;
          shootingStars.push({
            x: fromTopLeft ? size * 0.08 : size * 0.92,
            y: size * (0.1 + Math.random() * 0.25),
            vx: (fromTopLeft ? 1 : -1) * (4.2 + Math.random() * 2.2),
            vy: 1.8 + Math.random() * 1.4,
            life: 0,
            maxLife: 46 + Math.random() * 20,
            length: 48 + Math.random() * 34,
            color: Math.random() < 0.7 ? "#e0f2fe" : "#fde68a",
          });
          shootTimer = 170 + Math.random() * 180;
        }
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        if (animate) {
          ss.x += ss.vx;
          ss.y += ss.vy;
          ss.life++;
        }
        const progress = ss.life / ss.maxLife;
        if (progress >= 1) {
          shootingStars.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(progress * Math.PI) * 0.85;
        const speedMag = Math.hypot(ss.vx, ss.vy) || 1;
        const tx = ss.x - (ss.vx / speedMag) * ss.length;
        const ty = ss.y - (ss.vy / speedMag) * ss.length;

        const grad = backCtx.createLinearGradient(tx, ty, ss.x, ss.y);
        grad.addColorStop(0, "rgba(255,255,255,0)");
        grad.addColorStop(1, ss.color);

        backCtx.save();
        backCtx.globalAlpha = alpha;
        backCtx.strokeStyle = grad;
        backCtx.lineWidth = 1.6;
        backCtx.lineCap = "round";
        backCtx.beginPath();
        backCtx.moveTo(tx, ty);
        backCtx.lineTo(ss.x, ss.y);
        backCtx.stroke();

        backCtx.fillStyle = "#ffffff";
        backCtx.shadowBlur = 10;
        backCtx.shadowColor = ss.color;
        backCtx.beginPath();
        backCtx.arc(ss.x, ss.y, 1.8, 0, Math.PI * 2);
        backCtx.fill();
        backCtx.restore();
      }
    };

    const loop = () => {
      renderFrame(true);
      rafId = window.requestAnimationFrame(loop);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (wrapperRef.current) ro.observe(wrapperRef.current);

    if (prefersReducedMotion) {
      renderFrame(false);
    } else {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      section?.removeEventListener("pointermove", handlePointerMove);
      section?.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [sectionRef]);

  return (
    <div ref={wrapperRef} className="relative flex items-center justify-center">
      {/* Deep Nebula Back Glow Cloud */}
      <div
        aria-hidden="true"
        className="absolute -inset-24 sm:-inset-28 md:-inset-32 rounded-full pointer-events-none blur-3xl opacity-75 animate-nebula-drift"
        style={{
          background:
            "radial-gradient(circle at 38% 36%, rgba(56,189,248,0.28) 0%, rgba(99,102,241,0.22) 32%, rgba(168,85,247,0.14) 56%, rgba(251,146,60,0.08) 72%, transparent 82%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -inset-16 sm:-inset-20 rounded-full pointer-events-none blur-2xl opacity-60 animate-nebula-drift [animation-direction:reverse] [animation-duration:19s]"
        style={{
          background:
            "conic-gradient(from 40deg, rgba(34,211,238,0.18), rgba(129,140,248,0.22), rgba(244,114,182,0.12), rgba(251,191,36,0.1), rgba(34,211,238,0.18))",
        }}
      />

      {/* Back Half of 3D Orbital Universe (behind portrait) */}
      <canvas
        ref={backCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-0 [mask-image:radial-gradient(circle,black_62%,transparent_98%)]"
      />

      {/* Portrait Centered Inside the Universe */}
      <div className="relative z-10">{children}</div>

      {/* Front Half of 3D Orbital Universe (sweeps in front of portrait rim) */}
      <canvas
        ref={frontCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 [mask-image:radial-gradient(circle,black_65%,transparent_98%)]"
      />
    </div>
  );
};

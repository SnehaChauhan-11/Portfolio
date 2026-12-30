import React, { useEffect, useRef } from "react";

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  tailLength: number;
  alpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
  glowColor: string;
  kind: "star" | "drop" | "dust";
  depth: number;
}

interface TwinkleBurst {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

const SPARKLE_PALETTE = [
  { core: "#a5f3fc", glow: "rgba(34, 211, 238, 0.85)" },   // Glacial cyan
  { core: "#e0f2fe", glow: "rgba(125, 211, 252, 0.8)" },   // Starlight sky
  { core: "#c7d2fe", glow: "rgba(129, 140, 248, 0.8)" },   // Electric indigo
  { core: "#ddd6fe", glow: "rgba(167, 139, 250, 0.78)" },  // Soft violet
  { core: "#fef3c7", glow: "rgba(251, 191, 36, 0.72)" },   // Warm champagne gold
  { core: "#ffedd5", glow: "rgba(251, 146, 60, 0.65)" },   // Subtle sunset peach
  { core: "#f8fafc", glow: "rgba(224, 242, 254, 0.9)" },   // Pure crisp white
];

function pickColor() {
  // Weight slightly toward cyan/indigo/white with warm champagne accents
  const roll = Math.random();
  if (roll < 0.28) return SPARKLE_PALETTE[0];
  if (roll < 0.46) return SPARKLE_PALETTE[1];
  if (roll < 0.62) return SPARKLE_PALETTE[2];
  if (roll < 0.74) return SPARKLE_PALETTE[3];
  if (roll < 0.86) return SPARKLE_PALETTE[6];
  if (roll < 0.94) return SPARKLE_PALETTE[4];
  return SPARKLE_PALETTE[5];
}

function createParticle(width: number, height: number, spawnAtTop = false): SparkleParticle {
  const depth = 0.35 + Math.random() * 0.95;
  const kindRoll = Math.random();
  const kind: SparkleParticle["kind"] =
    kindRoll < 0.26 ? "star" : kindRoll < 0.68 ? "drop" : "dust";
  const palette = pickColor();

  const baseSpeed = kind === "drop" ? 1.15 : kind === "star" ? 0.58 : 0.38;

  return {
    x: Math.random() * (width + 120) - 60,
    y: spawnAtTop ? -Math.random() * 80 - 12 : Math.random() * height,
    vx: (-0.18 - Math.random() * 0.28) * depth,
    vy: (baseSpeed + Math.random() * 0.9) * depth,
    size:
      kind === "star"
        ? (2.4 + Math.random() * 3.8) * depth
        : kind === "drop"
        ? (1.1 + Math.random() * 1.4) * depth
        : (0.8 + Math.random() * 1.5) * depth,
    tailLength: kind === "drop" ? (14 + Math.random() * 34) * depth : 0,
    alpha: kind === "dust" ? 0.25 + Math.random() * 0.4 : 0.45 + Math.random() * 0.5,
    twinkleSpeed: 0.02 + Math.random() * 0.055,
    twinklePhase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI,
    rotationSpeed: (Math.random() - 0.5) * 0.035,
    color: palette.core,
    glowColor: palette.glow,
    kind,
    depth,
  };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  const inner = radius * 0.24;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const SparkleRain: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: SparkleParticle[] = [];
    let bursts: TwinkleBurst[] = [];
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Scale particle density naturally with viewport area
      const targetCount = Math.max(55, Math.min(130, Math.round((width * height) / 11500)));
      if (particles.length === 0) {
        particles = Array.from({ length: targetCount }, () => createParticle(width, height, false));
      } else if (particles.length < targetCount) {
        const extra = targetCount - particles.length;
        for (let i = 0; i < extra; i++) {
          particles.push(createParticle(width, height, false));
        }
      } else if (particles.length > targetCount) {
        particles = particles.slice(0, targetCount);
      }
    };

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // Update & render sparkle rain particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (animate) {
          p.x += p.vx;
          p.y += p.vy;
          p.twinklePhase += p.twinkleSpeed;
          p.rotation += p.rotationSpeed;

          // Subtle horizontal shimmer drift for light particles
          if (p.kind !== "drop") {
            p.x += Math.sin(p.twinklePhase * 0.65) * 0.14 * p.depth;
          }

          // Respawn when passing bottom or left edge, with occasional soft sparkle dissolve
          if (p.y > height + 36 || p.x < -50) {
            if (p.kind === "drop" && Math.random() < 0.22 && bursts.length < 18 && p.x > 0 && p.x < width) {
              bursts.push({
                x: p.x,
                y: height - 10 - Math.random() * 50,
                radius: 1.5,
                maxRadius: 9 + Math.random() * 14,
                alpha: 0.55,
                color: p.color,
              });
            }
            particles[i] = createParticle(width, height, true);
            continue;
          }
        }

        const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(p.twinklePhase));
        const currentAlpha = Math.max(0.08, Math.min(1, p.alpha * twinkle));

        if (p.kind === "drop") {
          // Tapered glowing rain streak with bright sparkle head
          const tailX = p.x - p.vx * (p.tailLength * 0.45);
          const tailY = p.y - p.tailLength;
          const grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
          grad.addColorStop(0, "rgba(255, 255, 255, 0)");
          grad.addColorStop(0.75, p.glowColor.replace(/[\d.]+\)$/, `${(currentAlpha * 0.45).toFixed(3)})`));
          grad.addColorStop(1, p.color);

          ctx.save();
          ctx.globalAlpha = currentAlpha;
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(0.8, p.size * 0.72);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          // Bright droplet tip
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 8 * p.depth;
          ctx.shadowColor = p.glowColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.8, p.size * 0.65), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === "star") {
          // Crisp twinkling 4-point sparkle star
          const scaledSize = p.size * (0.72 + 0.45 * twinkle);
          ctx.save();
          ctx.globalAlpha = currentAlpha;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 12 * p.depth;
          ctx.shadowColor = p.glowColor;
          drawFourPointStar(ctx, p.x, p.y, scaledSize, p.rotation);
          ctx.restore();
        } else {
          // Soft bokeh sparkle dust
          ctx.save();
          ctx.globalAlpha = currentAlpha;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 6 * p.depth;
          ctx.shadowColor = p.glowColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Render soft dissolving sparkle ripples
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        if (animate) {
          b.radius += 0.45;
          b.alpha -= 0.018;
        }
        if (b.alpha <= 0.01 || b.radius >= b.maxRadius) {
          bursts.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Tiny center twinkle flash
        ctx.fillStyle = b.color;
        drawFourPointStar(ctx, b.x, b.y, Math.max(1, (1 - b.radius / b.maxRadius) * 4.5), 0);
        ctx.restore();
      }
    };

    const loop = () => {
      drawFrame(true);
      rafId = window.requestAnimationFrame(loop);
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener("resize", resize);
    }

    if (prefersReducedMotion) {
      drawFrame(false);
    } else {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 z-[1] w-full h-full pointer-events-none"
    />
  );
};

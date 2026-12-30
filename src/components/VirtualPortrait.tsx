import React, { useEffect, useRef, useState } from "react";
import { Sparkles, CheckCircle } from "lucide-react";
import { UniverseOrbit } from "./UniverseOrbit";

interface VirtualPortraitProps {
  sectionRef: React.RefObject<HTMLElement | null>;
}

const PORTRAIT_URL =
  "https://i.ibb.co/zKtBLYL/Gemini-Generated-Image-b3s1erb3s1erb3s1.png";

export const VirtualPortrait: React.FC<VirtualPortraitProps> = ({ sectionRef }) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const portraitLayerRef = useRef<HTMLDivElement | null>(null);
  const lightSweepRef = useRef<HTMLDivElement | null>(null);
  const rimHighlightRef = useRef<HTMLDivElement | null>(null);
  const badgeOneRef = useRef<HTMLDivElement | null>(null);
  const badgeTwoRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let isHovered = false;
    let rafId = 0;
    const startTime = performance.now();

    const handlePointerMove = (e: PointerEvent) => {
      const container = sectionRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      target.x = Math.max(-1, Math.min(1, nx));
      target.y = Math.max(-1, Math.min(1, ny));
      isHovered = true;
    };

    const handlePointerLeave = () => {
      target.x = 0;
      target.y = 0;
      isHovered = false;
    };

    const section = sectionRef.current;
    section?.addEventListener("pointermove", handlePointerMove, { passive: true });
    section?.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    const animate = (now: number) => {
      const t = (now - startTime) * 0.001; // seconds

      // Smooth spring-like damping toward cursor target
      const ease = isHovered ? 0.075 : 0.035;
      current.x += (target.x - current.x) * ease;
      current.y += (target.y - current.y) * ease;

      // Layered organic idle facial/head gesture waves (non-repeating harmonics)
      const idleBreath = Math.sin(t * 1.45); // ~4.3s natural breathing cycle
      const idleHeadTurn = Math.sin(t * 0.62) * 0.65 + Math.sin(t * 1.13 + 1.2) * 0.35;
      const idleHeadNod = Math.sin(t * 0.48 + 0.6) * 0.6 + Math.sin(t * 0.91 + 2.4) * 0.4;
      const idleTilt = Math.sin(t * 0.53 + 0.9) * 0.7 + Math.sin(t * 0.97) * 0.3;

      // Combine cursor gaze + gentle idle gesture
      const rotY = current.x * 7.5 + idleHeadTurn * 3.8;
      const rotX = -current.y * 5.8 + idleHeadNod * 2.6 + idleBreath * 0.8;
      const rotZ = current.x * 1.6 + idleTilt * 1.35;

      // Subtle living frame float
      const frameFloatY = idleBreath * 3.5;

      if (frameRef.current) {
        frameRef.current.style.transform = `perspective(950px) translate3d(0, ${frameFloatY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      }

      // Inner portrait gesture motion: breathing chest lift + subtle micro head turn/tilt
      if (portraitLayerRef.current) {
        const innerX = Math.max(-6.5, Math.min(6.5, current.x * 4.2 + idleHeadTurn * 2.1));
        const innerY = Math.max(-5, Math.min(5, current.y * 3.2 + idleHeadNod * 1.6 - idleBreath * 1.8));
        const scale = 1.095 + idleBreath * 0.012 + (isHovered ? 0.016 : 0);
        portraitLayerRef.current.style.transform = `translate3d(${innerX.toFixed(2)}px, ${innerY.toFixed(2)}px, 0) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      }

      // Studio light tracking across cheekbones & face to emphasize subtle 3D gesture
      if (lightSweepRef.current) {
        const lightX = 50 + current.x * 28 + idleHeadTurn * 18;
        const lightY = 34 + current.y * 18 + idleHeadNod * 12;
        lightSweepRef.current.style.background = `radial-gradient(circle at ${lightX.toFixed(1)}% ${lightY.toFixed(1)}%, rgba(186, 230, 253, 0.2) 0%, rgba(129, 140, 248, 0.08) 28%, rgba(251, 191, 36, 0.04) 44%, transparent 66%)`;
      }

      // Specular highlight glides around the circular glass rim
      if (rimHighlightRef.current) {
        const angle = (t * 28 + current.x * 35) % 360;
        rimHighlightRef.current.style.transform = `rotate(${angle.toFixed(1)}deg)`;
      }

      // Subtle depth parallax on floating badges
      if (badgeOneRef.current) {
        const bx = current.x * 10 + idleHeadTurn * 2.2;
        const by = current.y * 8 + Math.sin(t * 1.15 + 1.1) * 3.5;
        badgeOneRef.current.style.transform = `translate3d(${bx.toFixed(2)}px, ${by.toFixed(2)}px, 24px)`;
      }
      if (badgeTwoRef.current) {
        const bx = -current.x * 8 - idleHeadTurn * 1.8;
        const by = -current.y * 6 + Math.sin(t * 1.05 + 2.8) * 3.2;
        badgeTwoRef.current.style.transform = `translate3d(${bx.toFixed(2)}px, ${by.toFixed(2)}px, 20px)`;
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      section?.removeEventListener("pointermove", handlePointerMove);
      section?.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [sectionRef]);

  return (
    <div className="relative group select-none">
      {/* 3D Orbital Universe Encircling the Hero Portrait */}
      <UniverseOrbit sectionRef={sectionRef}>
        {/* Pulsing Aurora Background Halo */}
        <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-cyan-500/55 via-indigo-500/50 to-amber-300/30 opacity-75 blur-xl group-hover:opacity-100 group-hover:blur-2xl transition duration-500 animate-portrait-halo pointer-events-none" />

        {/* Subtle Inner Celestial Rings */}
        <div className="absolute -inset-4 rounded-full border border-cyan-400/30 border-dashed animate-[spin_22s_linear_infinite] pointer-events-none" />
        <div className="absolute -inset-8 rounded-full border border-indigo-400/20 border-dotted animate-[spin_36s_linear_infinite_reverse] pointer-events-none" />

        {/* Orbiting Mini Sparkles around the frame */}
        <div className="absolute -inset-6 pointer-events-none animate-[spin_18s_linear_infinite]">
          <span className="absolute top-2 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-cyan-200 shadow-[0_0_12px_rgba(103,232,249,0.95)]" />
          <span className="absolute bottom-6 right-5 w-1.5 h-1.5 rounded-full bg-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
          <span className="absolute top-1/2 -left-1 w-1.5 h-1.5 rounded-full bg-violet-200 shadow-[0_0_10px_rgba(167,139,250,0.9)]" />
        </div>

        {/* Interactive 3D Virtual Portrait Frame */}
        <div
          ref={frameRef}
          className="relative will-change-transform"
          style={{ transformStyle: "preserve-3d" }}
        >
        {/* Rotating Specular Rim Glint */}
        <div
          ref={rimHighlightRef}
          className="absolute -inset-[3px] rounded-full pointer-events-none will-change-transform"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, rgba(165,243,252,0.95) 38deg, rgba(129,140,248,0.6) 65deg, transparent 120deg, transparent 215deg, rgba(253,230,138,0.75) 255deg, transparent 310deg)",
          }}
        />

        {/* Circular Portrait Viewport */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 md:w-80 md:h-80 rounded-full overflow-hidden border border-cyan-300/60 shadow-2xl shadow-cyan-500/30 bg-slate-900">
          {/* Moving Virtual Portrait Layer (Head Turn, Tilt & Breathing) */}
          <div
            ref={portraitLayerRef}
            className="w-full h-full will-change-transform"
            style={{ transformOrigin: "50% 62%" }}
          >
            {imgFailed ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-cyan-950/60 to-indigo-950 text-cyan-200">
                <span className="text-4xl font-black tracking-tight">SC</span>
                <span className="text-xs font-mono text-cyan-300/80 mt-1">Sneha Chauhan</span>
              </div>
            ) : (
              <img
                src={PORTRAIT_URL}
                alt="Sneha Chauhan - AI Content Creator"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center filter brightness-105 contrast-[1.06] saturate-[1.06] animate-portrait-gesture"
              />
            )}
          </div>

          {/* Dynamic Facial Rim Lighting Tracking Head Motion */}
          <div
            ref={lightSweepRef}
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none mix-blend-screen transition-opacity duration-300"
          />

          {/* Soft Periodic Virtual Sheen Wave */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none overflow-hidden rounded-full"
          >
            <div className="w-1/2 h-[180%] -top-[40%] -left-full absolute rotate-12 bg-gradient-to-r from-transparent via-cyan-100/18 to-transparent animate-virtual-sheen" />
          </div>

          {/* Subtle Inner Micro-Sparkles Glinting Inside Portrait Atmosphere */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            <span className="absolute top-[22%] left-[24%] w-1 h-1 rounded-full bg-cyan-100 animate-twinkle-soft" />
            <span className="absolute top-[30%] right-[20%] w-1.5 h-1.5 rounded-full bg-amber-100/90 animate-twinkle-soft [animation-delay:1.4s]" />
            <span className="absolute bottom-[32%] left-[18%] w-1 h-1 rounded-full bg-indigo-200/90 animate-twinkle-soft [animation-delay:2.6s]" />
            <span className="absolute bottom-[26%] right-[26%] w-1 h-1 rounded-full bg-white/85 animate-twinkle-soft [animation-delay:3.5s]" />
          </div>

          {/* Subtle Depth Vignette & Rim Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-cyan-400/10 pointer-events-none" />
          <div className="absolute inset-0 rounded-full shadow-[inset_0_0_28px_rgba(34,211,238,0.22)] pointer-events-none" />
        </div>
        </div>
      </UniverseOrbit>

      {/* Floating Badge 1: Verified AI Director */}
      <div
        ref={badgeOneRef}
        className="absolute -bottom-2 -right-2 z-30 bg-slate-900/90 backdrop-blur-md border border-cyan-500/40 rounded-2xl px-3.5 py-2 flex items-center gap-2 shadow-xl shadow-cyan-950/50 will-change-transform"
      >
        <Sparkles className="w-4 h-4 text-cyan-400" />
        <div className="flex flex-col text-left">
          <span className="text-[11px] font-bold text-white leading-tight">AI Studio Director</span>
          <span className="text-[9px] text-cyan-300 font-mono">100% GenAI Visuals</span>
        </div>
      </div>

      {/* Floating Badge 2: Prompt Master */}
      <div
        ref={badgeTwoRef}
        className="absolute top-4 -left-4 z-30 bg-slate-900/90 backdrop-blur-md border border-blue-500/40 rounded-2xl px-3.5 py-2 items-center gap-2 shadow-xl shadow-blue-950/50 hidden sm:flex will-change-transform"
      >
        <CheckCircle className="w-4 h-4 text-blue-400" />
        <div className="flex flex-col text-left">
          <span className="text-[11px] font-bold text-white leading-tight">Character Consistency</span>
          <span className="text-[9px] text-blue-300 font-mono">Runway / Veo / MJ v6</span>
        </div>
      </div>
    </div>
  );
};

// Interactive SDDC Recipe Slot Machine: pick or spin Corruption, Modifier, and Sampler
// (all 80 combinations are contract-valid in SDDC) and watch an illustrative 8-token
// denoising trajectory + live Hydra CLI command update in real time.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { P, withVizTheme } from "./vizTheme.js";

const FONT_MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
const FONT_SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const FONT_SERIF = "Georgia, 'Times New Roman', serif";

function rgba(hex, a) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// ─── Reel Definitions (all 5 × 4 × 4 = 80 combinations verified in SDDC) ───────
export const CORRUPTIONS = [
  {
    id: "masked",
    label: "Masked",
    tag: "absorbing · [M]",
    flag: "+experiment=mdlm",
    color: () => P.mdlm,
    desc: "[M] tokens hide identity completely until unmasked",
  },
  {
    id: "uniform",
    label: "Uniform",
    tag: "symmetric · flips",
    flag: "+experiment=uniform_posterior",
    color: () => P.duo,
    desc: "random token swaps look just like clean tokens",
  },
  {
    id: "gaussian",
    label: "Gaussian",
    tag: "continuous · ℝ^V",
    flag: "+experiment=flm_gaussian",
    color: () => P.accent,
    desc: "continuous noise gradually sharpens into token vectors",
  },
  {
    id: "hybrid",
    label: "Hybrid (M+G)",
    tag: "masked + Gaussian",
    flag: "+experiment=candi_hybrid",
    color: () => P.candi,
    desc: "[M] tokens still carry graded continuous signal",
  },
  {
    id: "simplex",
    label: "Simplex",
    tag: "Dirichlet · Δ^V",
    flag: "+experiment=simplex",
    color: () => P.orange2,
    desc: "soft probability distributions concentrate onto corners",
  },
];

export const MODIFIERS = [
  {
    id: "none",
    label: "None",
    tag: "full sequence",
    flag: "",
    color: () => P.muted,
    desc: "full-sequence denoising, fresh each step",
  },
  {
    id: "sc",
    label: "Self-Cond",
    tag: "feeds back belief",
    flag: "self_conditioning.enabled=true",
    color: () => P.accent2,
    desc: "feeds back previous expected embedding p̂E each step",
  },
  {
    id: "block",
    label: "Block",
    tag: "left → right blocks",
    flag: "block_diffusion.enabled=true",
    color: () => P.good,
    desc: "diffuses left-to-right blocks over a clean cached prefix",
  },
  {
    id: "sc_block",
    label: "SC + Block",
    tag: "both modifiers",
    flag: "self_conditioning.enabled=true block_diffusion.enabled=true",
    color: () => P.accent,
    desc: "block-causal prefix with per-step belief feedback inside each block",
  },
];

export const SAMPLERS = [
  {
    id: "composed",
    label: "Native",
    tag: "reverse step",
    flag: "inference/sampler=composed",
    color: () => P.muted,
    desc: "follows the process's own reverse transition along the schedule",
  },
  {
    id: "eb",
    label: "Entropy-Bounded",
    tag: "peel confident first",
    flag: "inference/sampler=parallel_entropy_bounded",
    color: () => P.accent2,
    desc: "commits low-entropy anchor positions first in waves",
  },
  {
    id: "churn",
    label: "Churn",
    tag: "re-noise & revise",
    flag: "inference/sampler=entropy_churn",
    color: () => P.mdlm,
    desc: "re-corrupts uncertain positions mid-trajectory so they can revise",
  },
  {
    id: "resample",
    label: "Forward Resample",
    tag: "predict → re-corrupt",
    flag: "inference/sampler=forward_resampling",
    color: () => P.duo,
    desc: "samples clean predictions and re-corrupts to the next noise level",
  },
];

// Curated first few lever pulls so readers immediately see maximally distinct physics
const CURATED_TOUR = [
  [1, 1, 2], // Uniform + Self-Cond + Churn
  [3, 2, 1], // Hybrid (M+G) + Block + Entropy-Bounded
  [2, 3, 3], // Gaussian + SC + Block + Forward Resample
  [4, 1, 0], // Simplex + Self-Cond + Native
  [0, 2, 2], // Masked + Block + Churn
];

// ─── Illustrative 8-token Denoising Simulation ────────────────────────────────
const TARGET_TOKENS = ["swap", "one", "part", "and", "hold", "the", "rest", "fixed"];
const DISTRACTORS = [
  ["lamp", "calm", "step", "snap"],
  ["six", "two", "any", "own"],
  ["jazz", "card", "path", "park"],
  ["but", "for", "nor", "add"],
  ["mint", "fold", "cold", "bold"],
  ["our", "its", "two", "tho"],
  ["clay", "west", "best", "nest"],
  ["door", "mixed", "clear", "sized"],
];
const STEPS = 20;
const BLOCK_MID = STEPS / 2;

// Deterministic pseudo-random helper in [0, 1)
function hash01(seed) {
  let x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Builds STEPS + 1 frames (0 = pure noise t=1.0, STEPS = clean t=0.0)
function buildTrajectory(corrId, modId, sampId) {
  const hasSC = modId === "sc" || modId === "sc_block";
  const hasBlock = modId === "block" || modId === "sc_block";
  const isEB = sampId === "eb";
  const isChurn = sampId === "churn";
  const isResample = sampId === "resample";
  const isPureContinuous = corrId === "gaussian" || corrId === "simplex";

  // Reveal order / step index (1..20) for each of the 8 tokens
  // Block mode: tokens 0..3 resolve in steps 1..10, tokens 4..7 resolve in steps 11..20
  // Full sequence: all 8 tokens resolve across steps 1..20
  let resolveSteps;
  if (hasBlock) {
    if (isEB) {
      // Confident anchors inside each block peel first
      resolveSteps = [3, 8, 6, 4, 14, 12, 16, 19];
    } else if (isChurn) {
      resolveSteps = [4, 8, 9, 5, 13, 12, 18, 19];
    } else {
      resolveSteps = [3, 6, 9, 7, 14, 12, 18, 16];
    }
  } else {
    if (isEB) {
      // Anchor words ("the", "and", "swap") peel early; harder content words follow
      resolveSteps = [6, 12, 10, 4, 16, 4, 14, 18];
    } else if (isChurn) {
      resolveSteps = [5, 9, 14, 4, 16, 6, 18, 15];
    } else if (isResample) {
      resolveSteps = [7, 12, 10, 5, 14, 8, 16, 18];
    } else {
      resolveSteps = [8, 14, 6, 12, 16, 4, 18, 10];
    }
  }

  // Churn revisits: token indices that temporarily get a wrong/tentative state,
  // then stay visibly re-masked/re-noised over [churnStart..churnEnd] before revising
  const churnEvents = isChurn
    ? (hasBlock
      ? {
          1: { tentativeAt: 3, churnStart: 5, churnEnd: 6, fixAt: 8 },
          2: { tentativeAt: 4, churnStart: 7, churnEnd: 8, fixAt: 9 },
          6: { tentativeAt: 13, churnStart: 15, churnEnd: 16, fixAt: 18 },
          7: { tentativeAt: 14, churnStart: 17, churnEnd: 18, fixAt: 19 },
        }
      : {
          2: { tentativeAt: 5, churnStart: 9, churnEnd: 11, fixAt: 14 },
          4: { tentativeAt: 7, churnStart: 11, churnEnd: 13, fixAt: 16 },
          6: { tentativeAt: 10, churnStart: 14, churnEnd: 16, fixAt: 18 },
        })
    : {};

  const frames = [];
  for (let step = 0; step <= STEPS; step++) {
    const tGlobal = Math.max(0, 1 - step / STEPS);
    const tokens = TARGET_TOKENS.map((word, i) => {
      const inBlock2 = i >= 4;
      const blockStart = hasBlock ? (inBlock2 ? BLOCK_MID : 0) : 0;
      const blockEnd = hasBlock ? (inBlock2 ? STEPS : BLOCK_MID) : STEPS;
      const waiting = hasBlock && inBlock2 && step <= BLOCK_MID;
      const prefixCached = hasBlock && !inBlock2 && step > BLOCK_MID;

      // Local normalized progress in [0, 1] inside this token's active block
      const localSpan = blockEnd - blockStart;
      const localStep = Math.max(0, Math.min(localSpan, step - blockStart));
      const localFrac = localStep / localSpan;

      const rStep = resolveSteps[i];
      const churnEv = churnEvents[i];

      let locked = false;
      let churned = false;
      let tentativeWrong = false;
      let newlyLocked = false;
      let progress = 0;

      if (waiting) {
        progress = 0;
        locked = false;
      } else if (prefixCached) {
        progress = 1;
        locked = true;
      } else if (step === STEPS || (hasBlock && !inBlock2 && step === BLOCK_MID)) {
        progress = 1;
        locked = true;
        newlyLocked = isPureContinuous ? false : (step === rStep || (churnEv && step === churnEv.fixAt));
      } else if (isPureContinuous && !isEB) {
        // Pure continuous methods denoise all active positions jointly together along t -> 0
        const jitter = (hash01(i * 17 + 3) - 0.5) * 0.14;
        const base = Math.max(0, Math.min(0.95, Math.pow(localFrac, hasSC ? 0.82 : 1.05) + jitter * Math.sin(localFrac * Math.PI)));
        if (churnEv && step >= churnEv.churnStart && step <= churnEv.churnEnd) {
          churned = true;
          progress = Math.max(0.22, base - 0.28);
        } else if (churnEv && step >= churnEv.tentativeAt && step < churnEv.churnStart) {
          tentativeWrong = true;
          progress = Math.max(0.35, base - 0.1);
        } else {
          progress = base;
        }
        locked = false;
      } else if (churnEv) {
        if (step >= churnEv.fixAt) {
          locked = true;
          progress = 1;
          newlyLocked = step === churnEv.fixAt;
        } else if (step >= churnEv.churnStart && step <= churnEv.churnEnd) {
          locked = false;
          churned = true;
          progress = 0.28;
        } else if (step >= churnEv.tentativeAt && step < churnEv.churnStart) {
          locked = false;
          tentativeWrong = true;
          progress = 0.68;
        } else {
          progress = Math.min(0.45, localFrac * 0.7);
        }
      } else {
        if (step >= rStep) {
          locked = true;
          progress = 1;
          newlyLocked = step === rStep;
        } else {
          const stepsLeft = Math.max(1, rStep - blockStart);
          const raw = Math.max(0, (step - blockStart) / stepsLeft);
          // Self-conditioning builds graded belief faster ahead of hard commit
          progress = Math.min(0.88, Math.pow(raw, hasSC ? 0.78 : 1.12) * (hasSC ? 0.86 : 0.72));
        }
      }

      // Self-conditioning fed-back belief (starts at 0 on step 0 / start of block, rises smoothly)
      const belief = !hasSC || waiting
        ? 0
        : prefixCached
          ? 1
          : localStep === 0
            ? 0
            : locked
              ? 1
              : Math.min(0.92, Math.max(0.18, progress * 1.1 + 0.14));

      // Display word (for uniform, Gaussian preview, Hybrid continuous hint, Simplex top-1)
      let displayWord = word;
      if (waiting) {
        displayWord = corrId === "uniform" ? DISTRACTORS[i][0] : "[M]";
      } else if (tentativeWrong) {
        displayWord = DISTRACTORS[i][3]; // plausible near-miss word before churn fixes it
      } else if (!locked) {
        if (corrId === "uniform") {
          const pick = Math.floor(hash01(i * 19 + step * 7 + (isResample ? 11 : 0)) * 3);
          displayWord = progress > 0.65 && hasSC ? DISTRACTORS[i][3] : DISTRACTORS[i][pick];
        } else if (corrId === "gaussian" || corrId === "hybrid" || corrId === "simplex") {
          displayWord = progress > 0.42 ? word : DISTRACTORS[i][Math.floor(hash01(i * 13 + step * 5) * 3)];
        } else {
          displayWord = "[M]";
        }
      }

      // Continuous signal bars (Gaussian / Hybrid) — 5 bars; peak settles on center bar as progress -> 1
      const wave = [0, 1, 2, 3, 4].map((b) => {
        if (waiting) return 0.25 + hash01(i * 31 + b * 7) * 0.35;
        const cleanShape = b === 2 ? 0.95 : (b === 1 || b === 3 ? 0.22 : 0.08);
        const noise = 0.15 + hash01(i * 41 + step * 17 + b * 13) * 0.8;
        const mix = locked ? 1 : Math.pow(progress, 1.15);
        return noise * (1 - mix) + cleanShape * mix;
      });

      // Simplex 3-candidate probabilities (sum to 1)
      let bars;
      if (waiting || (localStep === 0 && !locked)) {
        bars = [0.35, 0.33, 0.32];
      } else if (locked) {
        bars = [0.96, 0.025, 0.015];
      } else if (churned) {
        bars = [0.38, 0.34, 0.28];
      } else {
        const p1 = 0.36 + progress * 0.52;
        const rem = 1 - p1;
        const split = 0.45 + hash01(i * 23 + step * 11) * 0.25;
        bars = [p1, rem * split, rem * (1 - split)];
      }

      // Entropy badge for Entropy-Bounded sampler
      const entropy = waiting ? 1 : locked ? 0.04 : Math.max(0.12, 1 - progress * 0.88);

      return {
        index: i,
        target: word,
        displayWord,
        progress,
        locked,
        newlyLocked,
        churned,
        tentativeWrong,
        waiting,
        prefixCached,
        belief,
        wave,
        bars,
        entropy,
      };
    });

    // Determine step event tag for telemetry pill
    const anyChurned = tokens.some((tk) => tk.churned);
    const anyNewlyLocked = tokens.some((tk) => tk.newlyLocked);
    let phaseLabel = "clean sample";
    if (step === 0) {
      phaseLabel = hasBlock ? "block 1 initialized from prior" : "initialized from prior";
    } else if (step < STEPS) {
      if (anyChurned) {
        phaseLabel = (corrId === "masked" || corrId === "hybrid")
          ? "churn: remasking uncertain tokens"
          : "churn: re-noising uncertain tokens";
      } else if (isResample) phaseLabel = "predict x̂₀ → forward re-corrupt";
      else if (isEB && anyNewlyLocked) phaseLabel = "entropy-bounded: peeling lowest-H tokens";
      else if (hasBlock && step === BLOCK_MID) phaseLabel = "block 1 locked → caching clean prefix";
      else if (hasBlock && step === BLOCK_MID + 1) phaseLabel = "block 2 active · attending to block 1";
      else if (hasSC) phaseLabel = "denoising with fed-back belief p̂E";
      else phaseLabel = "reverse transition step";
    }

    frames.push({ step, tGlobal, tokens, phaseLabel, anyChurned });
  }
  return frames;
}

// ─── Reel Drum Subcomponent ───────────────────────────────────────────────────
function ReelColumn({
  kicker,
  items,
  floatPos,
  locked,
  justLocked,
  onToggleLock,
  onStepItem,
  disabled,
  compact,
}) {
  const n = items.length;
  const wrapped = ((floatPos % n) + n) % n;
  const baseIdx = Math.floor(wrapped);
  const frac = wrapped - baseIdx;
  const centerIdx = Math.round(wrapped) % n;
  const activeItem = items[centerIdx];
  const accentColor = activeItem.color();

  // Render 5 slots around baseIdx: -2, -1, 0, +1, +2 for seamless cylindrical scroll
  const rowH = compact ? 52 : 58;
  const winH = compact ? 116 : 132;
  const slots = [-2, -1, 0, 1, 2];

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      minWidth: 0,
      flex: 1,
    }}>
      {/* Column Header + Lock Pin */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 4px 7px",
        gap: 4,
      }}>
        <span style={{
          fontFamily: FONT_MONO,
          fontSize: 10,
          letterSpacing: "0.11em",
          textTransform: "uppercase",
          color: P.muted,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}>
          {kicker}
        </span>
        <button
          type="button"
          onClick={onToggleLock}
          title={locked ? `Unlock ${kicker} reel` : `Hold ${kicker} fixed when pulling lever`}
          aria-label={locked ? `Unlock ${kicker}` : `Lock ${kicker}`}
          aria-pressed={locked}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 3,
            border: `1px solid ${locked ? rgba(P.accent2, 0.55) : P.line2}`,
            background: locked ? rgba(P.accent2, 0.14) : "transparent",
            color: locked ? P.accent2 : P.dim2,
            borderRadius: 999,
            padding: "2px 7px",
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            cursor: "pointer",
            transition: "all 180ms ease",
          }}
        >
          <svg width="9" height="10" viewBox="0 0 10 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            {locked ? (
              <>
                <rect x="1.5" y="5.2" width="7" height="5.5" rx="1.2" />
                <path d="M3 5.2V3.5a2 2 0 0 1 4 0v1.7" />
              </>
            ) : (
              <>
                <rect x="1.5" y="5.2" width="7" height="5.5" rx="1.2" />
                <path d="M3 5.2V3.5a2 2 0 0 1 3.8-.8" />
              </>
            )}
          </svg>
          <span>{locked ? "fixed" : "hold"}</span>
        </button>
      </div>

      {/* Cylindrical Drum Window */}
      <button
        type="button"
        onClick={onStepItem}
        disabled={disabled}
        title={`Click to swap ${kicker.toLowerCase()} while holding the rest fixed`}
        style={{
          position: "relative",
          height: winH,
          width: "100%",
          overflow: "hidden",
          borderRadius: 11,
          border: `1px solid ${justLocked ? accentColor : locked ? rgba(P.accent2, 0.45) : P.line2}`,
          background: P.inset,
          boxShadow: justLocked
            ? `0 0 0 2px ${rgba(accentColor, 0.28)}, inset 0 10px 18px ${rgba(P.bg, 0.85)}, inset 0 -10px 18px ${rgba(P.bg, 0.85)}`
            : `inset 0 12px 20px ${rgba(P.bg, 0.82)}, inset 0 -12px 20px ${rgba(P.bg, 0.82)}`,
          cursor: disabled ? "default" : "pointer",
          padding: 0,
          textAlign: "center",
          transition: "border-color 220ms ease, box-shadow 260ms ease",
        }}
      >
        {/* Center selection band */}
        <div style={{
          position: "absolute",
          left: 5,
          right: 5,
          top: "50%",
          height: rowH,
          transform: "translateY(-50%)",
          borderRadius: 7,
          background: rgba(accentColor, 0.11),
          border: `1px solid ${rgba(accentColor, 0.34)}`,
          pointerEvents: "none",
          transition: "background 220ms ease, border-color 220ms ease",
        }} />

        {/* Scrolling items */}
        {slots.map((offset) => {
          const idx = ((baseIdx + offset) % n + n) % n;
          const item = items[idx];
          const delta = offset - frac; // 0 = dead center
          const dist = Math.abs(delta);
          const yPx = delta * rowH;
          const opacity = Math.max(0, 1 - dist * 0.58);
          const scale = Math.max(0.84, 1 - dist * 0.11);
          const isCenter = dist < 0.35;
          const itemCol = item.color();

          return (
            <div
              key={`${offset}-${idx}`}
              style={{
                position: "absolute",
                left: 8,
                right: 8,
                top: "50%",
                height: rowH,
                marginTop: -rowH / 2,
                transform: `translate3d(0, ${yPx.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`,
                opacity,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                pointerEvents: "none",
                willChange: "transform, opacity",
              }}
            >
              <div style={{
                fontFamily: FONT_SANS,
                fontWeight: isCenter ? 680 : 500,
                fontSize: compact ? 14 : 15,
                lineHeight: 1.2,
                color: isCenter ? itemCol : P.muted,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "100%",
              }}>
                {item.label}
              </div>
              <div style={{
                fontFamily: FONT_MONO,
                fontSize: 10,
                lineHeight: 1.3,
                color: isCenter ? P.muted : P.dim,
                marginTop: 2,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "100%",
              }}>
                {item.tag}
              </div>
            </div>
          );
        })}

        {/* Top & bottom cylindrical vignette */}
        <div style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: `linear-gradient(to bottom, ${rgba(P.inset, 0.78)} 0%, ${rgba(P.inset, 0)} 26%, ${rgba(P.inset, 0)} 74%, ${rgba(P.inset, 0.78)} 100%)`,
        }} />
      </button>
    </div>
  );
}

// ─── Mechanical Lever SVG ─────────────────────────────────────────────────────
function MechanicalLever({ pullAmt, onPull, spinning }) {
  // pullAmt in [0, 1]: 0 = resting at top, 1 = pulled fully down
  const pivotX = 16;
  const pivotY = 82;
  const knobY = 24 + pullAmt * 102;
  const knobX = 36 + Math.sin(pullAmt * Math.PI) * 7;
  const glow = spinning ? 0.45 : 0.22;

  return (
    <button
      type="button"
      onClick={onPull}
      aria-label="Pull lever to spin recipe"
      title="Pull lever to spin unlocked reels (or press Space)"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "transparent",
        border: 0,
        padding: "16px 2px 0 6px",
        cursor: "pointer",
        flexShrink: 0,
        userSelect: "none",
      }}
    >
      <svg width="58" height="148" viewBox="0 0 58 148" style={{ overflow: "visible", display: "block" }}>
        <defs>
          <radialGradient id="sddc-knob" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#fff4d6" />
            <stop offset="38%" stopColor={P.accent2} />
            <stop offset="100%" stopColor={P.orange2} />
          </radialGradient>
          <linearGradient id="sddc-shaft" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={P.dim} />
            <stop offset="50%" stopColor={P.text} />
            <stop offset="100%" stopColor={P.dim} />
          </linearGradient>
        </defs>

        {/* Mounting housing on chassis side */}
        <rect x="2" y="50" width="22" height="64" rx="7" fill={P.panel} stroke={P.line2} strokeWidth="1.2" />
        {/* Recessed track slot */}
        <rect x="12" y="59" width="6" height="46" rx="3" fill={P.inset} stroke={P.line} strokeWidth="1" />

        {/* Pivot joint */}
        <circle cx={pivotX} cy={pivotY} r="7.5" fill={P.line2} stroke={P.dim} strokeWidth="1.2" />
        <circle cx={pivotX} cy={pivotY} r="3" fill={P.muted} />

        {/* Curved lever arm */}
        <path
          d={`M ${pivotX} ${pivotY} Q ${knobX - 4} ${(pivotY + knobY) * 0.5} ${knobX} ${knobY}`}
          fill="none"
          stroke="url(#sddc-shaft)"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Soft glow ring around knob */}
        <circle cx={knobX} cy={knobY} r="18" fill={rgba(P.accent2, glow)} />

        {/* Tactile gold knob */}
        <circle
          cx={knobX}
          cy={knobY}
          r="13.5"
          fill="url(#sddc-knob)"
          stroke={rgba("#ffffff", 0.35)}
          strokeWidth="1"
        />
        {/* Specular glint */}
        <ellipse cx={knobX - 4} cy={knobY - 4.5} rx="3.4" ry="2.2" fill={rgba("#ffffff", 0.55)} transform={`rotate(-25 ${knobX - 4} ${knobY - 4.5})`} />
      </svg>
      <span style={{
        marginTop: -6,
        fontFamily: FONT_MONO,
        fontSize: 9.5,
        letterSpacing: "0.14em",
        color: spinning ? P.accent2 : P.muted,
        fontWeight: 600,
      }}>
        {spinning ? "SPIN" : "PULL"}
      </span>
    </button>
  );
}

// ─── Token Chip Renderer (visually distinct per corruption/modifier/sampler) ──
function TokenChip({ tk, corrId, hasSC, isEB, corrColor }) {
  const isMasked = corrId === "masked";
  const isUniform = corrId === "uniform";
  const isGaussian = corrId === "gaussian";
  const isHybrid = corrId === "hybrid";
  const isSimplex = corrId === "simplex";
  const isPureContinuous = isGaussian || isSimplex;

  const showMaskGlyph = isMasked && !tk.locked && !tk.tentativeWrong;
  const showHybridMaskBadge = isHybrid && !tk.locked && !tk.tentativeWrong && !tk.waiting;

  let borderCol = P.line2;
  let bgCol = P.inset;
  let borderStyle = "solid";

  if (isPureContinuous) {
    // Pure continuous methods denoise positions jointly in one shared field — no per-token boxes
    borderCol = "transparent";
    bgCol = tk.churned ? rgba(P.accent2, 0.12) : "transparent";
    borderStyle = "solid";
  } else if (tk.waiting) {
    borderCol = P.line;
    bgCol = rgba(P.inset, 0.55);
    borderStyle = "dashed";
  } else if (tk.churned) {
    borderCol = P.accent2;
    bgCol = rgba(P.accent2, 0.16);
    borderStyle = "dashed";
  } else if (tk.prefixCached) {
    borderCol = rgba(P.good, 0.45);
    bgCol = rgba(P.good, 0.08);
  } else if (tk.newlyLocked) {
    borderCol = corrColor;
    bgCol = rgba(corrColor, 0.18);
  } else if (tk.locked || ((isMasked || isHybrid) && tk.tentativeWrong)) {
    borderCol = rgba(corrColor, 0.45);
    bgCol = rgba(corrColor, 0.09);
  } else if (isMasked) {
    borderCol = rgba(P.mdlm, 0.4);
    bgCol = rgba(P.mdlm, 0.06);
    borderStyle = "dashed";
  } else if (isUniform) {
    borderCol = rgba(P.duo, 0.45);
    bgCol = rgba(P.duo, 0.09);
  } else if (isHybrid) {
    borderCol = rgba(P.candi, 0.42);
    bgCol = rgba(P.candi, 0.07);
    borderStyle = "dashed";
  }

  // Blur / opacity for continuous methods while noisy
  const blurPx = (isGaussian && !tk.locked && !tk.waiting)
    ? Math.max(0, (1 - tk.progress) * 3.4)
    : (isHybrid && !tk.locked && !tk.tentativeWrong && !tk.waiting)
      ? Math.max(0, (1 - tk.progress) * 1.9)
      : 0;

  const textOpacity = tk.waiting
    ? 0.28
    : tk.locked || ((isMasked || isHybrid) && tk.tentativeWrong)
      ? 1
      : isGaussian
        ? 0.25 + tk.progress * 0.72
        : isHybrid
          ? 0.28 + tk.progress * 0.65
          : isSimplex
            ? 0.38 + tk.progress * 0.58
            : isUniform
              ? 0.88
              : 0.78;

  return (
    <div style={{
      position: "relative",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      height: 58,
      borderRadius: 9,
      borderWidth: isPureContinuous ? 0 : 1,
      borderStyle,
      borderColor: borderCol,
      background: bgCol,
      overflow: "hidden",
      boxShadow: isPureContinuous
        ? "none"
        : tk.newlyLocked
          ? `0 0 0 2px ${rgba(corrColor, 0.26)}`
          : tk.churned
            ? `0 0 0 2px ${rgba(P.accent2, 0.3)}`
            : "none",
      transition: "border-color 220ms ease, background-color 220ms ease, box-shadow 220ms ease",
      padding: "4px 4px 6px",
    }}>
      {/* Top-right micro badge: [M] on Hybrid, "revise" on Churn, or entropy dot on EB */}
      {showHybridMaskBadge && (
        <span style={{
          position: "absolute",
          top: 3,
          right: 4,
          fontFamily: FONT_MONO,
          fontSize: 8.5,
          lineHeight: 1,
          padding: "1px 3px",
          borderRadius: 3,
          color: P.mdlm,
          background: rgba(P.mdlm, 0.14),
        }}>[M]</span>
      )}
      {tk.churned && (
        <span style={{
          position: "absolute",
          top: 2,
          right: 3,
          fontFamily: FONT_MONO,
          fontSize: 8,
          lineHeight: 1,
          padding: "1px 3px",
          borderRadius: 3,
          color: P.accent2,
          background: rgba(P.accent2, 0.18),
        }}>↻</span>
      )}
      {isEB && !tk.waiting && !tk.locked && !showHybridMaskBadge && !tk.churned && (
        <span style={{
          position: "absolute",
          top: 3,
          right: 4,
          fontFamily: FONT_MONO,
          fontSize: 8,
          lineHeight: 1,
          color: P.dim2,
        }}>H{(tk.entropy * 2.4).toFixed(1)}</span>
      )}

      {/* Gaussian / Hybrid background continuous signal bars */}
      {(isGaussian || (isHybrid && !tk.locked && !tk.tentativeWrong)) && !tk.waiting && (
        <div style={{
          position: "absolute",
          inset: "auto 6px 6px 6px",
          height: 14,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 2,
          opacity: tk.locked ? 0.22 : 0.65,
          pointerEvents: "none",
        }}>
          {tk.wave.map((v, bi) => (
            <div
              key={bi}
              style={{
                flex: 1,
                height: `${Math.round(v * 100)}%`,
                borderRadius: 1.5,
                background: bi === 2 ? corrColor : rgba(corrColor, 0.45),
                transition: "height 220ms ease",
              }}
            />
          ))}
        </div>
      )}

      {/* Simplex 3-candidate probability bars */}
      {isSimplex && !tk.waiting && (
        <div style={{
          position: "absolute",
          inset: "auto 7px 6px 7px",
          height: 11,
          display: "flex",
          alignItems: "flex-end",
          gap: 3,
          pointerEvents: "none",
        }}>
          {tk.bars.map((p, bi) => (
            <div
              key={bi}
              style={{
                flex: 1,
                height: `${Math.max(14, Math.round(p * 100))}%`,
                borderRadius: 1.5,
                background: bi === 0 ? P.orange2 : rgba(P.muted, 0.38),
                transition: "height 220ms ease",
              }}
            />
          ))}
        </div>
      )}

      {/* Main Token Text */}
      <span style={{
        position: "relative",
        zIndex: 1,
        fontFamily: showMaskGlyph || tk.waiting ? FONT_MONO : FONT_SANS,
        fontWeight: tk.locked ? 640 : 500,
        fontSize: showMaskGlyph ? 12.5 : 14.5,
        letterSpacing: showMaskGlyph ? "0.04em" : "-0.01em",
        color: tk.waiting
          ? P.dim
          : tk.churned
            ? P.accent2
            : showMaskGlyph
              ? P.mdlm
              : tk.locked || ((isMasked || isHybrid) && tk.tentativeWrong)
                ? P.text
                : isUniform
                  ? P.duo
                  : corrColor,
        opacity: textOpacity,
        filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(1)}px)` : "none",
        transform: (isGaussian || isSimplex || (isHybrid && !tk.locked && !tk.tentativeWrong)) && !tk.waiting ? "translateY(-5px)" : "none",
        transition: "color 200ms ease, opacity 220ms ease, filter 220ms ease, transform 220ms ease",
        userSelect: "none",
      }}>
        {tk.waiting ? "···" : showMaskGlyph ? "[M]" : tk.displayWord}
      </span>

      {/* Self-Conditioning graded belief bar along bottom edge */}
      {hasSC && !tk.waiting && (
        <div style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          background: rgba(P.line, 0.5),
        }}>
          <div style={{
            height: "100%",
            width: `${Math.round(tk.belief * 100)}%`,
            background: P.accent2,
            transition: "width 240ms ease",
          }} />
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
function RecipeSlotMachineInner({
  compact = false,
  captureMode: captureProp = false,
  exposeApi = false,
  initialRecipe = [0, 0, 1], // Masked + None + Entropy-Bounded
  autoPlayInitial = true,
}) {
  const [captureMode, setCaptureMode] = useState(captureProp);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const qs = new URLSearchParams(window.location.search);
    if (qs.get("capture") === "1") setCaptureMode(true);
  }, []);
  const [indices, setIndices] = useState(initialRecipe);
  const [reelPos, setReelPos] = useState(initialRecipe);
  const [locks, setLocks] = useState([false, false, false]);
  const [justLocked, setJustLocked] = useState([false, false, false]);
  const [spinning, setSpinning] = useState(false);
  const [pullAmt, setPullAmt] = useState(0);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const [changedAxis, setChangedAxis] = useState(-1);

  const tourIdxRef = useRef(0);
  const spinRafRef = useRef(null);
  const playTimerRef = useRef(null);
  const playDelayRef = useRef(null);
  const reelPosRef = useRef(initialRecipe);
  const indicesRef = useRef(initialRecipe);
  const locksRef = useRef([false, false, false]);
  const spinningRef = useRef(false);

  reelPosRef.current = reelPos;
  indicesRef.current = indices;
  locksRef.current = locks;
  spinningRef.current = spinning;

  const corr = CORRUPTIONS[indices[0]];
  const mod = MODIFIERS[indices[1]];
  const samp = SAMPLERS[indices[2]];
  const hasSC = mod.id === "sc" || mod.id === "sc_block";
  const hasBlock = mod.id === "block" || mod.id === "sc_block";
  const isPureContinuous = corr.id === "gaussian" || corr.id === "simplex";

  const frames = useMemo(
    () => buildTrajectory(corr.id, mod.id, samp.id),
    [corr.id, mod.id, samp.id]
  );
  const clampedStep = Math.min(STEPS, Math.max(0, step));
  const stepInt = Math.floor(clampedStep);
  const currentFrame = useMemo(() => {
    const s0 = Math.floor(clampedStep);
    const s1 = Math.min(STEPS, s0 + 1);
    const u = clampedStep - s0;
    const f0 = frames[s0];
    if (u < 1e-4 || s0 === s1) return f0;
    const f1 = frames[s1];
    const lerp = (a, b) => a + (b - a) * u;
    return {
      ...f0,
      tGlobal: Math.max(0, 1 - clampedStep / STEPS),
      tokens: f0.tokens.map((t0, i) => {
        const t1 = f1.tokens[i];
        return {
          ...t0,
          progress: lerp(t0.progress, t1.progress),
          belief: lerp(t0.belief, t1.belief),
          entropy: lerp(t0.entropy, t1.entropy),
          wave: t0.wave.map((v, bi) => lerp(v, t1.wave[bi])),
          bars: t0.bars.map((v, bi) => lerp(v, t1.bars[bi])),
        };
      }),
    };
  }, [frames, clampedStep]);

  const cliParts = useMemo(() => {
    const parts = [
      { text: "uv run python main.py", color: P.muted, axis: -1 },
      { text: corr.flag, color: corr.color(), axis: 0 },
    ];
    if (mod.flag) {
      for (const tok of mod.flag.split(" ")) {
        parts.push({ text: tok, color: mod.color(), axis: 1 });
      }
    }
    parts.push({ text: samp.flag, color: samp.color(), axis: 2 });
    return parts;
  }, [corr, mod, samp]);

  const fullCliText = cliParts.map((p) => p.text).join(" ");

  const stopPlayback = useCallback(() => {
    if (playDelayRef.current) {
      clearTimeout(playDelayRef.current);
      playDelayRef.current = null;
    }
    if (playTimerRef.current) {
      cancelAnimationFrame(playTimerRef.current);
      playTimerRef.current = null;
    }
  }, []);

  const startPlayback = useCallback((stepMs = 220, initialPauseMs = 220) => {
    stopPlayback();
    setStep(0);
    const totalMs = stepMs * STEPS;
    const begin = () => {
      const t0 = performance.now();
      const loop = (now) => {
        const frac = Math.min(1, (now - t0) / totalMs);
        setStep(frac * STEPS);
        if (frac < 1) {
          playTimerRef.current = requestAnimationFrame(loop);
        } else {
          playTimerRef.current = null;
        }
      };
      playTimerRef.current = requestAnimationFrame(loop);
    };
    if (initialPauseMs > 0) {
      playDelayRef.current = setTimeout(begin, initialPauseMs);
    } else {
      begin();
    }
  }, [stopPlayback]);

  // Auto-play initial trajectory on mount
  useEffect(() => {
    if (!autoPlayInitial) {
      setStep(STEPS);
      return;
    }
    const t = setTimeout(() => startPlayback(220, 240), 260);
    return () => {
      clearTimeout(t);
      stopPlayback();
    };
  }, [autoPlayInitial, startPlayback, stopPlayback]);

  // Cleanup RAF on unmount
  useEffect(() => () => {
    if (spinRafRef.current) cancelAnimationFrame(spinRafRef.current);
    stopPlayback();
  }, [stopPlayback]);

  // Animate spin to target [cIdx, mIdx, sIdx]
  const spinToTargets = useCallback((targets, { quick = false, singleAxis = -1, stepMs = 220 } = {}) => {
    if (spinRafRef.current) cancelAnimationFrame(spinRafRef.current);
    stopPlayback();
    setStep(0);
    setSpinning(true);
    setJustLocked([false, false, false]);
    setChangedAxis(singleAxis);

    const starts = [...reelPosRef.current];
    const lengths = [CORRUPTIONS.length, MODIFIERS.length, SAMPLERS.length];
    const durations = quick
      ? [300, 300, 300]
      : [675, 975, 1275];

    const endPositions = targets.map((tIdx, r) => {
      const n = lengths[r];
      const curMod = ((starts[r] % n) + n) % n;
      let delta = (tIdx - curMod + n) % n;
      if (quick) {
        if (delta === 0 && singleAxis === r) delta = 1;
        return starts[r] + delta;
      }
      if (locksRef.current[r] && singleAxis === -1) {
        return starts[r];
      }
      const extraTurns = r === 0 ? 1 : r === 1 ? 2 : 3;
      return starts[r] + extraTurns * n + delta;
    });

    const maxDur = quick ? 300 : 1350;
    const t0 = performance.now();
    const lockedFlags = [false, false, false];

    const easeOutBack = (u) => {
      const c1 = 1.15;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
    };

    const tick = (now) => {
      const elapsed = now - t0;

      // Lever animation (only on full pull)
      if (!quick) {
        if (elapsed < 225) {
          const u = elapsed / 225;
          setPullAmt(1 - Math.pow(1 - u, 2));
        } else if (elapsed < 375) {
          setPullAmt(1);
        } else if (elapsed < 775) {
          const u = (elapsed - 375) / 400;
          setPullAmt(Math.max(0, 1 - easeOutBack(u)));
        } else {
          setPullAmt(0);
        }
      }

      const nextPos = [0, 1, 2].map((r) => {
        if (endPositions[r] === starts[r]) return starts[r];
        const dur = durations[r];
        if (elapsed >= dur) {
          if (!lockedFlags[r]) {
            lockedFlags[r] = true;
            setJustLocked((prev) => {
              const copy = [...prev];
              copy[r] = true;
              return copy;
            });
            setIndices((prev) => {
              const copy = [...prev];
              copy[r] = targets[r];
              return copy;
            });
          }
          return endPositions[r];
        }
        const u = Math.min(1, elapsed / dur);
        const eased = quick ? 1 - Math.pow(1 - u, 3) : easeOutBack(u);
        return starts[r] + (endPositions[r] - starts[r]) * eased;
      });

      setReelPos(nextPos);

      if (elapsed < maxDur) {
        spinRafRef.current = requestAnimationFrame(tick);
      } else {
        setReelPos(targets);
        setIndices(targets);
        setPullAmt(0);
        setSpinning(false);
        setTimeout(() => setJustLocked([false, false, false]), 420);
        startPlayback(stepMs);
      }
    };

    spinRafRef.current = requestAnimationFrame(tick);
  }, [startPlayback, stopPlayback]);

  // Pull lever action
  const handlePull = useCallback(() => {
    if (spinningRef.current) return;
    const cur = indicesRef.current;
    const lk = locksRef.current;
    const lengths = [CORRUPTIONS.length, MODIFIERS.length, SAMPLERS.length];

    // If all 3 locked, simply replay trajectory
    if (lk[0] && lk[1] && lk[2]) {
      startPlayback(220);
      return;
    }

    let next;
    if (!lk[0] && !lk[1] && !lk[2] && tourIdxRef.current < CURATED_TOUR.length) {
      next = CURATED_TOUR[tourIdxRef.current];
      tourIdxRef.current += 1;
    } else {
      next = cur.map((val, r) => {
        if (lk[r]) return val;
        const n = lengths[r];
        let cand = Math.floor(Math.random() * n);
        if (cand === val) cand = (val + 1 + Math.floor(Math.random() * (n - 1))) % n;
        return cand;
      });
    }
    spinToTargets(next, { quick: false, singleAxis: -1 });
  }, [spinToTargets, startPlayback]);

  // Single-reel click: swap one part and hold the rest fixed
  const handleStepReel = useCallback((reelIdx) => {
    if (spinningRef.current) return;
    const lengths = [CORRUPTIONS.length, MODIFIERS.length, SAMPLERS.length];
    const next = [...indicesRef.current];
    next[reelIdx] = (next[reelIdx] + 1) % lengths[reelIdx];
    spinToTargets(next, { quick: true, singleAxis: reelIdx });
  }, [spinToTargets]);

  const toggleLock = useCallback((reelIdx) => {
    setLocks((prev) => {
      const copy = [...prev];
      copy[reelIdx] = !copy[reelIdx];
      return copy;
    });
  }, []);

  const handleCopy = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(fullCliText).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  }, [fullCliText]);

  // Expose deterministic control handle for video/GIF capture
  useEffect(() => {
    if ((!captureMode && !exposeApi) || typeof window === "undefined") return;
    window.__recipeMachine = {
      pullTo: (cIdx, mIdx, sIdx, opts = {}) => {
        spinToTargets([cIdx, mIdx, sIdx], { quick: false, singleAxis: -1, ...opts });
      },
      swapOne: (reelIdx, targetVal, opts = {}) => {
        const next = [...indicesRef.current];
        next[reelIdx] = targetVal;
        spinToTargets(next, { quick: true, singleAxis: reelIdx, ...opts });
      },
      setRecipe: (cIdx, mIdx, sIdx, atStep = 0) => {
        stopPlayback();
        setIndices([cIdx, mIdx, sIdx]);
        setReelPos([cIdx, mIdx, sIdx]);
        setStep(atStep);
      },
      setStep: (s) => {
        stopPlayback();
        setStep(s);
      },
      setLocks: (l) => setLocks(l),
      play: (stepMs = 220) => startPlayback(stepMs),
      setFrameState: (s) => {
        if (spinRafRef.current) cancelAnimationFrame(spinRafRef.current);
        stopPlayback();
        if (s.indices !== undefined) setIndices(s.indices);
        if (s.reelPos !== undefined) setReelPos(s.reelPos);
        if (s.pullAmt !== undefined) setPullAmt(s.pullAmt);
        if (s.justLocked !== undefined) setJustLocked(s.justLocked);
        if (s.spinning !== undefined) setSpinning(s.spinning);
        if (s.step !== undefined) setStep(s.step);
        if (s.changedAxis !== undefined) setChangedAxis(s.changedAxis);
      },
    };
    return () => { delete window.__recipeMachine; };
  }, [captureMode, exposeApi, spinToTargets, startPlayback, stopPlayback]);

  const corrColor = corr.color();

  return (
    <figure
      aria-label="SDDC Modular Recipe Machine"
      style={{
        margin: captureMode ? 0 : "28px 0 34px",
        padding: compact ? "16px 18px 16px" : "20px 22px 18px",
        borderRadius: 16,
        border: `1px solid ${P.line2}`,
        background: `linear-gradient(180deg, ${rgba(P.panel, 0.82)} 0%, ${rgba(P.bg, 0.96)} 100%)`,
        boxShadow: `0 12px 32px ${rgba(P.bg, 0.45)}`,
        fontFamily: FONT_SANS,
        color: P.text,
      }}
    >
      <style>{`
        .sddc-sm-chassis { display: flex; align-items: stretch; gap: 4px; }
        .sddc-sm-reels { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
        .sddc-sm-tokens { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px; }
        .sddc-sm-tokens.is-block { grid-template-columns: repeat(4, minmax(0, 1fr)) 6px repeat(4, minmax(0, 1fr)); }
        .sddc-sm-block-div { align-self: stretch; width: 2px; margin: 4px auto; border-radius: 2px; }
        .sddc-sm-range {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 5px;
          border-radius: 99px;
          outline: none;
          cursor: pointer;
          margin: 0;
        }
        .sddc-sm-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: var(--thumb-col, #c29fef);
          border: 2px solid var(--thumb-ring, #121321);
          box-shadow: 0 0 0 1px var(--thumb-col, #c29fef);
          cursor: grab;
          transition: transform 140ms ease;
        }
        .sddc-sm-range::-webkit-slider-thumb:hover { transform: scale(1.16); }
        .sddc-sm-range::-webkit-slider-thumb:active { cursor: grabbing; transform: scale(1.22); }
        .sddc-sm-range::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: var(--thumb-col, #c29fef);
          border: 2px solid var(--thumb-ring, #121321);
          box-shadow: 0 0 0 1px var(--thumb-col, #c29fef);
          cursor: grab;
        }
        @media (max-width: 640px) {
          .sddc-sm-reels { gap: 6px; padding: 9px !important; }
          .sddc-sm-tokens, .sddc-sm-tokens.is-block { grid-template-columns: repeat(4, minmax(0, 1fr)); }
          .sddc-sm-block-div { display: none; }
        }
      `}</style>
      {/* Header Row */}
      <div style={{
        display: "flex",
        alignItems: "baseline",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "6px 16px",
        marginBottom: 14,
      }}>
        <div>
          <div style={{
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: P.accent,
            marginBottom: 3,
          }}>
            SDDC · Modular Recipe Machine
          </div>
          <div style={{
            fontFamily: FONT_SERIF,
            fontSize: compact ? 18 : 20,
            fontWeight: 400,
            color: P.text,
            lineHeight: 1.25,
          }}>
            Swap one component, hold the rest fixed
          </div>
        </div>
        {!captureMode && (
          <div style={{ fontSize: 12.5, color: P.muted }}>
            Pull the lever, or click any reel to cycle it alone
          </div>
        )}
      </div>

      {/* Machine Chassis + Side Lever */}
      <div className="sddc-sm-chassis">
        {/* 3-Reel Recessed Housing */}
        <div
          className="sddc-sm-reels"
          style={{
            padding: "12px 12px 13px",
            borderRadius: 13,
            border: `1px solid ${P.line}`,
            background: rgba(P.inset, 0.55),
            boxShadow: `inset 0 2px 10px ${rgba(P.bg, 0.65)}`,
          }}
        >
          <ReelColumn
            kicker="Corruption"
            items={CORRUPTIONS}
            floatPos={reelPos[0]}
            locked={locks[0]}
            justLocked={justLocked[0]}
            onToggleLock={() => toggleLock(0)}
            onStepItem={() => handleStepReel(0)}
            disabled={spinning}
            compact={compact}
          />
          <ReelColumn
            kicker="Modifier"
            items={MODIFIERS}
            floatPos={reelPos[1]}
            locked={locks[1]}
            justLocked={justLocked[1]}
            onToggleLock={() => toggleLock(1)}
            onStepItem={() => handleStepReel(1)}
            disabled={spinning}
            compact={compact}
          />
          <ReelColumn
            kicker="Sampler"
            items={SAMPLERS}
            floatPos={reelPos[2]}
            locked={locks[2]}
            justLocked={justLocked[2]}
            onToggleLock={() => toggleLock(2)}
            onStepItem={() => handleStepReel(2)}
            disabled={spinning}
            compact={compact}
          />
        </div>

        {/* Mechanical Lever */}
        <MechanicalLever pullAmt={pullAmt} onPull={handlePull} spinning={spinning} />
      </div>

      {/* Live Hydra CLI Strip */}
      <div style={{
        marginTop: 12,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        padding: "8px 12px",
        borderRadius: 9,
        border: `1px solid ${P.line}`,
        background: P.inset,
        ...(captureMode ? { minHeight: 54 } : {}),
      }}>
        <code style={{
          fontFamily: FONT_MONO,
          fontSize: compact ? 11.5 : 12,
          lineHeight: 1.5,
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          rowGap: 3,
          columnGap: 7,
        }}>
          <span style={{ color: P.dim }}>$</span>
          {cliParts.map((part, idx) => {
            const hi = changedAxis === part.axis && part.axis !== -1;
            return (
              <span
                key={idx}
                style={{
                  color: part.color,
                  background: hi ? rgba(part.color, 0.16) : "transparent",
                  padding: hi ? "1px 5px" : "1px 0",
                  borderRadius: 4,
                  whiteSpace: "nowrap",
                  transition: "background 300ms ease",
                }}
              >
                {part.text}
              </span>
            );
          })}
        </code>
        {!captureMode && (
          <button
            type="button"
            onClick={handleCopy}
            style={{
              flexShrink: 0,
              border: `1px solid ${P.line2}`,
              background: "transparent",
              color: copied ? P.good : P.muted,
              borderRadius: 6,
              padding: "3px 8px",
              fontFamily: FONT_MONO,
              fontSize: 10.5,
              cursor: "pointer",
            }}
          >
            {copied ? "copied" : "copy"}
          </button>
        )}
      </div>

      {/* Denoising Trajectory Payout Area */}
      <div style={{
        marginTop: 14,
        padding: "13px 14px 14px",
        borderRadius: 12,
        border: `1px solid ${P.line}`,
        background: rgba(P.inset, 0.72),
        ...(captureMode ? {
          minHeight: 158,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        } : {}),
      }}>
        {/* Trajectory Telemetry Bar with Inline Continuous Time Slider */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px 14px",
          marginBottom: 12,
        }}>
          <span style={{
            fontFamily: FONT_MONO,
            fontSize: 10,
            letterSpacing: "0.11em",
            textTransform: "uppercase",
            color: P.muted,
            whiteSpace: "nowrap",
          }}>
            Denoising trajectory
          </span>

          <div style={{
            flex: "1 1 220px",
            minWidth: 160,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}>
            <span style={{
              fontFamily: FONT_MONO,
              fontSize: 10,
              color: P.dim2,
              whiteSpace: "nowrap",
              fontVariantNumeric: "tabular-nums",
            }}>
              t=1
            </span>
            <input
              type="range"
              className="sddc-sm-range"
              min={0}
              max={STEPS}
              step={0.05}
              value={clampedStep}
              aria-label="Diffusion time"
              onChange={(e) => {
                stopPlayback();
                setStep(Number(e.target.value));
              }}
              style={{
                flex: 1,
                minWidth: 0,
                "--thumb-col": corrColor,
                "--thumb-ring": P.inset,
                background: `linear-gradient(to right, ${corrColor} 0%, ${corrColor} ${(clampedStep / STEPS) * 100}%, ${P.line2} ${(clampedStep / STEPS) * 100}%, ${P.line2} 100%)`,
              }}
            />
            <span style={{
              fontFamily: FONT_MONO,
              fontSize: 10,
              color: P.dim2,
              whiteSpace: "nowrap",
              fontVariantNumeric: "tabular-nums",
            }}>
              t=0
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: FONT_MONO, fontSize: 11, color: P.muted, fontVariantNumeric: "tabular-nums", minWidth: 54, textAlign: "right" }}>
              t = {currentFrame.tGlobal.toFixed(2)}
            </span>
            {!captureMode && (
              <button
                type="button"
                onClick={() => startPlayback(220)}
                disabled={spinning}
                style={{
                  border: `1px solid ${P.line2}`,
                  background: "transparent",
                  color: P.text,
                  borderRadius: 6,
                  padding: "2px 8px",
                  fontFamily: FONT_MONO,
                  fontSize: 10.5,
                  cursor: spinning ? "default" : "pointer",
                  opacity: spinning ? 0.5 : 1,
                }}
              >
                ↻ replay
              </button>
            )}
          </div>
        </div>

        {/* Self-Conditioning Feedback Ribbon */}
        {hasSC && (
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            marginBottom: 9,
            padding: "4px 10px",
            borderRadius: 7,
            background: rgba(P.accent2, step > 0 && !spinning ? 0.11 : 0.05),
            border: `1px solid ${rgba(P.accent2, step > 0 && !spinning ? 0.36 : 0.16)}`,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            color: P.accent2,
            transition: "all 220ms ease",
          }}>
            <span>↺ self-conditioning feedback: previous expected embedding p̂E fed into step {Math.min(STEPS, stepInt)}</span>
            <span style={{ opacity: 0.85, fontSize: 10 }}>bottom amber bar = belief</span>
          </div>
        )}

        {/* Block Diffusion Bracket Labels */}
        {hasBlock && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
            marginBottom: 6,
          }}>
            <div style={{
              fontFamily: FONT_MONO,
              fontSize: 10,
              color: stepInt > BLOCK_MID ? P.good : P.accent2,
              padding: "2px 8px",
              borderRadius: 5,
              background: rgba(stepInt > BLOCK_MID ? P.good : P.accent2, 0.1),
              border: `1px solid ${rgba(stepInt > BLOCK_MID ? P.good : P.accent2, 0.3)}`,
              display: "flex",
              justifyContent: "space-between",
            }}>
              <span>Block 1</span>
              <span>{stepInt > BLOCK_MID ? "✓ clean prefix (cached)" : stepInt === 0 ? "prior" : "active"}</span>
            </div>
            <div style={{
              fontFamily: FONT_MONO,
              fontSize: 10,
              color: stepInt <= BLOCK_MID ? P.dim : stepInt === STEPS ? P.good : P.accent2,
              padding: "2px 8px",
              borderRadius: 5,
              background: stepInt <= BLOCK_MID ? "transparent" : rgba(stepInt === STEPS ? P.good : P.accent2, 0.1),
              border: `1px ${stepInt <= BLOCK_MID ? "dashed" : "solid"} ${stepInt <= BLOCK_MID ? P.line2 : rgba(stepInt === STEPS ? P.good : P.accent2, 0.3)}`,
              display: "flex",
              justifyContent: "space-between",
            }}>
              <span>Block 2</span>
              <span>{stepInt <= BLOCK_MID ? "waiting on prefix" : stepInt === STEPS ? "✓ complete" : "active"}</span>
            </div>
          </div>
        )}

        {/* 8-Token Sequence Strip */}
        {isPureContinuous && hasBlock ? (
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 6px 1fr",
            gap: 6,
            opacity: spinning ? 0.32 : 1,
            transition: "opacity 220ms ease",
          }}>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: 4,
              padding: "2px 5px",
              borderRadius: 11,
              border: `1px solid ${stepInt > BLOCK_MID ? rgba(P.good, 0.42) : rgba(corrColor, 0.34)}`,
              background: stepInt > BLOCK_MID ? rgba(P.good, 0.06) : rgba(corrColor, 0.055),
              transition: "border-color 240ms ease, background-color 240ms ease",
            }}>
              {currentFrame.tokens.slice(0, 4).map((tk) => (
                <TokenChip
                  key={tk.index}
                  tk={tk}
                  corrId={corr.id}
                  hasSC={hasSC}
                  isEB={samp.id === "eb"}
                  corrColor={corrColor}
                />
              ))}
            </div>
            <div
              className="sddc-sm-block-div"
              style={{
                background: stepInt > BLOCK_MID ? rgba(P.good, 0.55) : P.line2,
              }}
            />
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: 4,
              padding: "2px 5px",
              borderRadius: 11,
              border: `1px ${stepInt <= BLOCK_MID ? "dashed" : "solid"} ${stepInt <= BLOCK_MID ? P.line : rgba(corrColor, stepInt === STEPS ? 0.48 : 0.34)}`,
              background: stepInt <= BLOCK_MID ? rgba(P.inset, 0.45) : rgba(corrColor, 0.055),
              transition: "border-color 240ms ease, background-color 240ms ease",
            }}>
              {currentFrame.tokens.slice(4, 8).map((tk) => (
                <TokenChip
                  key={tk.index}
                  tk={tk}
                  corrId={corr.id}
                  hasSC={hasSC}
                  isEB={samp.id === "eb"}
                  corrColor={corrColor}
                />
              ))}
            </div>
          </div>
        ) : (
          <div
            className={`sddc-sm-tokens${hasBlock ? " is-block" : ""}`}
            style={{
              opacity: spinning ? 0.32 : 1,
              transition: "opacity 220ms ease, border-color 240ms ease, background-color 240ms ease",
              ...(isPureContinuous ? {
                padding: "2px 6px",
                borderRadius: 11,
                border: `1px solid ${rgba(corrColor, step === STEPS ? 0.48 : 0.32)}`,
                background: rgba(corrColor, 0.055),
              } : {}),
            }}
          >
            {currentFrame.tokens.slice(0, 4).map((tk) => (
              <TokenChip
                key={tk.index}
                tk={tk}
                corrId={corr.id}
                hasSC={hasSC}
                isEB={samp.id === "eb"}
                corrColor={corrColor}
              />
            ))}
            {hasBlock && (
              <div
                className="sddc-sm-block-div"
                style={{
                  background: stepInt > BLOCK_MID ? rgba(P.good, 0.55) : P.line2,
                }}
              />
            )}
            {currentFrame.tokens.slice(4, 8).map((tk) => (
              <TokenChip
                key={tk.index}
                tk={tk}
                corrId={corr.id}
                hasSC={hasSC}
                isEB={samp.id === "eb"}
                corrColor={corrColor}
              />
            ))}
          </div>
        )}
      </div>

      {/* Concise Dynamic Caption */}
      {!captureMode && (
        <figcaption style={{
          marginTop: 10,
          fontSize: 12.5,
          lineHeight: 1.5,
          color: P.muted,
        }}>
          <strong style={{ color: corrColor }}>{corr.label}</strong> ({corr.desc}) ·{" "}
          <strong style={{ color: mod.color() }}>{mod.label}</strong> ({mod.desc}) ·{" "}
          <strong style={{ color: samp.color() }}>{samp.label}</strong> ({samp.desc}).{" "}
          <span style={{ color: P.dim2 }}>Illustrative trajectory; all 80 reel combinations are valid SDDC configs.</span>
        </figcaption>
      )}
    </figure>
  );
}

export const RecipeSlotMachine = withVizTheme(RecipeSlotMachineInner);
export default RecipeSlotMachine;

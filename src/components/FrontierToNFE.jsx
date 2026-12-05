import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { P, withVizTheme } from "./vizTheme.js";

// ─── Real data ────────────────────────────────────────────────────────────────
const MDLM_DATA = {
  8: { 1:{perplexity:842.296,entropy:5.8859}, 0.975:{perplexity:623.459,entropy:5.7639}, 0.95:{perplexity:436.746,entropy:5.6249}, 0.925:{perplexity:306.419,entropy:5.4803}, 0.9:{perplexity:230.761,entropy:5.3353}, 0.875:{perplexity:169.612,entropy:5.1625}, 0.85:{perplexity:131.659,entropy:4.9901}, 0.825:{perplexity:98.428,entropy:4.7603}, 0.8:{perplexity:73.094,entropy:4.5160}, 0.775:{perplexity:58.439,entropy:4.2582}, 0.75:{perplexity:43.964,entropy:3.9802}, 0.725:{perplexity:32.765,entropy:3.6799}, 0.7:{perplexity:25.538,entropy:3.3605}, 0.675:{perplexity:19.904,entropy:3.1372}, 0.65:{perplexity:16.150,entropy:2.8651}, 0.625:{perplexity:13.487,entropy:2.6927}, 0.6:{perplexity:11.376,entropy:2.4667} },
  16: { 1:{perplexity:349.422,entropy:5.7960}, 0.975:{perplexity:252.030,entropy:5.6896}, 0.95:{perplexity:188.087,entropy:5.5910}, 0.925:{perplexity:141.411,entropy:5.4766}, 0.9:{perplexity:108.258,entropy:5.3798}, 0.875:{perplexity:83.751,entropy:5.2304}, 0.85:{perplexity:65.440,entropy:5.0947}, 0.825:{perplexity:52.530,entropy:4.9438}, 0.8:{perplexity:41.997,entropy:4.7913}, 0.775:{perplexity:34.797,entropy:4.5702}, 0.75:{perplexity:26.679,entropy:4.3117}, 0.725:{perplexity:20.744,entropy:4.0157}, 0.7:{perplexity:16.897,entropy:3.7020}, 0.675:{perplexity:13.622,entropy:3.4603}, 0.65:{perplexity:10.183,entropy:3.0438}, 0.625:{perplexity:8.307,entropy:2.7128}, 0.6:{perplexity:6.899,entropy:2.4553} },
  32: { 1:{perplexity:198.304,entropy:5.7359}, 0.975:{perplexity:144.259,entropy:5.6415}, 0.95:{perplexity:111.674,entropy:5.5561}, 0.925:{perplexity:85.613,entropy:5.4569}, 0.9:{perplexity:68.782,entropy:5.3825}, 0.875:{perplexity:53.349,entropy:5.2641}, 0.85:{perplexity:43.321,entropy:5.1630}, 0.825:{perplexity:35.626,entropy:5.0255}, 0.8:{perplexity:28.517,entropy:4.8729}, 0.775:{perplexity:23.404,entropy:4.6786}, 0.75:{perplexity:19.664,entropy:4.5169}, 0.725:{perplexity:15.846,entropy:4.2960}, 0.7:{perplexity:12.455,entropy:3.9349}, 0.675:{perplexity:10.278,entropy:3.6959}, 0.65:{perplexity:8.023,entropy:3.2436}, 0.625:{perplexity:6.513,entropy:3.0018}, 0.6:{perplexity:5.493,entropy:2.6840} },
  64: { 1:{perplexity:142.644,entropy:5.7016}, 0.975:{perplexity:107.154,entropy:5.6082}, 0.95:{perplexity:83.525,entropy:5.5340}, 0.925:{perplexity:65.597,entropy:5.4308}, 0.9:{perplexity:52.003,entropy:5.3455}, 0.875:{perplexity:40.618,entropy:5.2301}, 0.85:{perplexity:33.797,entropy:5.1458}, 0.825:{perplexity:27.698,entropy:5.0296}, 0.8:{perplexity:22.874,entropy:4.8982}, 0.775:{perplexity:18.904,entropy:4.7326}, 0.75:{perplexity:15.996,entropy:4.5871}, 0.725:{perplexity:12.868,entropy:4.3107}, 0.7:{perplexity:10.432,entropy:4.0158}, 0.675:{perplexity:8.782,entropy:3.8106}, 0.65:{perplexity:7.059,entropy:3.4788}, 0.625:{perplexity:5.998,entropy:3.2623}, 0.6:{perplexity:4.736,entropy:2.8118} },
  128: { 1:{perplexity:122.849,entropy:5.6752}, 0.975:{perplexity:94.572,entropy:5.5855}, 0.95:{perplexity:71.634,entropy:5.4877}, 0.925:{perplexity:54.758,entropy:5.3989}, 0.9:{perplexity:45.890,entropy:5.3052}, 0.875:{perplexity:36.891,entropy:5.2193}, 0.85:{perplexity:29.946,entropy:5.1305}, 0.825:{perplexity:24.098,entropy:4.9862}, 0.8:{perplexity:19.886,entropy:4.8678}, 0.75:{perplexity:14.077,entropy:4.5548} },
};

const DUO_DATA = {
  8: { 1:{perplexity:196.524,entropy:5.5736}, 0.975:{perplexity:159.041,entropy:5.4889}, 0.95:{perplexity:132.476,entropy:5.4131}, 0.925:{perplexity:111.580,entropy:5.2980}, 0.9:{perplexity:91.581,entropy:5.1843}, 0.875:{perplexity:79.489,entropy:5.0922}, 0.85:{perplexity:66.910,entropy:4.9367}, 0.825:{perplexity:57.134,entropy:4.7844}, 0.8:{perplexity:48.247,entropy:4.5965}, 0.775:{perplexity:39.541,entropy:4.3237}, 0.75:{perplexity:33.275,entropy:4.0994}, 0.725:{perplexity:24.967,entropy:3.7434}, 0.7:{perplexity:18.630,entropy:3.3556} },
  16: { 1:{perplexity:120.844,entropy:5.5735}, 0.975:{perplexity:99.699,entropy:5.5088}, 0.95:{perplexity:83.400,entropy:5.4484}, 0.925:{perplexity:72.287,entropy:5.3833}, 0.9:{perplexity:61.298,entropy:5.3028}, 0.875:{perplexity:53.332,entropy:5.2172}, 0.85:{perplexity:47.188,entropy:5.1565}, 0.825:{perplexity:41.564,entropy:5.0675}, 0.8:{perplexity:35.999,entropy:4.9110}, 0.775:{perplexity:31.767,entropy:4.8134}, 0.75:{perplexity:26.827,entropy:4.6085}, 0.725:{perplexity:23.033,entropy:4.3926}, 0.7:{perplexity:19.348,entropy:4.0928} },
  32: { 1:{perplexity:94.084,entropy:5.5607}, 0.975:{perplexity:78.190,entropy:5.5071}, 0.95:{perplexity:66.318,entropy:5.4449}, 0.925:{perplexity:56.869,entropy:5.3841}, 0.9:{perplexity:50.512,entropy:5.3431}, 0.875:{perplexity:44.149,entropy:5.2621}, 0.85:{perplexity:38.114,entropy:5.1913}, 0.825:{perplexity:34.065,entropy:5.1124}, 0.8:{perplexity:30.170,entropy:5.0149}, 0.775:{perplexity:26.783,entropy:4.9257}, 0.75:{perplexity:23.418,entropy:4.8260}, 0.725:{perplexity:20.822,entropy:4.6300}, 0.7:{perplexity:18.000,entropy:4.4566} },
  64: { 1:{perplexity:83.960,entropy:5.5618}, 0.975:{perplexity:71.160,entropy:5.5032}, 0.95:{perplexity:60.911,entropy:5.4469}, 0.925:{perplexity:52.043,entropy:5.3956}, 0.9:{perplexity:45.483,entropy:5.3308}, 0.875:{perplexity:38.736,entropy:5.2489}, 0.85:{perplexity:34.015,entropy:5.1967}, 0.825:{perplexity:30.840,entropy:5.1384}, 0.8:{perplexity:27.178,entropy:5.0597}, 0.775:{perplexity:23.994,entropy:4.9372}, 0.75:{perplexity:21.132,entropy:4.8003}, 0.725:{perplexity:19.298,entropy:4.7503}, 0.7:{perplexity:15.608,entropy:4.4582} },
  128: { 1:{perplexity:80.499,entropy:5.5511}, 0.975:{perplexity:68.024,entropy:5.5050}, 0.95:{perplexity:57.068,entropy:5.4212}, 0.925:{perplexity:48.426,entropy:5.3788}, 0.9:{perplexity:43.423,entropy:5.3240}, 0.875:{perplexity:37.000,entropy:5.2564}, 0.85:{perplexity:33.086,entropy:5.1853}, 0.825:{perplexity:28.385,entropy:5.1156}, 0.8:{perplexity:24.874,entropy:4.9967}, 0.7:{perplexity:15.241,entropy:4.5161} },
};

const CANDI_DATA = {
  8: { 1:{perplexity:759.677,entropy:5.9795}, 0.975:{perplexity:534.887,entropy:5.8679}, 0.95:{perplexity:391.820,entropy:5.7514}, 0.925:{perplexity:285.755,entropy:5.6292}, 0.9:{perplexity:224.190,entropy:5.5090}, 0.875:{perplexity:159.140,entropy:5.3730}, 0.85:{perplexity:129.106,entropy:5.2758}, 0.825:{perplexity:97.306,entropy:5.1198}, 0.8:{perplexity:75.576,entropy:4.9619}, 0.775:{perplexity:62.952,entropy:4.8246}, 0.75:{perplexity:50.775,entropy:4.6782}, 0.725:{perplexity:41.829,entropy:4.4944}, 0.7:{perplexity:35.848,entropy:4.3587}, 0.675:{perplexity:30.853,entropy:4.2003}, 0.65:{perplexity:26.206,entropy:4.0005}, 0.625:{perplexity:22.337,entropy:3.8409}, 0.6:{perplexity:19.904,entropy:3.7007}, 0.575:{perplexity:17.775,entropy:3.5360} },
  16: { 1:{perplexity:370.043,entropy:5.8995}, 0.975:{perplexity:266.184,entropy:5.8018}, 0.95:{perplexity:196.431,entropy:5.6975}, 0.925:{perplexity:153.229,entropy:5.6004}, 0.9:{perplexity:112.545,entropy:5.5005}, 0.875:{perplexity:90.073,entropy:5.3959}, 0.85:{perplexity:72.765,entropy:5.2941}, 0.825:{perplexity:58.957,entropy:5.1758}, 0.8:{perplexity:47.367,entropy:5.0869}, 0.775:{perplexity:39.478,entropy:4.9541}, 0.75:{perplexity:32.663,entropy:4.8391}, 0.725:{perplexity:28.752,entropy:4.7050}, 0.7:{perplexity:24.098,entropy:4.5688}, 0.675:{perplexity:21.446,entropy:4.4652}, 0.65:{perplexity:18.570,entropy:4.2894}, 0.625:{perplexity:16.935,entropy:4.2042}, 0.6:{perplexity:15.049,entropy:4.0141} },
  32: { 1:{perplexity:250.188,entropy:5.8529}, 0.975:{perplexity:176.112,entropy:5.7491}, 0.95:{perplexity:136.448,entropy:5.6617}, 0.925:{perplexity:103.442,entropy:5.5759}, 0.9:{perplexity:79.412,entropy:5.4583}, 0.875:{perplexity:65.555,entropy:5.3892}, 0.85:{perplexity:51.123,entropy:5.2730}, 0.825:{perplexity:41.610,entropy:5.1626}, 0.8:{perplexity:35.574,entropy:5.0783}, 0.775:{perplexity:28.831,entropy:4.9590}, 0.75:{perplexity:25.180,entropy:4.8657}, 0.725:{perplexity:22.067,entropy:4.7673}, 0.7:{perplexity:19.136,entropy:4.6458}, 0.675:{perplexity:16.671,entropy:4.5259}, 0.65:{perplexity:15.041,entropy:4.3707}, 0.625:{perplexity:13.473,entropy:4.2523}, 0.6:{perplexity:12.598,entropy:4.1893} },
  64: { 1:{perplexity:184.798,entropy:5.8021}, 0.975:{perplexity:137.960,entropy:5.7120}, 0.95:{perplexity:110.760,entropy:5.6199}, 0.925:{perplexity:81.064,entropy:5.5173}, 0.9:{perplexity:65.042,entropy:5.4141}, 0.875:{perplexity:50.783,entropy:5.3168}, 0.85:{perplexity:40.868,entropy:5.2189}, 0.825:{perplexity:34.973,entropy:5.1181}, 0.8:{perplexity:29.365,entropy:5.0329}, 0.775:{perplexity:24.427,entropy:4.9280}, 0.75:{perplexity:21.682,entropy:4.8510}, 0.725:{perplexity:18.053,entropy:4.6997}, 0.7:{perplexity:16.211,entropy:4.6174}, 0.675:{perplexity:14.557,entropy:4.4786}, 0.65:{perplexity:13.436,entropy:4.4727}, 0.625:{perplexity:11.960,entropy:4.3288}, 0.6:{perplexity:10.950,entropy:4.1931} },
  128: { 1:{perplexity:168.789,entropy:5.7816}, 0.975:{perplexity:123.980,entropy:5.6850}, 0.95:{perplexity:93.716,entropy:5.5715}, 0.925:{perplexity:70.832,entropy:5.4883}, 0.9:{perplexity:55.576,entropy:5.3689}, 0.875:{perplexity:46.494,entropy:5.2801}, 0.85:{perplexity:37.336,entropy:5.1898}, 0.825:{perplexity:29.718,entropy:5.0703}, 0.8:{perplexity:26.128,entropy:4.9937}, 0.775:{perplexity:21.868,entropy:4.8793}, 0.75:{perplexity:19.438,entropy:4.8151}, 0.725:{perplexity:16.202,entropy:4.6288}, 0.7:{perplexity:14.878,entropy:4.5698}, 0.675:{perplexity:13.041,entropy:4.4380}, 0.65:{perplexity:12.065,entropy:4.3951}, 0.625:{perplexity:11.114,entropy:4.2503}, 0.6:{perplexity:10.446,entropy:4.2242} },
};

function filterToCommonTemps(data) {
  const nfes = Object.keys(data).map(Number);
  const tempSets = nfes.map((nfe) => new Set(Object.keys(data[nfe]).map(Number)));
  const common = [...tempSets[0]].filter((t) => tempSets.every((s) => s.has(t)));
  const filtered = {};
  for (const nfe of nfes) {
    filtered[nfe] = {};
    for (const t of common) filtered[nfe][t] = data[nfe][t];
  }
  return filtered;
}

const ALL_DATA = {
  MDLM:  filterToCommonTemps(MDLM_DATA),
  DUO:   filterToCommonTemps(DUO_DATA),
  CANDI: filterToCommonTemps(CANDI_DATA),
};
const NFES = [8, 16, 32, 64, 128];
const METHODS = ["MDLM", "DUO", "CANDI"];
const ENTROPY_SPREAD_WARN = 0.08;

// ─── Theme ────────────────────────────────────────────────────────────────────
const FONT = "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace";

const METHOD_COLORS = {
  get MDLM() { return P.mdlm; },
  get DUO() { return P.duo; },
  get CANDI() { return P.candi; },
};

// ─── Data helpers ─────────────────────────────────────────────────────────────
function getFrontier(method, nfe) {
  const raw = ALL_DATA[method][nfe];
  return Object.entries(raw)
    .map(([, v]) => ({ entropy: v.entropy, perplexity: v.perplexity }))
    .sort((a, b) => a.entropy - b.entropy);
}

function interpFrontier(frontier, targetEntropy) {
  const lo = frontier[0].entropy;
  const hi = frontier[frontier.length - 1].entropy;
  const inRange = targetEntropy >= lo && targetEntropy <= hi;
  const te = Math.max(lo, Math.min(hi, targetEntropy));
  for (let i = 0; i < frontier.length - 1; i++) {
    const a = frontier[i], b = frontier[i + 1];
    if (te >= a.entropy && te <= b.entropy) {
      const t = (te - a.entropy) / (b.entropy - a.entropy);
      return { entropy: te, perplexity: a.perplexity + t * (b.perplexity - a.perplexity), inRange };
    }
  }
  return { ...frontier[frontier.length - 1], inRange };
}

function getMethodEntropyRanges() {
  const ranges = {};
  for (const m of METHODS) {
    let lo = Infinity, hi = -Infinity;
    for (const nfe of NFES) {
      for (const v of Object.values(ALL_DATA[m][nfe])) {
        if (v.entropy < lo) lo = v.entropy;
        if (v.entropy > hi) hi = v.entropy;
      }
    }
    ranges[m] = [lo, hi];
  }
  return ranges;
}
const METHOD_ENTROPY_RANGES = getMethodEntropyRanges();

function getDisplayEntropyRange() {
  let lo = Infinity, hi = -Infinity;
  for (const m of METHODS)
    for (const nfe of NFES)
      for (const v of Object.values(ALL_DATA[m][nfe])) {
        if (v.entropy < lo) lo = v.entropy;
        if (v.entropy > hi) hi = v.entropy;
      }
  return [lo - 0.05, hi + 0.05];
}

const [E_DISPLAY_LO, E_DISPLAY_HI] = getDisplayEntropyRange();

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ─── Method Slider Rail ───────────────────────────────────────────────────────
function MethodSlider({ method, value, onChange }) {
  const railRef = useRef(null);
  const dragging = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const color = METHOD_COLORS[method];
  const [mLo, mHi] = METHOD_ENTROPY_RANGES[method];
  const fraction = (value - mLo) / (mHi - mLo);

  const getEntropyFromPointer = useCallback((clientX) => {
    const rect = railRef.current.getBoundingClientRect();
    const t = clamp((clientX - rect.left) / rect.width, 0, 1);
    return mLo + t * (mHi - mLo);
  }, [mLo, mHi]);

  useEffect(() => {
    const onMove = (e) => {
      if (!dragging.current) return;
      if (e.cancelable) e.preventDefault();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      onChange(method, getEntropyFromPointer(cx));
    };
    const onUp = () => {
      dragging.current = false;
      setIsDragging(false);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
    };
  }, [onChange, getEntropyFromPointer, method]);

  const handleDown = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    dragging.current = true;
    setIsDragging(true);
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    onChange(method, getEntropyFromPointer(cx));
  }, [onChange, getEntropyFromPointer, method]);

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "3px 0",
    }}>
      {/* Method label */}
      <span style={{
        fontSize: "clamp(8px, 1.8vw, 10px)",
        fontWeight: 700,
        color,
        width: 42,
        textAlign: "right",
        flexShrink: 0,
        letterSpacing: "0.04em",
      }}>{method}</span>

      {/* Rail */}
      <div
        ref={railRef}
        onMouseDown={handleDown}
        onTouchStart={handleDown}
        style={{
          position: "relative",
          flex: 1,
          height: 28,
          display: "flex",
          alignItems: "center",
          cursor: "ew-resize",
          touchAction: "pan-y",
        }}
      >
        {/* Track bg */}
        <div style={{
          position: "absolute",
          left: 0, right: 0,
          top: "50%", transform: "translateY(-50%)",
          height: 3,
          borderRadius: 2,
          background: P.grid,
        }} />
        {/* Filled */}
        <div style={{
          position: "absolute",
          left: 0,
          top: "50%", transform: "translateY(-50%)",
          width: `${fraction * 100}%`,
          height: 3,
          borderRadius: 2,
          background: `linear-gradient(90deg, ${color}66, ${color})`,
          transition: isDragging ? "none" : "width 60ms ease",
        }} />
        {/* Thumb */}
        <div style={{
          position: "absolute",
          left: `${fraction * 100}%`,
          top: "50%",
          transform: "translate(-50%, -50%)",
          width: isDragging ? 18 : 14,
          height: isDragging ? 18 : 14,
          borderRadius: "50%",
          background: color,
          border: `2px solid ${P.bg}`,
          boxShadow: isDragging
            ? `0 0 0 4px ${color}22, 0 0 12px ${color}44`
            : `0 0 0 2px ${color}15, 0 2px 4px rgba(${P.shadowRgb}, 0.3)`,
          transition: isDragging ? "width 80ms, height 80ms, box-shadow 80ms" : "all 80ms ease",
          zIndex: 2,
        }}>
          <div style={{
            position: "absolute",
            top: "50%", left: "50%",
            transform: "translate(-50%, -50%)",
            width: 4, height: 4,
            borderRadius: "50%",
            background: P.bg,
            opacity: 0.6,
          }} />
        </div>
      </div>

      {/* Value */}
      <span style={{
        fontSize: "clamp(8px, 1.6vw, 10px)",
        color,
        fontFamily: FONT,
        fontWeight: 600,
        width: 50,
        textAlign: "left",
        flexShrink: 0,
        opacity: isDragging ? 1 : 0.75,
        transition: "opacity 100ms",
      }}>
        {value.toFixed(3)}
      </span>
    </div>
  );
}

// ─── Main widget ──────────────────────────────────────────────────────────────
function EntropyRankingWidget() {
  const [positions, setPositions] = useState(() => {
    const init = {};
    for (const m of METHODS) {
      const [lo, hi] = METHOD_ENTROPY_RANGES[m];
      init[m] = lo + (hi - lo) * 0.55;
    }
    return init;
  });
  const dragging = useRef(null);

  const handleSliderChange = useCallback((method, entropy) => {
    setPositions((p) => ({ ...p, [method]: entropy }));
  }, []);

  const onPointerMove = useCallback((clientX) => {
    if (!dragging.current) return;
    const { method, svgEl, W, PAD_L, PAD_R } = dragging.current;
    const rect = svgEl.getBoundingClientRect();
    const rawX = (clientX - rect.left) * (W / rect.width);
    const frac = (rawX - PAD_L) / (W - PAD_L - PAD_R);
    const entropy = E_DISPLAY_LO + frac * (E_DISPLAY_HI - E_DISPLAY_LO);
    const [mLo, mHi] = METHOD_ENTROPY_RANGES[method];
    const clamped = Math.max(mLo, Math.min(mHi, entropy));
    setPositions((p) => ({ ...p, [method]: clamped }));
  }, []);

  useEffect(() => {
    const mm = (e) => onPointerMove(e.clientX);
    const tm = (e) => {
      if (!dragging.current) return;
      if (e.cancelable) e.preventDefault();
      onPointerMove(e.touches[0].clientX);
    };
    const up = () => { dragging.current = null; };
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", up);
    window.addEventListener("touchmove", tm, { passive: false });
    window.addEventListener("touchend", up);
    return () => {
      window.removeEventListener("mousemove", mm);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("touchmove", tm);
      window.removeEventListener("touchend", up);
    };
  }, [onPointerMove]);

  const selectedPoints = useMemo(() => {
    const r = {};
    for (const m of METHODS) {
      r[m] = {};
      for (const nfe of NFES)
        r[m][nfe] = interpFrontier(getFrontier(m, nfe), positions[m]);
    }
    return r;
  }, [positions]);

  const ranking = useMemo(() =>
    [...METHODS]
      .map((m) => ({ method: m, ppl: selectedPoints[m][128].perplexity }))
      .sort((a, b) => a.ppl - b.ppl),
    [selectedPoints]
  );

  const entropySpread = useMemo(() => {
    const vals = METHODS.map((m) => positions[m]);
    return Math.max(...vals) - Math.min(...vals);
  }, [positions]);

  return (
    <div style={{
      background: P.bg, color: P.text, padding: "20px 16px 24px",
      fontFamily: FONT,
      userSelect: "none",
      overflow: "hidden",
    }}>
      {/* Title */}
      <div style={{ textAlign: "center", marginBottom: 14 }}>
        <div style={{
          fontSize: "clamp(15px, 3.2vw, 20px)",
          fontWeight: 700,
          letterSpacing: "0.02em",
          background: `linear-gradient(90deg, ${P.accent} 0%, ${P.accent2} 100%)`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          Same Frontiers. Different Rankings.
        </div>
        <div style={{ fontSize: "clamp(9px, 2vw, 11px)", color: P.dim2, marginTop: 4, letterSpacing: "0.02em" }}>
          Use the sliders or drag any ● to move that method's operating point
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", justifyContent: "center", gap: 28, marginBottom: 10 }}>
        {METHODS.map((m) => (
          <div key={m} style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <svg width={24} height={4} style={{ overflow: "visible" }}>
              <line x1={0} y1={2} x2={24} y2={2} stroke={METHOD_COLORS[m]} strokeWidth={2.5} />
            </svg>
            <span style={{
              fontSize: "clamp(11px, 2.5vw, 13px)",
              fontWeight: 700,
              color: METHOD_COLORS[m],
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}>{m}</span>
          </div>
        ))}
      </div>

      {/* Slider rails — one per method */}
      <div style={{
        background: P.panel, borderRadius: 8, border: `1px solid ${P.grid}`,
        padding: "8px 14px 6px", marginBottom: 10,
      }}>
        <div style={{
          fontSize: "clamp(7px, 1.5vw, 9px)", color: P.dim,
          letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4,
        }}>
          Entropy Operating Points
        </div>
        {METHODS.map((m) => (
          <MethodSlider
            key={m}
            method={m}
            value={positions[m]}
            onChange={handleSliderChange}
          />
        ))}
      </div>

      {/* Top row: 5 frontier panels */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6, marginBottom: 4 }}>
        {NFES.map((nfe, col) => (
          <FrontierPanel
            key={nfe}
            nfe={nfe}
            positions={positions}
            selectedPoints={selectedPoints}
            setPositions={setPositions}
            dragging={dragging}
            showYAxis={col === 0}
          />
        ))}
      </div>

      {/* Shared axis labels for top row — corrected placement */}
      <div style={{
        display: "flex",
        justifyContent: "center",
        padding: "2px 0 8px 0",
      }}>
        <span style={{ fontSize: "clamp(9px, 2vw, 11px)", color: P.dim2 }}>
          Sample Entropy →
        </span>
      </div>

      {/* Bottom: NFE vs PPL */}
      <NfePplPanel
        selectedPoints={selectedPoints}
        ranking={ranking}
        entropySpread={entropySpread}
        positions={positions}
      />
    </div>
  );
}

// ─── Frontier mini-panel ──────────────────────────────────────────────────────
function FrontierPanel({ nfe, positions, selectedPoints, setPositions, dragging, showYAxis }) {
  const svgRef = useRef(null);
  const W = 220, H = 180;
  const PAD_L = showYAxis ? 34 : 8;
  const PAD_R = 8, PAD_T = 8, PAD_B = 8;

  const pplMax = useMemo(() => {
    let hi = 0;
    for (const m of METHODS)
      for (const v of Object.values(ALL_DATA[m][nfe]))
        if (v.perplexity > hi) hi = v.perplexity;
    return hi * 1.08;
  }, [nfe]);

  function toX(e) {
    return PAD_L + ((e - E_DISPLAY_LO) / (E_DISPLAY_HI - E_DISPLAY_LO)) * (W - PAD_L - PAD_R);
  }
  function toY(p) {
    return PAD_T + (p / pplMax) * (H - PAD_T - PAD_B);
  }

  function startDrag(method, e) {
    e.stopPropagation();
    dragging.current = { method, svgEl: svgRef.current, W, PAD_L, PAD_R };
  }
  function handleLineClick(method, e) {
    const rect = svgRef.current.getBoundingClientRect();
    const rawX = (e.clientX - rect.left) * (W / rect.width);
    const raw = E_DISPLAY_LO + ((rawX - PAD_L) / (W - PAD_L - PAD_R)) * (E_DISPLAY_HI - E_DISPLAY_LO);
    const [mLo, mHi] = METHOD_ENTROPY_RANGES[method];
    const entropy = Math.max(mLo, Math.min(mHi, raw));
    setPositions((p) => ({ ...p, [method]: entropy }));
  }

  const eGrids = [3.5, 4.0, 4.5, 5.0, 5.5];

  return (
    <div>
      <div style={{
        fontSize: "clamp(9px, 2vw, 12px)",
        fontWeight: 700,
        color: P.accent,
        textAlign: "center",
        marginBottom: 3,
        letterSpacing: "0.04em",
      }}>
        NFE = {nfe}
      </div>
      <svg
        ref={svgRef}
        width="100%" viewBox={`0 0 ${W} ${H}`}
        style={{ display: "block", background: P.panel, borderRadius: 8, border: `1px solid ${P.grid}` }}
      >
        {/* Grid lines */}
        {eGrids.map((eg) => (
          <line key={eg}
            x1={toX(eg)} y1={PAD_T} x2={toX(eg)} y2={H - PAD_B}
            stroke={P.grid} strokeWidth={0.7} strokeDasharray="3,3" />
        ))}

        {/* Frontier curves */}
        {METHODS.map((method) => {
          const frontier = getFrontier(method, nfe);
          const d = frontier.map((pt, i) =>
            `${i === 0 ? "M" : "L"}${toX(pt.entropy).toFixed(2)},${toY(pt.perplexity).toFixed(2)}`
          ).join(" ");
          return (
            <path key={method} d={d}
              fill="none" stroke={METHOD_COLORS[method]} strokeWidth={2.2} opacity={0.88}
              style={{ cursor: "crosshair" }}
              onClick={(e) => handleLineClick(method, e)}
            />
          );
        })}

        {/* Vertical entropy indicator lines */}
        {METHODS.map((method) => {
          const x = toX(positions[method]);
          const col = METHOD_COLORS[method];
          return (
            <line key={`vline-${method}`}
              x1={x} y1={PAD_T} x2={x} y2={H - PAD_B}
              stroke={col} strokeWidth={0.8} strokeDasharray="4,3" opacity={0.35}
            />
          );
        })}

        {/* Draggable dots */}
        {METHODS.map((method) => {
          const pt = selectedPoints[method][nfe];
          const cx = toX(pt.entropy);
          const cy = toY(pt.perplexity);
          const col = METHOD_COLORS[method];
          return (
            <g key={method} style={{ cursor: "grab" }}
              onMouseDown={(e) => startDrag(method, e)}
              onTouchStart={(e) => { e.preventDefault(); startDrag(method, e); }}
            >
              <circle cx={cx} cy={cy} r={14} fill="transparent" />
              <circle cx={cx} cy={cy} r={9} fill={col} opacity={0.15} />
              <circle cx={cx} cy={cy} r={5.5} fill={col} stroke={`rgba(${P.textRgb}, 0.6)`} strokeWidth={1.5} />
            </g>
          );
        })}

        {/* Y-axis label — rotated along the left edge */}
        {showYAxis && (
          <text x={12} y={H / 2} fill={P.dim} fontSize={9} fontFamily={FONT}
            textAnchor="middle"
            transform={`rotate(-90, 12, ${H / 2})`}>
            Gen. Perplexity ↑
          </text>
        )}
      </svg>
    </div>
  );
}

// ─── NFE vs PPL panel ─────────────────────────────────────────────────────────
function NfePplPanel({ selectedPoints, ranking, entropySpread, positions }) {
  const W = 820, H = 310;
  const PAD_L = 60, PAD_R = 165, PAD_T = 20, PAD_B = 52;

  const maxPPL = useMemo(() => {
    let m = 0;
    for (const method of METHODS)
      for (const nfe of NFES) {
        const v = selectedPoints[method][nfe].perplexity;
        if (v > m) m = v;
      }
    return m * 1.2;
  }, [selectedPoints]);

  function toX(nfe) {
    return PAD_L + ((nfe - NFES[0]) / (NFES[NFES.length - 1] - NFES[0])) * (W - PAD_L - PAD_R);
  }
  function toY(p) {
    return PAD_T + (1 - p / maxPPL) * (H - PAD_T - PAD_B);
  }

  const yTicks = useMemo(() => {
    const nice = [5, 10, 20, 25, 50, 100, 150, 200, 250, 300, 400, 500, 750, 1000];
    const step = nice.find((s) => maxPPL / s <= 8) || 200;
    const ticks = [];
    for (let v = 0; v <= maxPPL; v += step) ticks.push(v);
    return ticks;
  }, [maxPPL]);

  return (
    <div>
      <div style={{
        fontSize: "clamp(10px, 2.2vw, 13px)",
        fontWeight: 600,
        color: P.text,
        textAlign: "center",
        marginBottom: 8,
        letterSpacing: "0.02em",
      }}>
        NFE vs Perplexity — at selected temperatures
      </div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`}
        style={{ display: "block", background: P.inset, borderRadius: 8, border: `1px solid ${P.grid}` }}>

        {/* Y grid */}
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={PAD_L} y1={toY(v)} x2={W - PAD_R} y2={toY(v)}
              stroke={P.grid} strokeWidth={0.7} strokeDasharray="4,4" />
            <text x={PAD_L - 7} y={toY(v) + 4} textAnchor="end" fill={P.dim} fontSize={10} fontFamily={FONT}>{v}</text>
          </g>
        ))}

        {/* X ticks */}
        {NFES.map((nfe) => (
          <g key={nfe}>
            <line x1={toX(nfe)} y1={PAD_T} x2={toX(nfe)} y2={H - PAD_B}
              stroke={P.grid} strokeWidth={0.6} strokeDasharray="3,3" />
            <text x={toX(nfe)} y={H - PAD_B + 15} textAnchor="middle" fill={P.dim} fontSize={10} fontFamily={FONT}>{nfe}</text>
          </g>
        ))}

        {/* Axes */}
        <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke={P.grid} strokeWidth={1} />
        <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke={P.grid} strokeWidth={1} />

        {/* Axis labels */}
        <text x={(PAD_L + W - PAD_R) / 2} y={H - 6}
          textAnchor="middle" fill={P.dim2} fontSize={11} fontFamily={FONT} fontWeight={600}>
          Number of Function Evaluations (NFE)
        </text>
        <text x={13} y={(PAD_T + H - PAD_B) / 2}
          textAnchor="middle" fill={P.dim2} fontSize={11} fontFamily={FONT} fontWeight={600}
          transform={`rotate(-90, 13, ${(PAD_T + H - PAD_B) / 2})`}>
          Generative Perplexity ↓
        </text>

        {/* Lines + dots per method */}
        {METHODS.map((method) => {
          const col = METHOD_COLORS[method];
          const pts = NFES.map((nfe) => selectedPoints[method][nfe]);
          const d = pts.map((p, i) =>
            `${i === 0 ? "M" : "L"}${toX(NFES[i]).toFixed(2)},${toY(p.perplexity).toFixed(2)}`
          ).join(" ");
          return (
            <g key={method}>
              <path d={d} fill="none" stroke={col} strokeWidth={2.6}
                strokeLinecap="round" strokeLinejoin="round" />
              {pts.map((pt, i) => (
                <circle key={i} cx={toX(NFES[i])} cy={toY(pt.perplexity)}
                  r={5} fill={col} stroke={P.bg} strokeWidth={1.5} />
              ))}
            </g>
          );
        })}

        {/* Ranking box */}
        <RankingBox ranking={ranking} W={W} H={H} PAD_R={PAD_R} PAD_T={PAD_T} PAD_B={PAD_B} />

        {/* Entropy spread warning */}
        {entropySpread > ENTROPY_SPREAD_WARN && (
          <g>
            <rect x={PAD_L + 12} y={PAD_T + 10} width={400} height={34} rx={7}
              fill={`rgba(${P.orangeRgb}, 0.08)`} stroke={P.orange2} strokeWidth={1.4} opacity={0.95} />
            <text x={PAD_L + 27} y={PAD_T + 32} fill={P.orange2} fontSize={11} fontWeight={700} fontFamily={FONT}>
              {`⚠  Methods at different entropies  (spread = ${entropySpread.toFixed(2)} nats)`}
            </text>
          </g>
        )}

        {/* Entropy readout per method */}
        {METHODS.map((method, i) => (
          <text key={method}
            x={PAD_L + 12 + i * 185} y={H - PAD_B - 6}
            fill={METHOD_COLORS[method]} fontSize={9} fontFamily={FONT} opacity={0.75}>
            {method}: H={positions[method].toFixed(3)}
          </text>
        ))}
      </svg>
    </div>
  );
}

function RankingBox({ ranking, W, H, PAD_R, PAD_T, PAD_B }) {
  const bx = W - PAD_R + 12;
  const by = PAD_T + 6;
  const bw = PAD_R - 20;
  const rowH = (H - PAD_T - PAD_B - 20) / 3;

  return (
    <g>
      <rect x={bx} y={by} width={bw} height={rowH * 3 + 18} rx={8}
        fill={P.panel} stroke={P.grid} strokeWidth={1.2} />
      <text x={bx + bw / 2} y={by + 13} textAnchor="middle"
        fill={P.dim} fontSize={9} fontFamily={FONT} fontWeight={600} letterSpacing="0.06em">
        RANKING @ NFE=128
      </text>
      {ranking.map(({ method, ppl }, r) => {
        const col = METHOD_COLORS[method];
        const cy = by + 22 + r * rowH + rowH / 2;
        return (
          <g key={method}>
            <circle cx={bx + 18} cy={cy} r={11} fill={col} opacity={0.85} />
            <text x={bx + 18} y={cy + 4} textAnchor="middle"
              fill="white" fontSize={11} fontFamily={FONT} fontWeight={700}>{r + 1}</text>
            <text x={bx + 34} y={cy + 4}
              fill={col} fontSize={12} fontFamily={FONT} fontWeight={700}>{method}</text>
            <text x={bx + bw - 6} y={cy + 4} textAnchor="end"
              fill={P.dim2} fontSize={9} fontFamily={FONT}>{ppl.toFixed(1)}</text>
          </g>
        );
      })}
    </g>
  );
}

export default withVizTheme(EntropyRankingWidget);

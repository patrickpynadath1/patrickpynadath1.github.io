import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { P, withVizTheme } from "./vizTheme.js";

// ╔══════════════════════════════════════════════════════════════════════════════╗
// ║  DATA SOURCE TOGGLE                                                        ║
// ║  Uncomment ONE of the two blocks below, and comment out the other.         ║
// ╚══════════════════════════════════════════════════════════════════════════════╝

// ── Option A: Load from JSON files ────────────────────────────────────────────
// import candiData    from "../data/candi_metadata.json";
// import mdlmData     from "../data/mdlm_metadata.json";
// import duoData      from "../data/duo_ancestral.json";
import owtEntropies from "../data/owt_entropies.json";

// ── Option B: Hardcoded data (uncomment this block, comment out Option A) ─────
// import { CANDI_DATA as candiData, MDLM_DATA as mdlmData, DUO_DATA as duoData, OWT_ENTROPIES as owtEntropies } from "./hardcoded_data";
// ──────────────────────────────────────────────────────────────────────────────
const mdlmData = {
  8: { 1:{perplexity:842.296,entropy:5.8859}, 0.975:{perplexity:623.459,entropy:5.7639}, 0.95:{perplexity:436.746,entropy:5.6249}, 0.925:{perplexity:306.419,entropy:5.4803}, 0.9:{perplexity:230.761,entropy:5.3353}, 0.875:{perplexity:169.612,entropy:5.1625}, 0.85:{perplexity:131.659,entropy:4.9901}, 0.825:{perplexity:98.428,entropy:4.7603}, 0.8:{perplexity:73.094,entropy:4.5160}, 0.775:{perplexity:58.439,entropy:4.2582}, 0.75:{perplexity:43.964,entropy:3.9802}, 0.725:{perplexity:32.765,entropy:3.6799}, 0.7:{perplexity:25.538,entropy:3.3605}, 0.675:{perplexity:19.904,entropy:3.1372}, 0.65:{perplexity:16.150,entropy:2.8651}, 0.625:{perplexity:13.487,entropy:2.6927}, 0.6:{perplexity:11.376,entropy:2.4667} },
  16: { 1:{perplexity:349.422,entropy:5.7960}, 0.975:{perplexity:252.030,entropy:5.6896}, 0.95:{perplexity:188.087,entropy:5.5910}, 0.925:{perplexity:141.411,entropy:5.4766}, 0.9:{perplexity:108.258,entropy:5.3798}, 0.875:{perplexity:83.751,entropy:5.2304}, 0.85:{perplexity:65.440,entropy:5.0947}, 0.825:{perplexity:52.530,entropy:4.9438}, 0.8:{perplexity:41.997,entropy:4.7913}, 0.775:{perplexity:34.797,entropy:4.5702}, 0.75:{perplexity:26.679,entropy:4.3117}, 0.725:{perplexity:20.744,entropy:4.0157}, 0.7:{perplexity:16.897,entropy:3.7020}, 0.675:{perplexity:13.622,entropy:3.4603}, 0.65:{perplexity:10.183,entropy:3.0438}, 0.625:{perplexity:8.307,entropy:2.7128}, 0.6:{perplexity:6.899,entropy:2.4553} },
  32: { 1:{perplexity:198.304,entropy:5.7359}, 0.975:{perplexity:144.259,entropy:5.6415}, 0.95:{perplexity:111.674,entropy:5.5561}, 0.925:{perplexity:85.613,entropy:5.4569}, 0.9:{perplexity:68.782,entropy:5.3825}, 0.875:{perplexity:53.349,entropy:5.2641}, 0.85:{perplexity:43.321,entropy:5.1630}, 0.825:{perplexity:35.626,entropy:5.0255}, 0.8:{perplexity:28.517,entropy:4.8729}, 0.775:{perplexity:23.404,entropy:4.6786}, 0.75:{perplexity:19.664,entropy:4.5169}, 0.725:{perplexity:15.846,entropy:4.2960}, 0.7:{perplexity:12.455,entropy:3.9349}, 0.675:{perplexity:10.278,entropy:3.6959}, 0.65:{perplexity:8.023,entropy:3.2436}, 0.625:{perplexity:6.513,entropy:3.0018}, 0.6:{perplexity:5.493,entropy:2.6840} },
  64: { 1:{perplexity:142.644,entropy:5.7016}, 0.975:{perplexity:107.154,entropy:5.6082}, 0.95:{perplexity:83.525,entropy:5.5340}, 0.925:{perplexity:65.597,entropy:5.4308}, 0.9:{perplexity:52.003,entropy:5.3455}, 0.875:{perplexity:40.618,entropy:5.2301}, 0.85:{perplexity:33.797,entropy:5.1458}, 0.825:{perplexity:27.698,entropy:5.0296}, 0.8:{perplexity:22.874,entropy:4.8982}, 0.775:{perplexity:18.904,entropy:4.7326}, 0.75:{perplexity:15.996,entropy:4.5871}, 0.725:{perplexity:12.868,entropy:4.3107}, 0.7:{perplexity:10.432,entropy:4.0158}, 0.675:{perplexity:8.782,entropy:3.8106}, 0.65:{perplexity:7.059,entropy:3.4788}, 0.625:{perplexity:5.998,entropy:3.2623}, 0.6:{perplexity:4.736,entropy:2.8118} },
  128: { 1:{perplexity:122.849,entropy:5.6752}, 0.975:{perplexity:94.572,entropy:5.5855}, 0.95:{perplexity:71.634,entropy:5.4877}, 0.925:{perplexity:54.758,entropy:5.3989}, 0.9:{perplexity:45.890,entropy:5.3052}, 0.875:{perplexity:36.891,entropy:5.2193}, 0.85:{perplexity:29.946,entropy:5.1305}, 0.825:{perplexity:24.098,entropy:4.9862}, 0.8:{perplexity:19.886,entropy:4.8678}, 0.75:{perplexity:14.077,entropy:4.5548} },
};

const duoData = {
  8: { 1.2:{perplexity:1761.633,entropy:6.2176}, 1.175:{perplexity:1287.042,entropy:6.1301}, 1.15:{perplexity:958.051,entropy:6.0520}, 1.125:{perplexity:715.076,entropy:5.9736}, 1.1:{perplexity:532.383,entropy:5.8894}, 1.075:{perplexity:397.327,entropy:5.8019}, 1.05:{perplexity:312.710,entropy:5.7223}, 1.025:{perplexity:242.297,entropy:5.6469}, 1:{perplexity:196.524,entropy:5.5736}, 0.975:{perplexity:159.041,entropy:5.4889}, 0.95:{perplexity:132.476,entropy:5.4131}, 0.925:{perplexity:111.580,entropy:5.2980}, 0.9:{perplexity:91.581,entropy:5.1843}, 0.875:{perplexity:79.489,entropy:5.0922}, 0.85:{perplexity:66.910,entropy:4.9367}, 0.825:{perplexity:57.134,entropy:4.7844}, 0.8:{perplexity:48.247,entropy:4.5965}, 0.775:{perplexity:39.541,entropy:4.3237}, 0.75:{perplexity:33.275,entropy:4.0994}, 0.725:{perplexity:24.967,entropy:3.7434}, 0.7:{perplexity:18.630,entropy:3.3556} },
  16: { 1.2:{perplexity:1140.263,entropy:6.1868}, 1.175:{perplexity:831.800,entropy:6.1032}, 1.15:{perplexity:543.225,entropy:5.9990}, 1.125:{perplexity:420.273,entropy:5.9292}, 1.1:{perplexity:314.135,entropy:5.8529}, 1.075:{perplexity:237.417,entropy:5.7763}, 1.05:{perplexity:186.006,entropy:5.7099}, 1.025:{perplexity:148.707,entropy:5.6414}, 1:{perplexity:120.844,entropy:5.5735}, 0.975:{perplexity:99.699,entropy:5.5088}, 0.95:{perplexity:83.400,entropy:5.4484}, 0.925:{perplexity:72.287,entropy:5.3833}, 0.9:{perplexity:61.298,entropy:5.3028}, 0.875:{perplexity:53.332,entropy:5.2172}, 0.85:{perplexity:47.188,entropy:5.1565}, 0.825:{perplexity:41.564,entropy:5.0675}, 0.8:{perplexity:35.999,entropy:4.9110}, 0.775:{perplexity:31.767,entropy:4.8134}, 0.75:{perplexity:26.827,entropy:4.6085}, 0.725:{perplexity:23.033,entropy:4.3926}, 0.7:{perplexity:19.348,entropy:4.0928} },
  32: { 1.2:{perplexity:876.685,entropy:6.1568}, 1.175:{perplexity:606.396,entropy:6.0658}, 1.15:{perplexity:430.743,entropy:5.9815}, 1.125:{perplexity:300.466,entropy:5.8907}, 1.1:{perplexity:236.299,entropy:5.8290}, 1.075:{perplexity:182.705,entropy:5.7603}, 1.05:{perplexity:142.386,entropy:5.6894}, 1.025:{perplexity:117.829,entropy:5.6310}, 1:{perplexity:94.084,entropy:5.5607}, 0.975:{perplexity:78.190,entropy:5.5071}, 0.95:{perplexity:66.318,entropy:5.4449}, 0.925:{perplexity:56.869,entropy:5.3841}, 0.9:{perplexity:50.512,entropy:5.3431}, 0.875:{perplexity:44.149,entropy:5.2621}, 0.85:{perplexity:38.114,entropy:5.1913}, 0.825:{perplexity:34.065,entropy:5.1124}, 0.8:{perplexity:30.170,entropy:5.0149}, 0.775:{perplexity:26.783,entropy:4.9257}, 0.75:{perplexity:23.418,entropy:4.8260}, 0.725:{perplexity:20.822,entropy:4.6300}, 0.7:{perplexity:18.000,entropy:4.4566} },
  64: { 1.2:{perplexity:789.465,entropy:6.1522}, 1.175:{perplexity:531.819,entropy:6.0563}, 1.15:{perplexity:369.391,entropy:5.9665}, 1.125:{perplexity:278.255,entropy:5.8944}, 1.1:{perplexity:211.928,entropy:5.8258}, 1.075:{perplexity:163.723,entropy:5.7556}, 1.05:{perplexity:132.327,entropy:5.6986}, 1.025:{perplexity:104.862,entropy:5.6362}, 1:{perplexity:83.960,entropy:5.5618}, 0.975:{perplexity:71.160,entropy:5.5032}, 0.95:{perplexity:60.911,entropy:5.4469}, 0.925:{perplexity:52.043,entropy:5.3956}, 0.9:{perplexity:45.483,entropy:5.3308}, 0.875:{perplexity:38.736,entropy:5.2489}, 0.85:{perplexity:34.015,entropy:5.1967}, 0.825:{perplexity:30.840,entropy:5.1384}, 0.8:{perplexity:27.178,entropy:5.0597}, 0.775:{perplexity:23.994,entropy:4.9372}, 0.75:{perplexity:21.132,entropy:4.8003}, 0.725:{perplexity:19.298,entropy:4.7503}, 0.7:{perplexity:15.608,entropy:4.4582} },
  128: { 1.2:{perplexity:711.687,entropy:6.1286}, 1.175:{perplexity:501.881,entropy:6.0472}, 1.15:{perplexity:350.690,entropy:5.9615}, 1.125:{perplexity:277.656,entropy:5.9028}, 1.1:{perplexity:202.000,entropy:5.8227}, 1.075:{perplexity:152.037,entropy:5.7343}, 1.05:{perplexity:119.567,entropy:5.6756}, 1.025:{perplexity:99.727,entropy:5.6230}, 1:{perplexity:80.499,entropy:5.5511}, 0.975:{perplexity:68.024,entropy:5.5050}, 0.95:{perplexity:57.068,entropy:5.4212}, 0.925:{perplexity:48.426,entropy:5.3788}, 0.9:{perplexity:43.423,entropy:5.3240}, 0.875:{perplexity:37.000,entropy:5.2564}, 0.85:{perplexity:33.086,entropy:5.1853}, 0.825:{perplexity:28.385,entropy:5.1156}, 0.8:{perplexity:24.874,entropy:4.9967}, 0.7:{perplexity:15.241,entropy:4.5161} },
};

const candiData = {
  8: { 1:{perplexity:759.677,entropy:5.9795}, 0.975:{perplexity:534.887,entropy:5.8679}, 0.95:{perplexity:391.820,entropy:5.7514}, 0.925:{perplexity:285.755,entropy:5.6292}, 0.9:{perplexity:224.190,entropy:5.5090}, 0.875:{perplexity:159.140,entropy:5.3730}, 0.85:{perplexity:129.106,entropy:5.2758}, 0.825:{perplexity:97.306,entropy:5.1198}, 0.8:{perplexity:75.576,entropy:4.9619}, 0.775:{perplexity:62.952,entropy:4.8246}, 0.75:{perplexity:50.775,entropy:4.6782}, 0.725:{perplexity:41.829,entropy:4.4944}, 0.7:{perplexity:35.848,entropy:4.3587}, 0.675:{perplexity:30.853,entropy:4.2003}, 0.65:{perplexity:26.206,entropy:4.0005}, 0.625:{perplexity:22.337,entropy:3.8409}, 0.6:{perplexity:19.904,entropy:3.7007}, 0.575:{perplexity:17.775,entropy:3.5360} },
  16: { 1:{perplexity:370.043,entropy:5.8995}, 0.975:{perplexity:266.184,entropy:5.8018}, 0.95:{perplexity:196.431,entropy:5.6975}, 0.925:{perplexity:153.229,entropy:5.6004}, 0.9:{perplexity:112.545,entropy:5.5005}, 0.875:{perplexity:90.073,entropy:5.3959}, 0.85:{perplexity:72.765,entropy:5.2941}, 0.825:{perplexity:58.957,entropy:5.1758}, 0.8:{perplexity:47.367,entropy:5.0869}, 0.775:{perplexity:39.478,entropy:4.9541}, 0.75:{perplexity:32.663,entropy:4.8391}, 0.725:{perplexity:28.752,entropy:4.7050}, 0.7:{perplexity:24.098,entropy:4.5688}, 0.675:{perplexity:21.446,entropy:4.4652}, 0.65:{perplexity:18.570,entropy:4.2894}, 0.625:{perplexity:16.935,entropy:4.2042}, 0.6:{perplexity:15.049,entropy:4.0141} },
  32: { 1:{perplexity:250.188,entropy:5.8529}, 0.975:{perplexity:176.112,entropy:5.7491}, 0.95:{perplexity:136.448,entropy:5.6617}, 0.925:{perplexity:103.442,entropy:5.5759}, 0.9:{perplexity:79.412,entropy:5.4583}, 0.875:{perplexity:65.555,entropy:5.3892}, 0.85:{perplexity:51.123,entropy:5.2730}, 0.825:{perplexity:41.610,entropy:5.1626}, 0.8:{perplexity:35.574,entropy:5.0783}, 0.775:{perplexity:28.831,entropy:4.9590}, 0.75:{perplexity:25.180,entropy:4.8657}, 0.725:{perplexity:22.067,entropy:4.7673}, 0.7:{perplexity:19.136,entropy:4.6458}, 0.675:{perplexity:16.671,entropy:4.5259}, 0.65:{perplexity:15.041,entropy:4.3707}, 0.625:{perplexity:13.473,entropy:4.2523}, 0.6:{perplexity:12.598,entropy:4.1893} },
  64: { 1:{perplexity:184.798,entropy:5.8021}, 0.975:{perplexity:137.960,entropy:5.7120}, 0.95:{perplexity:110.760,entropy:5.6199}, 0.925:{perplexity:81.064,entropy:5.5173}, 0.9:{perplexity:65.042,entropy:5.4141}, 0.875:{perplexity:50.783,entropy:5.3168}, 0.85:{perplexity:40.868,entropy:5.2189}, 0.825:{perplexity:34.973,entropy:5.1181}, 0.8:{perplexity:29.365,entropy:5.0329}, 0.775:{perplexity:24.427,entropy:4.9280}, 0.75:{perplexity:21.682,entropy:4.8510}, 0.725:{perplexity:18.053,entropy:4.6997}, 0.7:{perplexity:16.211,entropy:4.6174}, 0.675:{perplexity:14.557,entropy:4.4786}, 0.65:{perplexity:13.436,entropy:4.4727}, 0.625:{perplexity:11.960,entropy:4.3288}, 0.6:{perplexity:10.950,entropy:4.1931} },
  128: { 1:{perplexity:168.789,entropy:5.7816}, 0.975:{perplexity:123.980,entropy:5.6850}, 0.95:{perplexity:93.716,entropy:5.5715}, 0.925:{perplexity:70.832,entropy:5.4883}, 0.9:{perplexity:55.576,entropy:5.3689}, 0.875:{perplexity:46.494,entropy:5.2801}, 0.85:{perplexity:37.336,entropy:5.1898}, 0.825:{perplexity:29.718,entropy:5.0703}, 0.8:{perplexity:26.128,entropy:4.9937}, 0.775:{perplexity:21.868,entropy:4.8793}, 0.75:{perplexity:19.438,entropy:4.8151}, 0.725:{perplexity:16.202,entropy:4.6288}, 0.7:{perplexity:14.878,entropy:4.5698}, 0.675:{perplexity:13.041,entropy:4.4380}, 0.65:{perplexity:12.065,entropy:4.3951}, 0.625:{perplexity:11.114,entropy:4.2503}, 0.6:{perplexity:10.446,entropy:4.2242} },
};

// ─── Theme (Flow Matching dark space) ─────────────────────────────────────────
const FONT     = "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace";

const METHODS = [
  { key: "candi", label: "CANDI", get color() { return P.candi; }, data: candiData },
  { key: "mdlm",  label: "MDLM",  get color() { return P.mdlm; }, data: mdlmData },
  { key: "duo",   label: "DUO",   get color() { return P.duo; }, data: duoData  },
];

const MAX_NFE = 128;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function gaussianKDE(values, bw, xs) {
  return xs.map(x =>
    values.reduce((s, v) => s + Math.exp(-0.5 * ((x - v) / bw) ** 2), 0) /
    (values.length * bw * Math.sqrt(2 * Math.PI))
  );
}

function niceTicks(min, max, n = 5) {
  const range = max - min;
  const raw = range / n;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => s >= raw) ?? mag * 10;
  const start = Math.ceil(min / step) * step;
  const ticks = [];
  for (let t = start; t <= max + 1e-9; t += step) ticks.push(parseFloat(t.toFixed(10)));
  return ticks;
}

function quantile(vals, q) {
  const s = [...vals].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const base = Math.floor(pos);
  return s[base + 1] !== undefined ? s[base] + (pos - base) * (s[base + 1] - s[base]) : s[base];
}

function interpAtEntropy(nfeData, targetEntropy) {
  if (!nfeData) return null;
  const pts = Object.values(nfeData)
    .map(e => ({ entropy: e.entropy, perplexity: e.perplexity }))
    .sort((a, b) => a.entropy - b.entropy);
  if (pts.length < 2) return null;
  if (targetEntropy < pts[0].entropy || targetEntropy > pts[pts.length - 1].entropy) return null;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].entropy >= targetEntropy) {
      const lo = pts[i - 1], hi = pts[i];
      const span = hi.entropy - lo.entropy;
      const t = span === 0 ? 0 : (targetEntropy - lo.entropy) / span;
      return lo.perplexity + t * (hi.perplexity - lo.perplexity);
    }
  }
  return null;
}

// Precompute KDE from real OWT data (same as original)
const owtVals = owtEntropies.eval_entropy_values ?? owtEntropies;
const KDE_N = 400;
const q01 = quantile(owtVals, 0.01), q99 = quantile(owtVals, 0.99);
const spread = Math.max(1e-6, q99 - q01);
const KDE_LO = q01 - spread * 0.08, KDE_HI = q99 + spread * 0.08;
const kdeXs = Array.from({ length: KDE_N }, (_, i) => KDE_LO + (i / (KDE_N - 1)) * (KDE_HI - KDE_LO));
const kdeYs = gaussianKDE(owtVals, spread * 0.03, kdeXs);
const kdeYMax = Math.max(...kdeYs);

const defaultEntropy = owtVals.reduce((a, b) => a + b, 0) / owtVals.length;

// ─── Valid range: where at least ONE method has all its NFEs interpolable ─────
function computeValidRange() {
  let unionLo = Infinity, unionHi = -Infinity;
  for (const m of METHODS) {
    let mLo = -Infinity, mHi = Infinity;
    const nfes = Object.keys(m.data).map(Number).filter(n => n <= MAX_NFE);
    for (const nfe of nfes) {
      const pts = Object.values(m.data[nfe] ?? {})
        .map(e => e.entropy)
        .sort((a, b) => a - b);
      if (pts.length < 2) { mLo = Infinity; mHi = -Infinity; break; }
      mLo = Math.max(mLo, pts[0]);
      mHi = Math.min(mHi, pts[pts.length - 1]);
    }
    if (mLo < mHi) {
      unionLo = Math.min(unionLo, mLo);
      unionHi = Math.max(unionHi, mHi);
    }
  }
  return unionLo < unionHi ? [unionLo, unionHi] : [0, 0];
}
const [VALID_LO, VALID_HI] = computeValidRange();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ─── Slider Rail (above KDE) ──────────────────────────────────────────────────
function SliderRail({ entropy, onChange }) {
  const railRef = useRef(null);
  const dragging = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const fraction = (entropy - VALID_LO) / (VALID_HI - VALID_LO);

  const getEntropyFromPointer = useCallback((clientX) => {
    const rect = railRef.current.getBoundingClientRect();
    const t = clamp((clientX - rect.left) / rect.width, 0, 1);
    return VALID_LO + t * (VALID_HI - VALID_LO);
  }, []);

  useEffect(() => {
    const onMove = (e) => {
      if (!dragging.current) return;
      if (e.cancelable) e.preventDefault();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      onChange(getEntropyFromPointer(cx));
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
  }, [onChange, getEntropyFromPointer]);

  const handleDown = useCallback((e) => {
    e.preventDefault();
    dragging.current = true;
    setIsDragging(true);
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    onChange(getEntropyFromPointer(cx));
  }, [onChange, getEntropyFromPointer]);

  return (
    <div
      style={{
        width: "100%",
        paddingTop: 6,
        paddingBottom: 8,
        cursor: "pointer",
        touchAction: "pan-y",
      }}
    >
      {/* Value readout centered above thumb */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        marginBottom: 8,
        padding: "0 2px",
      }}>
        <div style={{
          fontSize: "clamp(8px, 1.8vw, 10px)",
          color: P.dim,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
        }}>
          Target Sample Entropy
        </div>
        <div style={{
          fontSize: "clamp(12px, 2.8vw, 15px)",
          fontWeight: 700,
          color: P.accent,
          fontFamily: FONT,
          letterSpacing: "0.04em",
          transition: "transform 120ms ease",
          transform: isDragging ? "scale(1.08)" : "scale(1)",
        }}>
          H = {entropy.toFixed(3)}
        </div>
      </div>

      {/* Rail container — enlarged touch target */}
      <div
        ref={railRef}
        onMouseDown={handleDown}
        onTouchStart={handleDown}
        style={{
          position: "relative",
          width: "100%",
          height: 36,
          display: "flex",
          alignItems: "center",
          cursor: "ew-resize",
        }}
      >
        {/* Track background */}
        <div style={{
          position: "absolute",
          left: 0, right: 0,
          top: "50%",
          transform: "translateY(-50%)",
          height: 4,
          borderRadius: 2,
          background: P.grid,
        }} />

        {/* Filled portion */}
        <div style={{
          position: "absolute",
          left: 0,
          top: "50%",
          transform: "translateY(-50%)",
          width: `${fraction * 100}%`,
          height: 4,
          borderRadius: 2,
          background: `linear-gradient(90deg, ${P.accent}88, ${P.accent})`,
          transition: isDragging ? "none" : "width 60ms ease",
        }} />

        {/* Tick marks at valid range extremes */}
        <div style={{
          position: "absolute",
          left: 0, top: "50%", transform: "translate(-1px, -50%)",
          width: 2, height: 12, borderRadius: 1,
          background: P.dim, opacity: 0.5,
        }} />
        <div style={{
          position: "absolute",
          right: 0, top: "50%", transform: "translate(1px, -50%)",
          width: 2, height: 12, borderRadius: 1,
          background: P.dim, opacity: 0.5,
        }} />

        {/* Thumb */}
        <div style={{
          position: "absolute",
          left: `${fraction * 100}%`,
          top: "50%",
          transform: "translate(-50%, -50%)",
          width: isDragging ? 22 : 18,
          height: isDragging ? 22 : 18,
          borderRadius: "50%",
          background: P.accent,
          border: `2px solid ${P.bg}`,
          boxShadow: isDragging
            ? `0 0 0 6px ${P.accent}22, 0 0 16px ${P.accent}44, 0 2px 8px rgba(${P.shadowRgb}, 0.4)`
            : `0 0 0 3px ${P.accent}15, 0 2px 6px rgba(${P.shadowRgb}, 0.3)`,
          transition: isDragging ? "width 100ms ease, height 100ms ease, box-shadow 100ms ease" : "all 100ms ease",
          zIndex: 2,
        }}>
          {/* Inner dot */}
          <div style={{
            position: "absolute",
            top: "50%", left: "50%",
            transform: "translate(-50%, -50%)",
            width: 5, height: 5,
            borderRadius: "50%",
            background: P.bg,
            opacity: 0.7,
          }} />
        </div>
      </div>

      {/* Min / max labels */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        marginTop: 2,
        fontSize: "clamp(7px, 1.5vw, 9px)",
        color: P.dim,
        fontFamily: FONT,
        padding: "0 2px",
      }}>
        <span>{VALID_LO.toFixed(2)}</span>
        <span>{VALID_HI.toFixed(2)}</span>
      </div>
    </div>
  );
}

// ─── KDE Display (read-only, shows cursor position) ───────────────────────────
function KDEDisplay({ entropy }) {
  const W = 600, H = 80;
  const PL = 48, PR = 16, PT = 6, PB = 22;
  const pw = W - PL - PR, ph = H - PT - PB;

  const toX = useCallback((e) => PL + ((e - KDE_LO) / (KDE_HI - KDE_LO)) * pw, [pw]);
  const toY = useCallback((d) => PT + ph - (d / kdeYMax) * ph, [ph]);

  const curvePath = useMemo(() => {
    return kdeXs.map((x, i) => `${i === 0 ? "M" : "L"}${toX(x).toFixed(1)},${toY(kdeYs[i]).toFixed(1)}`).join(" ");
  }, [toX, toY]);

  const areaPath = useMemo(() => {
    const base = PT + ph;
    return `${curvePath} L${toX(kdeXs[kdeXs.length - 1]).toFixed(1)},${base} L${PL},${base} Z`;
  }, [curvePath, toX, ph]);

  const cursorX = toX(entropy);
  const xTicks = niceTicks(KDE_LO, KDE_HI, 6);
  const validLeftX = toX(VALID_LO);
  const validRightX = toX(VALID_HI);

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`}
      style={{ display: "block", overflow: "visible" }}>
      <defs>
        <linearGradient id="kde-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={P.accent} stopOpacity="0.12" />
          <stop offset="100%" stopColor={P.accent} stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="kde-shaded" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={P.accent} stopOpacity="0.30" />
          <stop offset="100%" stopColor={P.accent} stopOpacity="0.06" />
        </linearGradient>
        <clipPath id="left-clip">
          <rect x={PL} y={PT} width={cursorX - PL} height={ph} />
        </clipPath>
      </defs>

      {/* Grid lines */}
      {xTicks.map(t => (
        <line key={t} x1={toX(t)} y1={PT} x2={toX(t)} y2={PT + ph}
          stroke={P.grid} strokeWidth={0.6} strokeDasharray="3,3" />
      ))}

      {/* Out-of-range shading */}
      {validLeftX > PL && (
        <rect x={PL} y={PT} width={validLeftX - PL} height={ph}
          fill={P.bg} opacity={0.7} />
      )}
      {validRightX < PL + pw && (
        <rect x={validRightX} y={PT} width={PL + pw - validRightX} height={ph}
          fill={P.bg} opacity={0.7} />
      )}

      {/* Full area fill */}
      <path d={areaPath} fill="url(#kde-fill)" />
      {/* Shaded left region */}
      <path d={areaPath} fill="url(#kde-shaded)" clipPath="url(#left-clip)" />
      {/* KDE outline */}
      <path d={curvePath} fill="none" stroke={P.accent} strokeWidth={1.5} opacity={0.8} />

      {/* Valid range boundary lines */}
      <line x1={validLeftX} y1={PT} x2={validLeftX} y2={PT + ph}
        stroke={P.dim} strokeWidth={1} strokeDasharray="2,2" opacity={0.5} />
      <line x1={validRightX} y1={PT} x2={validRightX} y2={PT + ph}
        stroke={P.dim} strokeWidth={1} strokeDasharray="2,2" opacity={0.5} />

      {/* Baseline */}
      <line x1={PL} y1={PT + ph} x2={PL + pw} y2={PT + ph} stroke={P.grid} strokeWidth={1} />

      {/* Cursor line */}
      <line x1={cursorX} y1={PT} x2={cursorX} y2={PT + ph}
        stroke={P.accent} strokeWidth={1.5} strokeDasharray="4,3" opacity={0.85} />
      <circle cx={cursorX} cy={PT + ph} r={4} fill={P.accent} />

      {/* X axis ticks */}
      {xTicks.map(t => (
        <text key={t} x={toX(t)} y={H - 2} textAnchor="middle" fill={P.dim} fontSize={8} fontFamily={FONT}>
          {t.toFixed(1)}
        </text>
      ))}

      {/* Y axis label */}
      <text
        x={PL - 6} y={PT + ph / 2}
        fill={P.dim} fontSize={8} fontFamily={FONT} textAnchor="middle"
        transform={`rotate(-90, ${PL - 20}, ${PT + ph / 2})`}
      >
        density
      </text>
    </svg>
  );
}

// ─── NFE vs PPL chart ─────────────────────────────────────────────────────────
function NfeChart({ entropy, enabled }) {
  const svgRef = useRef(null);
  const [tooltip, setTooltip] = useState(null);

  const W = 700, H = 300;
  const PL = 58, PR = 155, PT = 18, PB = 46;
  const pw = W - PL - PR, ph = H - PT - PB;

  const series = useMemo(() => {
    return METHODS
      .filter(m => enabled[m.key])
      .map(m => {
        const nfes = Object.keys(m.data).map(Number).filter(n => n <= MAX_NFE).sort((a, b) => a - b);
        const points = nfes.flatMap(nfe => {
          const ppl = interpAtEntropy(m.data[nfe], entropy);
          return ppl !== null ? [{ nfe, ppl }] : [];
        });
        return { ...m, points };
      })
      .filter(s => s.points.length > 0);
  }, [entropy, enabled]);

  const allNfes = useMemo(() =>
    [...new Set(series.flatMap(s => s.points.map(p => p.nfe)))].sort((a, b) => a - b),
    [series]
  );

  const { pMin, pMax } = useMemo(() => {
    const allP = series.flatMap(s => s.points.map(p => p.ppl));
    if (!allP.length) return { pMin: 0, pMax: 100 };
    return { pMin: Math.max(0, Math.min(...allP) * 0.92), pMax: Math.max(...allP) * 1.12 };
  }, [series]);

  const nfeMin = allNfes[0] ?? 8, nfeMax = allNfes[allNfes.length - 1] ?? 128;

  const toX = useCallback((nfe) => PL + ((nfe - nfeMin) / (nfeMax - nfeMin)) * pw, [nfeMin, nfeMax, pw]);
  const toY = useCallback((p) => PT + (1 - (p - pMin) / (pMax - pMin)) * ph, [pMin, pMax, ph]);

  const yTicks = useMemo(() => niceTicks(pMin, pMax, 6), [pMin, pMax]);

  const ranking = useMemo(() => {
    const lastNfe = nfeMax;
    return series
      .map(s => {
        const pt = s.points.find(p => p.nfe === lastNfe) ?? s.points[s.points.length - 1];
        return pt ? { key: s.key, label: s.label, color: s.color, ppl: pt.ppl } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.ppl - b.ppl);
  }, [series, nfeMax]);

  const hitPoints = useRef([]);
  useEffect(() => {
    hitPoints.current = series.flatMap(s =>
      s.points.map(pt => ({ ...s, nfe: pt.nfe, ppl: pt.ppl, x: toX(pt.nfe), y: toY(pt.ppl) }))
    );
  }, [series, toX, toY]);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (W / rect.width);
      const my = (e.clientY - rect.top) * (H / rect.height);
      let best = null, bestD = 18;
      for (const pt of hitPoints.current) {
        const d = Math.hypot(pt.x - mx, pt.y - my);
        if (d < bestD) { bestD = d; best = pt; }
      }
      setTooltip(best ? { x: e.clientX, y: e.clientY, label: `${best.label}`, nfe: best.nfe, ppl: best.ppl, color: best.color } : null);
    };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", () => setTooltip(null));
    return () => el.removeEventListener("mousemove", onMove);
  }, []);

  if (!series.length) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: P.dim, fontSize: 12, fontFamily: FONT }}>
        No data at this entropy value
      </div>
    );
  }

  return (
    <div style={{ position: "relative" }}>
      <svg ref={svgRef} width="100%" viewBox={`0 0 ${W} ${H}`}
        style={{ display: "block", overflow: "visible" }}>

        {/* Y grid */}
        {yTicks.map(v => (
          <g key={v}>
            <line x1={PL} y1={toY(v)} x2={PL + pw} y2={toY(v)}
              stroke={P.grid} strokeWidth={0.7} strokeDasharray="4,4" />
            <text x={PL - 7} y={toY(v) + 4} textAnchor="end" fill={P.dim} fontSize={10} fontFamily={FONT}>{v.toFixed(0)}</text>
          </g>
        ))}

        {/* X grid + ticks */}
        {allNfes.map(nfe => (
          <g key={nfe}>
            <line x1={toX(nfe)} y1={PT} x2={toX(nfe)} y2={PT + ph}
              stroke={P.grid} strokeWidth={0.6} strokeDasharray="3,3" />
            <text x={toX(nfe)} y={PT + ph + 16} textAnchor="middle" fill={P.dim} fontSize={10} fontFamily={FONT}>{nfe}</text>
          </g>
        ))}

        {/* Axis borders */}
        <line x1={PL} y1={PT} x2={PL} y2={PT + ph} stroke={P.grid} strokeWidth={1} />
        <line x1={PL} y1={PT + ph} x2={PL + pw} y2={PT + ph} stroke={P.grid} strokeWidth={1} />

        {/* Axis labels */}
        <text x={PL + pw / 2} y={H - 4} textAnchor="middle" fill={P.dim2} fontSize={11} fontFamily={FONT} fontWeight={600}>
          Number of Function Evaluations (NFE)
        </text>
        <text x={13} y={PT + ph / 2} textAnchor="middle" fill={P.dim2} fontSize={11} fontFamily={FONT} fontWeight={600}
          transform={`rotate(-90, 13, ${PT + ph / 2})`}>
          Generative Perplexity ↓
        </text>

        {/* Series lines + dots */}
        {series.map(s => {
          const d = s.points.map((p, i) =>
            `${i === 0 ? "M" : "L"}${toX(p.nfe).toFixed(2)},${toY(p.ppl).toFixed(2)}`
          ).join(" ");
          const isWinner = ranking[0]?.key === s.key;
          return (
            <g key={s.key}>
              {isWinner && (
                <path d={d} fill="none" stroke={s.color} strokeWidth={6} opacity={0.12}
                  strokeLinecap="round" strokeLinejoin="round" />
              )}
              <path d={d} fill="none" stroke={s.color}
                strokeWidth={isWinner ? 2.8 : 2.2}
                strokeLinecap="round" strokeLinejoin="round" />
              {s.points.map((pt, i) => (
                <circle key={i} cx={toX(pt.nfe)} cy={toY(pt.ppl)}
                  r={isWinner ? 6 : 5} fill={s.color} stroke={P.bg} strokeWidth={1.5} />
              ))}
            </g>
          );
        })}

        {/* Ranking box */}
        {ranking.length > 0 && (() => {
          const bx = PL + pw + 10;
          const bw = PR - 14;
          const rowH = 28;
          const boxH = rowH * ranking.length + 26;
          const by = PT + (ph - boxH) / 2;
          return (
            <g>
              <rect x={bx} y={by} width={bw} height={boxH}
                rx={7} fill={P.panel} stroke={P.grid} strokeWidth={1.2} />
              <text x={bx + bw / 2} y={by + 13}
                textAnchor="middle" fill={P.dim} fontSize={8} fontFamily={FONT} fontWeight={600}
                letterSpacing="0.08em">
                RANK @ NFE {nfeMax}
              </text>
              {ranking.map(({ key, label, color, ppl }, r) => {
                const cy = by + 22 + r * rowH + rowH / 2;
                return (
                  <g key={key}>
                    <circle cx={bx + 14} cy={cy} r={9} fill={color} opacity={0.85} />
                    <text x={bx + 14} y={cy + 4} textAnchor="middle" fill="white"
                      fontSize={9} fontFamily={FONT} fontWeight={700}>{r + 1}</text>
                    <text x={bx + 28} y={cy - 2} fill={color}
                      fontSize={10} fontFamily={FONT} fontWeight={700}>{label}</text>
                    <text x={bx + 28} y={cy + 10} fill={P.dim2}
                      fontSize={8} fontFamily={FONT}>{ppl.toFixed(1)}</text>
                  </g>
                );
              })}
            </g>
          );
        })()}
      </svg>

      {/* Floating tooltip */}
      {tooltip && (
        <div style={{
          position: "fixed", left: tooltip.x + 14, top: tooltip.y - 36,
          background: P.panel, border: `1px solid ${tooltip.color}44`,
          borderLeft: `3px solid ${tooltip.color}`,
          color: P.text, padding: "6px 10px", borderRadius: 6,
          fontSize: 11, fontFamily: FONT, pointerEvents: "none",
          boxShadow: `0 8px 24px rgba(${P.shadowRgb}, 0.5)`, zIndex: 9999,
        }}>
          <span style={{ color: tooltip.color, fontWeight: 700 }}>{tooltip.label}</span>
          <span style={{ color: P.dim }}> · NFE {tooltip.nfe}</span>
          <br />
          <span style={{ color: P.text }}>PPL </span>
          <span style={{ fontWeight: 700 }}>{tooltip.ppl.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
}

// ─── Method toggle pill ───────────────────────────────────────────────────────
function MethodPill({ method, enabled, onToggle }) {
  return (
    <button
      onClick={() => onToggle(method.key)}
      style={{
        display: "flex", alignItems: "center", gap: 7,
        padding: "5px 14px", borderRadius: 20,
        border: `1px solid ${enabled ? method.color + "44" : P.grid}`,
        background: enabled ? method.color + "14" : "transparent",
        color: enabled ? method.color : P.dim,
        fontFamily: FONT,
        fontSize: "clamp(10px, 2.2vw, 11px)",
        fontWeight: 700,
        cursor: "pointer", transition: "all 150ms ease",
        letterSpacing: "0.04em",
        textTransform: "uppercase",
      }}
    >
      <span style={{
        width: 8, height: 8, borderRadius: "50%",
        background: enabled ? method.color : P.grid,
        flexShrink: 0, transition: "background 150ms ease",
      }} />
      {method.label}
    </button>
  );
}

// ─── Root component ───────────────────────────────────────────────────────────
function EntropyFrontier() {
  const clampedDefault = clamp(defaultEntropy, VALID_LO, VALID_HI);
  const [entropy, setEntropy]   = useState(clampedDefault);
  const [enabled, setEnabled]   = useState(
    Object.fromEntries(METHODS.map(m => [m.key, true]))
  );

  const handleChange = useCallback((e) => setEntropy(clamp(e, VALID_LO, VALID_HI)), []);
  const toggle = useCallback((key) => setEnabled(prev => ({ ...prev, [key]: !prev[key] })), []);

  // Live per-method PPL at current entropy
  const liveStats = useMemo(() => {
    return METHODS
      .filter(m => enabled[m.key])
      .map(m => {
        const nfes = Object.keys(m.data).map(Number).filter(n => n <= MAX_NFE);
        let bestPpl = null, bestNfe = null;
        for (const nfe of nfes) {
          const ppl = interpAtEntropy(m.data[nfe], entropy);
          if (ppl !== null && (bestPpl === null || ppl < bestPpl)) {
            bestPpl = ppl; bestNfe = nfe;
          }
        }
        return bestPpl !== null ? { key: m.key, label: m.label, color: m.color, ppl: bestPpl, nfe: bestNfe } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.ppl - b.ppl);
  }, [entropy, enabled]);

  return (
    <div style={{
      background: P.bg, color: P.text, fontFamily: FONT,
      padding: "24px 20px 28px", userSelect: "none",
      overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div style={{
          fontSize: "clamp(15px, 3.2vw, 20px)",
          fontWeight: 700,
          letterSpacing: "0.02em",
          marginBottom: 4,
          background: `linear-gradient(90deg, ${P.accent} 0%, ${P.accent2} 100%)`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          Entropy-Controlled Perplexity Frontiers
        </div>
        <div style={{ fontSize: "clamp(9px, 2vw, 11px)", color: P.dim2, letterSpacing: "0.02em" }}>
          Use the slider to compare methods at a fair operating point
        </div>
      </div>

      {/* Method toggles */}
      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        {METHODS.map(m => (
          <MethodPill key={m.key} method={m} enabled={enabled[m.key]} onToggle={toggle} />
        ))}
      </div>

      {/* Entropy control panel */}
      <div style={{
        background: P.panel, borderRadius: 8, border: `1px solid ${P.grid}`,
        padding: "12px 16px 8px", marginBottom: 10,
      }}>
        {/* Slider rail — primary interaction, big touch target */}
        <SliderRail entropy={entropy} onChange={handleChange} />

        {/* KDE display — read-only context visualization */}
        <div style={{
          marginTop: 4,
          borderTop: `1px solid ${P.grid}`,
          paddingTop: 6,
        }}>
          <div style={{
            fontSize: "clamp(7px, 1.5vw, 9px)", color: P.dim,
            letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 2,
          }}>
            OWT Entropy Distribution
          </div>
          <KDEDisplay entropy={entropy} />
        </div>
      </div>

      {/* Live stat pills */}
      {liveStats.length > 0 && (
        <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap", justifyContent: "center" }}>
          {liveStats.map((s, i) => (
            <div key={s.key} style={{
              display: "flex", alignItems: "center", gap: 8,
              background: P.panel, border: `1px solid ${i === 0 ? s.color + "55" : P.grid}`,
              borderRadius: 8, padding: "7px 12px",
              boxShadow: i === 0 ? `0 0 12px ${s.color}18` : "none",
              transition: "all 200ms ease",
            }}>
              <span style={{
                background: s.color, color: P.text, borderRadius: "50%",
                width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 10, fontWeight: 700, flexShrink: 0,
              }}>{i + 1}</span>
              <span style={{ color: s.color, fontWeight: 700, fontSize: "clamp(10px, 2.2vw, 12px)" }}>{s.label}</span>
              <span style={{ color: P.dim, fontSize: "clamp(8px, 1.8vw, 10px)" }}>best PPL</span>
              <span style={{ color: P.text, fontWeight: 700, fontSize: "clamp(10px, 2.2vw, 12px)" }}>{s.ppl.toFixed(2)}</span>
              <span style={{ color: P.dim, fontSize: "clamp(8px, 1.8vw, 10px)" }}>@ NFE {s.nfe}</span>
            </div>
          ))}
        </div>
      )}

      {/* NFE chart panel */}
      <div style={{
        background: P.inset, borderRadius: 8, border: `1px solid ${P.grid}`,
        padding: "14px 12px 8px",
      }}>
        <div style={{
          fontSize: "clamp(8px, 1.8vw, 11px)", color: P.dim,
          letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10,
        }}>
          NFE vs Perplexity — at H = {entropy.toFixed(3)}
        </div>
        <NfeChart entropy={entropy} enabled={enabled} />
      </div>
    </div>
  );
}

export default withVizTheme(EntropyFrontier);

(() => {
  "use strict";

  const W = 720;
  const H = 540;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Offscreen canvas untuk tekstur kulit 3D normal-mapped (dihitung sekali per area / warna kulit)
  const skinCanvas = document.createElement("canvas");
  skinCanvas.width = W;
  skinCanvas.height = H;
  const sCtx = skinCanvas.getContext("2d");

  // Deteksi layar sentuh untuk pelebaran area tangkap alat
  const isCoarseDevice =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;

  // Elemen UI
  const scoreValEl = document.getElementById("scoreVal");
  const timerValEl = document.getElementById("timerVal");
  const extractedTextEl = document.getElementById("extractedText");
  const extractedBarEl = document.getElementById("extractedBar");
  const soothedTextEl = document.getElementById("soothedText");
  const soothedBarEl = document.getElementById("soothedBar");
  const calmTextEl = document.getElementById("calmText");
  const calmBarEl = document.getElementById("calmBar");
  const toolNameEl = document.getElementById("toolName");
  const toolDescEl = document.getElementById("toolDesc");
  const toolTargetEl = document.getElementById("toolTarget");
  const toolKeyEl = document.getElementById("toolKey");
  const hintBannerEl = document.getElementById("hintBanner");
  const stripStatusEl = document.getElementById("stripStatus");
  const finishBtn = document.getElementById("finishBtn");
  const resetBtn = document.getElementById("resetBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");
  const loupeBtn = document.getElementById("loupeBtn");
  const soundBtn = document.getElementById("soundBtn");
  const soundOnIcon = document.getElementById("soundOnIcon");
  const soundOffIcon = document.getElementById("soundOffIcon");
  const winOverlay = document.getElementById("winOverlay");
  const winStarsEl = document.getElementById("winStars");
  const winExtractedEl = document.getElementById("winExtracted");
  const winSoothedEl = document.getElementById("winSoothed");
  const winScoreEl = document.getElementById("winScore");
  const winTimeEl = document.getElementById("winTime");

  const SKIN_TONES = [
    {
      name: "Cerah",
      base: [232, 193, 169],
      shade: [192, 144, 118],
      highlight: [255, 234, 218],
      deep: [128, 82, 64],
      rosy: [222, 140, 128],
      sss: [26, 7, 4],
      fuzz: [204, 168, 146],
      hair: [52, 36, 28],
      poreRim: [98, 62, 46]
    },
    {
      name: "Kuning Langsat",
      base: [219, 174, 136],
      shade: [176, 127, 92],
      highlight: [248, 214, 180],
      deep: [114, 74, 49],
      rosy: [206, 130, 108],
      sss: [24, 8, 3],
      fuzz: [182, 142, 108],
      hair: [42, 29, 22],
      poreRim: [84, 52, 34]
    },
    {
      name: "Sawo Matang",
      base: [182, 129, 92],
      shade: [138, 91, 60],
      highlight: [218, 170, 132],
      deep: [84, 50, 32],
      rosy: [168, 96, 74],
      sss: [22, 6, 3],
      fuzz: [142, 98, 68],
      hair: [30, 21, 17],
      poreRim: [62, 36, 22]
    },
    {
      name: "Gelap Hangat",
      base: [130, 86, 61],
      shade: [92, 57, 38],
      highlight: [176, 126, 94],
      deep: [52, 30, 19],
      rosy: [124, 66, 52],
      sss: [18, 5, 2],
      fuzz: [104, 70, 50],
      hair: [22, 16, 14],
      poreRim: [36, 19, 12]
    }
  ];

  const AREA_CONFIG = {
    nose: {
      label: "Hidung",
      strip: { x: 236, y: 236, w: 248, h: 112 },
      clusters: [
        { x: 360, y: 274 },
        { x: 318, y: 294 },
        { x: 402, y: 294 }
      ],
      bounds: { x0: 238, x1: 482, y0: 120, y1: 350 },
      ringLight: { x: 352, y: 276, r: 17, a0: Math.PI * 0.92, a1: Math.PI * 1.88 }
    },
    forehead: {
      label: "Dahi",
      strip: { x: 206, y: 184, w: 308, h: 102 },
      clusters: [
        { x: 296, y: 232 },
        { x: 360, y: 224 },
        { x: 424, y: 234 }
      ],
      bounds: { x0: 155, x1: 565, y0: 122, y1: 368 },
      ringLight: { x: 348, y: 210, r: 28, a0: Math.PI * 1.0, a1: Math.PI * 1.82 }
    },
    chin: {
      label: "Dagu",
      strip: { x: 228, y: 226, w: 264, h: 102 },
      clusters: [
        { x: 312, y: 274 },
        { x: 360, y: 282 },
        { x: 408, y: 274 }
      ],
      bounds: { x0: 210, x1: 510, y0: 182, y1: 382 },
      ringLight: { x: 348, y: 268, r: 22, a0: Math.PI * 0.95, a1: Math.PI * 1.85 }
    },
    cheek: {
      label: "Pipi",
      strip: { x: 214, y: 218, w: 272, h: 106 },
      clusters: [
        { x: 292, y: 270 },
        { x: 350, y: 264 },
        { x: 408, y: 276 }
      ],
      bounds: { x0: 156, x1: 518, y0: 158, y1: 390 },
      ringLight: { x: 320, y: 256, r: 26, a0: Math.PI * 0.98, a1: Math.PI * 1.82 }
    }
  };

  const TOOLS = {
    steam: {
      name: "Uap Wajah",
      desc: "Arahkan dan tahan di area pori untuk melembutkan komedo yang masih dalam agar mudah terangkat.",
      target: "Cocok: Semua / Pori Dalam",
      key: "1"
    },
    tweezers: {
      name: "Pinset Miring",
      desc: "Sentuh atau klik dan tahan pada komedo menonjol, lalu tarik perlahan ke arah luar.",
      target: "Cocok: Komedo Menonjol",
      key: "2"
    },
    loop: {
      name: "Ekstraktor Loop",
      desc: "Tahan di atas komedo dalam yang sudah diuapi hingga lingkaran baja mengangkatnya perlahan.",
      target: "Cocok: Komedo Dalam (Di-uap)",
      key: "3"
    },
    strip: {
      name: "Plester Pori",
      desc: "Ketuk di area target untuk menempel. Tunggu atau gosok agar menempel erat, lalu kelupas tab kanan ke kiri.",
      target: "Cocok: Klaster & Permukaan",
      key: "4"
    },
    vacuum: {
      name: "Penyedot Pori",
      desc: "Tahan dan geser perlahan di atas pori untuk menghisap komedo permukaan dengan aliran lembut.",
      target: "Cocok: Komedo Permukaan",
      key: "5"
    },
    spatula: {
      name: "Spatula Ultrasonik",
      desc: "Tahan dan sapukan perlahan di atas kulit untuk merontokkan komedo ringan lewat getaran halus.",
      target: "Cocok: Permukaan & Klaster",
      key: "6"
    },
    serum: {
      name: "Serum Penenang",
      desc: "Teteskan atau usapkan ke pori kosong setelah komedo keluar agar kulit terasa tenang dan lembap.",
      target: "Cocok: Pori Kosong",
      key: "7"
    }
  };

  // --- Audio Synthesizer Sederhana ---
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.lastTick = 0;
    }

    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    pop(pitchBoost = 0) {
      const a = this.ensure();
      if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      const base = 360 + pitchBoost * 50 + Math.random() * 60;
      osc.frequency.setValueAtTime(base * 0.55, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.065);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(a.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    droplet() {
      const a = this.ensure();
      if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520 + Math.random() * 80, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(a.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    softTick(freq = 190, vol = 0.03) {
      const a = this.ensure();
      if (!a) return;
      const nowMs = performance.now();
      if (nowMs - this.lastTick < 110) return;
      this.lastTick = nowMs;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(a.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    peel() {
      const a = this.ensure();
      if (!a) return;
      const nowMs = performance.now();
      if (nowMs - this.lastTick < 75) return;
      this.lastTick = nowMs;
      const bufferSize = a.sampleRate * 0.06;
      const buffer = a.createBuffer(1, bufferSize, a.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.25;
      }
      const src = a.createBufferSource();
      src.buffer = buffer;
      const filter = a.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1800 + Math.random() * 700;
      filter.Q.value = 1.4;
      const gain = a.createGain();
      gain.gain.value = 0.09;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(a.destination);
      src.start();
    }

    chime() {
      const a = this.ensure();
      if (!a) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        const now = a.currentTime + idx * 0.09;
        const osc = a.createOscillator();
        const gain = a.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(a.destination);
        osc.start(now);
        osc.stop(now + 0.46);
      });
    }
  }

  const sfx = new SoundFX();

  // --- State Permainan ---
  let toneIndex = 0;
  let activeArea = "nose"; // nose | forehead | chin | cheek
  let activeTool = "steam";
  let loupeMode = "off"; // Default mati; aktifkan lewat tombol ikon atau tombol M
  let pores = [];
  let particles = [];
  let ripples = [];
  let score = 0;
  let calm = 95;
  let elapsedSec = 0;
  let gameEnded = false;
  let allExtractedNotified = false;
  let textureSeed = 42;

  const pointer = {
    x: W / 2,
    y: H / 2,
    down: false,
    inside: false,
    isTouch: false,
    startX: 0,
    startY: 0,
    grabbedPore: null,
    peelingStrip: false
  };

  const strip = {
    x: 236,
    y: 236,
    w: 248,
    h: 112,
    state: "idle",
    setProgress: 0,
    peelProgress: 0,
    captured: []
  };

  let hintTimer = 0;
  let lastTime = performance.now();

  // --- Utility ---
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const isTouchMode = () => pointer.isTouch || isCoarseDevice;

  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function rgb(arr, alpha = 1) {
    return alpha < 1
      ? `rgba(${arr[0]}, ${arr[1]}, ${arr[2]}, ${alpha})`
      : `rgb(${arr[0]}, ${arr[1]}, ${arr[2]})`;
  }

  function createSteelGrad(targetCtx, x1, y1, x2, y2) {
    const g = targetCtx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, "#505c69");
    g.addColorStop(0.2, "#f8fafc");
    g.addColorStop(0.45, "#7b8998");
    g.addColorStop(0.7, "#e2e8f0");
    g.addColorStop(0.88, "#475569");
    g.addColorStop(1, "#94a3b8");
    return g;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function showHint(msg, duration = 3.0) {
    hintBannerEl.textContent = msg;
    hintBannerEl.classList.remove("hidden");
    hintTimer = duration;
  }

  function isLoupeVisible() {
    return pointer.inside && loupeMode === "on";
  }

  function updateLoupeButton() {
    const isOn = loupeMode === "on";
    loupeBtn.classList.toggle("active", isOn);
    loupeBtn.setAttribute("aria-pressed", String(isOn));
    loupeBtn.title = isOn
      ? "Kaca pembesar aktif (klik atau tekan M untuk matikan)"
      : "Kaca pembesar nonaktif (klik atau tekan M untuk aktifkan)";
  }

  function toggleLoupe() {
    loupeMode = loupeMode === "on" ? "off" : "on";
    updateLoupeButton();
    showHint(
      loupeMode === "on"
        ? "Kaca pembesar makro diaktifkan."
        : "Kaca pembesar makro dimatikan.",
      2.2
    );
  }

  function syncStripToArea() {
    const cfg = AREA_CONFIG[activeArea].strip;
    strip.x = cfg.x;
    strip.y = cfg.y;
    strip.w = cfg.w;
    strip.h = cfg.h;
    strip.state = "idle";
    strip.setProgress = 0;
    strip.peelProgress = 0;
    strip.captured = [];
  }

  // --- Geometri Valid per Area Wajah ---
  function isInNostril(x, y, pad = 0) {
    if (activeArea !== "nose") return false;
    const c = Math.cos(0.34);
    const s = Math.sin(0.34);
    const dxL = x - 315;
    const dyL = y - 356;
    const lxL = (dxL * c - dyL * s) / (26 + pad);
    const lyL = (dxL * s + dyL * c) / (15 + pad);

    const dxR = x - 405;
    const dyR = y - 356;
    const lxR = (dxR * c + dyR * s) / (26 + pad);
    const lyR = (-dxR * s + dyR * c) / (15 + pad);

    return lxL * lxL + lyL * lyL < 1 || lxR * lxR + lyR * lyR < 1;
  }

  function isInsideActiveArea(x, y) {
    if (activeArea === "nose") {
      if (isInNostril(x, y, 12)) return false;
      if (y >= 112 && y <= 285) {
        const t = (y - 112) / (285 - 112);
        const halfW = lerp(34, 54, t);
        if (Math.abs(x - 360) <= halfW) return true;
      }
      const tx = (x - 360) / 64;
      const ty = (y - 294) / 50;
      if (tx * tx + ty * ty <= 1) return true;
      const lx = (x - 282) / 42;
      const ly = (y - 322) / 34;
      const rx = (x - 438) / 42;
      const ry = (y - 322) / 34;
      return lx * lx + ly * ly <= 1 || rx * rx + ry * ry <= 1;
    }

    if (activeArea === "forehead") {
      const fx = (x - 360) / 212;
      const fy = (y - 245) / 124;
      return fx * fx + fy * fy <= 1;
    }

    if (activeArea === "chin") {
      if (y < 180 || y > 384) return false;
      const cx = (x - 360) / 150;
      const cy = (y - 282) / 102;
      return cx * cx + cy * cy <= 1;
    }

    // cheek (pipi)
    if (x < 152) return false;
    const chx = (x - 338) / 186;
    const chy = (y - 274) / 118;
    return chx * chx + chy * chy <= 1;
  }

  function foreheadBrowY(x, side) {
    const peakX = side < 0 ? 185 : 535;
    const t = (x - peakX) / 120;
    return 434 - 22 * Math.exp(-t * t * 1.4) + (side < 0 ? (x - 200) * 0.04 : (520 - x) * 0.04);
  }

  // --- Bentuk Plester Pori per Area ---
  function isInsideStripShape(x, y) {
    const lx = x - strip.x;
    const ly = y - strip.y;
    if (lx < 0 || lx > strip.w || ly < 0 || ly > strip.h) return false;
    const nx = lx / strip.w;

    if (activeArea === "nose") {
      const center = strip.h * 0.56 - Math.sin(nx * Math.PI) * 14;
      const halfH = strip.h * (0.28 + Math.sin(nx * Math.PI) * 0.16);
      return Math.abs(ly - center) <= halfH;
    }

    const arch = activeArea === "forehead"
      ? -Math.sin(nx * Math.PI) * 12
      : activeArea === "chin"
        ? Math.sin(nx * Math.PI) * 10
        : -Math.sin(nx * Math.PI) * 6;
    const center = strip.h * 0.5 + arch;
    const halfH = strip.h * (0.31 + Math.sin(nx * Math.PI) * 0.1);
    return Math.abs(ly - center) <= halfH;
  }

  function isNearStripPlacement(x, y) {
    if (isInsideStripShape(x, y)) return true;
    if (!isTouchMode()) return false;
    return (
      x >= strip.x - 16 &&
      x <= strip.x + strip.w + 16 &&
      y >= strip.y - 16 &&
      y <= strip.y + strip.h + 16
    );
  }

  function canGrabStripTab(x, y) {
    const pad = isTouchMode() ? 18 : 6;
    const minX = strip.x + strip.w * (isTouchMode() ? 0.5 : 0.6);
    const maxX = strip.x + strip.w + pad;
    const minY = strip.y - pad;
    const maxY = strip.y + strip.h + pad;
    if (x < minX || x > maxX || y < minY || y > maxY) return false;
    return isTouchMode() ? true : isInsideStripShape(x, y);
  }

  function drawStripPath(targetCtx, x, y, w, h) {
    if (activeArea === "nose") {
      targetCtx.beginPath();
      targetCtx.moveTo(x + w * 0.03, y + h * 0.45);
      targetCtx.bezierCurveTo(x + w * 0.16, y + h * 0.1, x + w * 0.34, y + h * 0.16, x + w * 0.5, y + h * 0.06);
      targetCtx.bezierCurveTo(x + w * 0.66, y + h * 0.16, x + w * 0.84, y + h * 0.1, x + w * 0.97, y + h * 0.45);
      targetCtx.bezierCurveTo(x + w * 1.0, y + h * 0.72, x + w * 0.82, y + h * 0.95, x + w * 0.67, y + h * 0.78);
      targetCtx.quadraticCurveTo(x + w * 0.5, y + h * 0.68, x + w * 0.33, y + h * 0.78);
      targetCtx.bezierCurveTo(x + w * 0.18, y + h * 0.95, x + w * 0.0, y + h * 0.72, x + w * 0.03, y + h * 0.45);
      targetCtx.closePath();
      return;
    }

    if (activeArea === "forehead") {
      targetCtx.beginPath();
      targetCtx.moveTo(x + w * 0.04, y + h * 0.34);
      targetCtx.quadraticCurveTo(x + w * 0.5, y - h * 0.04, x + w * 0.96, y + h * 0.34);
      targetCtx.quadraticCurveTo(x + w * 1.01, y + h * 0.56, x + w * 0.94, y + h * 0.82);
      targetCtx.quadraticCurveTo(x + w * 0.5, y + h * 0.64, x + w * 0.06, y + h * 0.82);
      targetCtx.quadraticCurveTo(x - w * 0.01, y + h * 0.56, x + w * 0.04, y + h * 0.34);
      targetCtx.closePath();
      return;
    }

    if (activeArea === "chin") {
      targetCtx.beginPath();
      targetCtx.moveTo(x + w * 0.05, y + h * 0.24);
      targetCtx.quadraticCurveTo(x + w * 0.5, y + h * 0.4, x + w * 0.95, y + h * 0.24);
      targetCtx.quadraticCurveTo(x + w * 1.01, y + h * 0.54, x + w * 0.91, y + h * 0.78);
      targetCtx.quadraticCurveTo(x + w * 0.5, y + h * 1.04, x + w * 0.09, y + h * 0.78);
      targetCtx.quadraticCurveTo(x - w * 0.01, y + h * 0.54, x + w * 0.05, y + h * 0.24);
      targetCtx.closePath();
      return;
    }

    // cheek: plester ergonomis oval lembut
    targetCtx.beginPath();
    targetCtx.moveTo(x + w * 0.06, y + h * 0.36);
    targetCtx.quadraticCurveTo(x + w * 0.5, y + h * 0.05, x + w * 0.94, y + h * 0.28);
    targetCtx.quadraticCurveTo(x + w * 1.01, y + h * 0.56, x + w * 0.92, y + h * 0.78);
    targetCtx.quadraticCurveTo(x + w * 0.5, y + h * 0.96, x + w * 0.08, y + h * 0.76);
    targetCtx.quadraticCurveTo(x - w * 0.01, y + h * 0.56, x + w * 0.06, y + h * 0.36);
    targetCtx.closePath();
  }

  // --- Helper Noise untuk Sel Kulit Organik ---
  function makeCoarseGrid(gw, gh, rng) {
    const arr = new Float32Array(gw * gh);
    for (let i = 0; i < arr.length; i++) arr[i] = rng() * 2 - 1;
    return arr;
  }

  function sampleBilinear(grid, gw, gh, u, v) {
    const gx = clamp(u, 0, 1) * (gw - 1);
    const gy = clamp(v, 0, 1) * (gh - 1);
    const x0 = gx | 0;
    const y0 = gy | 0;
    const x1 = Math.min(x0 + 1, gw - 1);
    const y1 = Math.min(y0 + 1, gh - 1);
    const fx = gx - x0;
    const fy = gy - y0;
    const i00 = y0 * gw + x0;
    const i10 = y0 * gw + x1;
    const i01 = y1 * gw + x0;
    const i11 = y1 * gw + x1;
    return lerp(lerp(grid[i00], grid[i10], fx), lerp(grid[i01], grid[i11], fx), fy);
  }

  // --- ENGINE 3D HEIGHTMAP & NORMAL MAPPING (4 AREA WAJAH) ---
  function bakeSkinTexture() {
    const tone = SKIN_TONES[toneIndex];
    const rng = createRng(textureSeed);
    const total = W * H;

    const macroH = new Float32Array(total);
    const microH = new Float32Array(total);
    const poreH = new Float32Array(total);
    const poreAO = new Float32Array(total);
    const nostrilMask = new Float32Array(total);
    const lipMaskArr = activeArea === "chin" ? new Float32Array(total) : null;
    const creaseAO = new Float32Array(total);
    const sheenMask = new Float32Array(total);
    const rednessMask = new Float32Array(total);
    const patchArr = new Float32Array(total);

    const gw1 = 36, gh1 = 27;
    const gw2 = 72, gh2 = 54;
    const warpGridX = makeCoarseGrid(gw1, gh1, rng);
    const warpGridY = makeCoarseGrid(gw1, gh1, rng);
    const colorGrid = makeCoarseGrid(gw2, gh2, rng);

    const cosN = Math.cos(0.34);
    const sinN = Math.sin(0.34);

    // 1. Hitung Heightmap sesuai anatomi area yang dipilih
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1);

      const by = clamp(y, 20, 274);
      const bt = (by - 20) / 254;
      const sbt = bt * bt * (3 - 2 * bt);
      const bw = 42 - 9.5 * Math.sin(sbt * Math.PI * 0.88) + sbt * 12;
      const bHeight = 0.34 + 0.14 * sbt;
      const bdy = (y - by) / 56;
      const bdy2 = bdy * bdy * 1.35;

      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        const u = x / (W - 1);
        let h = 0.18;
        let reliefZone = 0.7;

        if (activeArea === "nose") {
          const fx = (x - 360) / 360;
          const fy = (y - 270) / 270;
          h = 0.18 * (1 - fx * fx * 0.58) - fy * fy * 0.04;

          const chLX = (x - 135) / 185, chLY = (y - 318) / 160;
          const chRX = (x - 585) / 185, chRY = (y - 318) / 160;
          h += 0.17 * Math.exp(-(chLX * chLX + chLY * chLY));
          h += 0.17 * Math.exp(-(chRX * chRX + chRY * chRY));

          const eyLX = (x - 246) / 68, eyLY = (y - 118) / 50;
          const eyRX = (x - 474) / 68, eyRY = (y - 118) / 50;
          const eyeDip = Math.exp(-(eyLX * eyLX + eyLY * eyLY)) + Math.exp(-(eyRX * eyRX + eyRY * eyRY));
          h -= 0.075 * eyeDip;

          const bx = (x - 360) / bw;
          h += bHeight * Math.exp(-(bx * bx * 1.15 + bdy2));

          const tpx = (x - 360) / 61, tpy = (y - 290) / 49;
          const tip = 0.44 * Math.exp(-(tpx * tpx + tpy * tpy));
          h += tip;

          const wlX = ((x - 282) * 0.976 - (y - 324) * 0.218) / 46;
          const wlY = ((x - 282) * 0.218 + (y - 324) * 0.976) / 34;
          const wrX = ((x - 438) * 0.976 + (y - 324) * 0.218) / 46;
          const wrY = (-(x - 438) * 0.218 + (y - 324) * 0.976) / 34;
          h += 0.31 * Math.exp(-(wlX * wlX + wlY * wlY)) + 0.31 * Math.exp(-(wrX * wrX + wrY * wrY));

          const colX = (x - 360) / 17, colY = (y - 344) / 26;
          h += 0.21 * Math.exp(-(colX * colX + colY * colY));

          const angL = Math.atan2(y - 318, 296 - x);
          const radL = Math.hypot((x - 296) * 0.94, (y - 318) * 1.04);
          const grooveL = Math.exp(-Math.pow((radL - 59) / 9.5, 2)) * Math.exp(-Math.pow((angL - 0.16) / 0.72, 2));

          const angR = Math.atan2(y - 318, x - 424);
          const radR = Math.hypot((x - 424) * 0.94, (y - 318) * 1.04);
          const grooveR = Math.exp(-Math.pow((radR - 59) / 9.5, 2)) * Math.exp(-Math.pow((angR - 0.16) / 0.72, 2));
          h -= 0.095 * (grooveL + grooveR);

          const phX = (x - 360) / 18, phY = (y - 454) / 62;
          const philtrum = Math.exp(-(phX * phX + phY * phY));
          h -= 0.068 * philtrum;
          h += 0.032 * (
            Math.exp(-(((x - 338) / 11) ** 2 + ((y - 454) / 56) ** 2)) +
            Math.exp(-(((x - 382) / 11) ** 2 + ((y - 454) / 56) ** 2))
          );

          const underShadow = Math.exp(-(((x - 360) / 96) ** 2 + ((y - 385) / 30) ** 2));

          const ndxL = x - 315, ndyL = y - 356;
          const nlX = (ndxL * cosN - ndyL * sinN) / 26;
          const nlY = (ndxL * sinN + ndyL * cosN) / 14.5;
          const ndL = Math.hypot(nlX, nlY);

          const ndxR = x - 405, ndyR = y - 356;
          const nrX = (ndxR * cosN + ndyR * sinN) / 26;
          const nrY = (-ndxR * sinN + ndyR * cosN) / 14.5;
          const ndR = Math.hypot(nrX, nrY);

          h -= 0.36 * (Math.exp(-Math.pow(ndL, 2.7)) + Math.exp(-Math.pow(ndR, 2.7)));
          h += 0.04 * (
            Math.exp(-Math.pow((ndL - 1.24) / 0.26, 2)) * smoothstep(0.95, 1.15, ndL) +
            Math.exp(-Math.pow((ndR - 1.24) / 0.26, 2)) * smoothstep(0.95, 1.15, ndR)
          );

          nostrilMask[idx] = clamp(smoothstep(1.06, 0.56, ndL) + smoothstep(1.06, 0.56, ndR), 0, 1);
          creaseAO[idx] = clamp(0.28 * (grooveL + grooveR) + 0.34 * underShadow + 0.14 * eyeDip + 0.12 * philtrum, 0, 0.65);

          const sZone = Math.exp(-(((x - 356) / 68) ** 2 + ((y - 228) / 138) ** 2));
          const sTip = Math.exp(-(((x - 354) / 48) ** 2 + ((y - 278) / 42) ** 2));
          const sWing = 0.55 * (Math.exp(-(wlX * wlX + wlY * wlY)) + Math.exp(-(wrX * wrX + wrY * wrY)));
          sheenMask[idx] = clamp(0.26 + 0.58 * sZone + 0.52 * sTip + 0.35 * sWing, 0, 1.15) * (1 - nostrilMask[idx]);
          rednessMask[idx] = clamp(
            0.38 * (Math.exp(-(chLX * chLX + chLY * chLY)) + Math.exp(-(chRX * chRX + chRY * chRY))) +
            0.26 * (grooveL + grooveR) + 0.14 * sTip,
            0, 0.68
          );
          reliefZone = clamp(sZone + sTip, 0, 1);
        } else if (activeArea === "forehead") {
          const fx = (x - 360) / 360;
          const fy = (y - 245) / 270;
          h = 0.28 * (1 - fx * fx * 0.72) - fy * fy * 0.08;

          // Tonjolan frontal lembut kanan-kiri dahi
          const bossL = Math.exp(-(((x - 268) / 135) ** 2 + ((y - 210) / 92) ** 2));
          const bossR = Math.exp(-(((x - 452) / 135) ** 2 + ((y - 210) / 92) ** 2));
          h += 0.08 * (bossL + bossR);

          // Pelipis sedikit cekung di tepi atas kiri/kanan
          const tempL = Math.exp(-(((x - 52) / 86) ** 2 + ((y - 240) / 145) ** 2));
          const tempR = Math.exp(-(((x - 668) / 86) ** 2 + ((y - 240) / 145) ** 2));
          h -= 0.085 * (tempL + tempR);

          // Lengkung tulang alis (supraorbital ridge)
          const yBL = foreheadBrowY(x, -1);
          const yBR = foreheadBrowY(x, 1);
          const browMaskL = smoothstep(340, 290, x) * smoothstep(55, 118, x);
          const browMaskR = smoothstep(380, 430, x) * smoothstep(665, 602, x);
          h += 0.085 * Math.exp(-Math.pow((y - yBL) / 24, 2)) * browMaskL;
          h += 0.085 * Math.exp(-Math.pow((y - yBR) / 24, 2)) * browMaskR;

          // Cekungan lembut bawah alis
          const dipL = smoothstep(yBL + 8, yBL + 54, y) * browMaskL;
          const dipR = smoothstep(yBR + 8, yBR + 54, y) * browMaskR;
          h -= 0.13 * (dipL + dipR);

          // Pangkal hidung halus di bawah tengah
          h += 0.1 * Math.exp(-(((x - 360) / 48) ** 2 + ((y - 512) / 56) ** 2));

          // Garis ekspresi dahi sangat halus
          const centerMask = Math.exp(-(((x - 360) / 205) ** 2));
          const wave = Math.sin((y - 160) * 0.11 + Math.cos((x - 360) * 0.01) * 0.5);
          h -= 0.0085 * Math.exp(-(((y - 216) / 78) ** 2)) * centerMask * (1 - wave * wave);

          const hairEdgeAO = smoothstep(105, 8, y) * 0.3;
          creaseAO[idx] = clamp(0.28 * (dipL + dipR) + 0.12 * (tempL + tempR) + hairEdgeAO, 0, 0.58);

          const tZone = Math.exp(-(((x - 356) / 145) ** 2 + ((y - 224) / 108) ** 2));
          sheenMask[idx] = clamp(0.22 + 0.54 * tZone + 0.25 * (bossL + bossR), 0, 1.0);
          rednessMask[idx] = clamp(0.16 * tZone + 0.1 * (tempL + tempR), 0, 0.35);
          reliefZone = clamp(0.45 + 0.55 * tZone, 0, 1);
        } else if (activeArea === "chin") {
          const fx = (x - 360) / 360;
          h = 0.22 * (1 - fx * fx * 0.85);

          // Rahang bawah turun lembut ke arah leher
          const jawCurveY = 408 - 0.00145 * (x - 360) * (x - 360);
          const belowJaw = smoothstep(jawCurveY - 12, jawCurveY + 42, y);
          h -= 0.25 * belowJaw;

          // Bantalan dagu bulat (mentum)
          const cx = (x - 360) / 140;
          const cy = (y - 284) / 96;
          const chinPad = Math.exp(-(cx * cx + cy * cy));
          h += 0.35 * chinPad;

          // Lipatan mentolabial di bawah bibir
          const creaseY = 148 + 0.00072 * (x - 360) * (x - 360);
          const groove = Math.exp(-Math.pow((y - creaseY) / 21, 2)) * Math.exp(-Math.pow((x - 360) / 155, 2));
          h -= 0.11 * groove;

          // Bibir bawah lembut di bagian atas layar
          const lipCurveY = 92 + 0.00095 * (x - 360) * (x - 360);
          const lipHoriz = Math.exp(-Math.pow((x - 360) / 165, 2) * 1.15);
          const lipMask = smoothstep(lipCurveY + 12, lipCurveY - 18, y) * lipHoriz;
          h += 0.175 * lipMask;
          lipMaskArr[idx] = lipMask;

          creaseAO[idx] = clamp(0.32 * groove + 0.44 * belowJaw, 0, 0.68);
          sheenMask[idx] = clamp(0.2 + 0.58 * chinPad + 0.52 * lipMask, 0, 1.12);
          rednessMask[idx] = clamp(0.2 * chinPad + 0.16 * groove, 0, 0.44);
          reliefZone = clamp(0.42 + 0.58 * chinPad, 0, 1) * (1 - lipMask * 0.75);
        } else {
          // cheek (pipi)
          h = 0.2;

          // Sisi hidung samar di tepi kiri atas
          const sideNose = smoothstep(148, 24, x) * Math.exp(-Math.pow((y - 175) / 145, 2));
          h += 0.25 * sideNose;

          // Lipatan nasolabial halus di tepi kiri bawah
          const foldX = 148 - (y - 165) * 0.2 + Math.sin(y * 0.01) * 12;
          const nlDist = (x - foldX) / 22;
          const nlGroove = Math.exp(-nlDist * nlDist) * smoothstep(95, 190, y) * smoothstep(525, 435, y);
          h -= 0.115 * nlGroove;

          // Tulang pipi diagonal (zygomatic arch)
          const yLine = 248 - (x - 240) * 0.21;
          const zygDist = (y - yLine) / 96;
          const zyg = Math.exp(-zygDist * zygDist) * Math.exp(-Math.pow((x - 368) / 240, 2));
          h += 0.28 * zyg;

          // Apel pipi lembut
          const apple = Math.exp(-(((x - 275) / 128) ** 2 + ((y - 294) / 118) ** 2));
          h += 0.18 * apple;

          // Area bawah mata lembut di atas & rahang bawah
          const underEye = smoothstep(138, 12, y) * smoothstep(125, 230, x);
          h -= 0.068 * underEye;
          const lowerDrop = smoothstep(388, 520, y);
          h -= 0.15 * lowerDrop;

          creaseAO[idx] = clamp(0.36 * nlGroove + 0.18 * underEye + 0.22 * lowerDrop, 0, 0.58);
          sheenMask[idx] = clamp(0.22 + 0.56 * zyg + 0.42 * apple, 0, 1.05);
          rednessMask[idx] = clamp(0.38 * apple + 0.24 * zyg, 0, 0.6);
          reliefZone = clamp(0.45 + 0.55 * (apple + zyg * 0.6), 0, 1);
        }

        macroH[idx] = h;

        // Pola sel kulit mikro organik (sulci cutis)
        const wx = sampleBilinear(warpGridX, gw1, gh1, u, v);
        const wy = sampleBilinear(warpGridY, gw1, gh1, u, v);
        const qx = x + wx * 9.5;
        const qy = y + wy * 9.5;

        const c1 = Math.abs(Math.sin(qx * 0.21 + qy * 0.13));
        const c2 = Math.abs(Math.sin(qx * -0.19 + qy * 0.16 + 0.7));
        const c3 = Math.abs(Math.sin(qx * 0.04 + qy * 0.23 + 1.4));
        const coarseCell = Math.pow(Math.min(c1, Math.min(c2, c3)), 0.36);

        const f1 = Math.abs(Math.sin((x + wy * 4) * 0.44 + (y + wx * 4) * 0.28));
        const f2 = Math.abs(Math.sin((x - wy * 4) * -0.36 + (y + wx * 4) * 0.38 + 0.9));
        const fineCell = Math.pow(Math.min(f1, f2), 0.45);

        const reliefAmp = lerp(0.55, 1.0, reliefZone) * (1 - nostrilMask[idx]);
        microH[idx] = (coarseCell * 0.64 + fineCell * 0.36) * reliefAmp;
        patchArr[idx] = sampleBilinear(colorGrid, gw2, gh2, u, v);
      }
    }

    // 2. Lubangi pori 3D langsung ke heightmap poreH[] sesuai area
    const stampPore = (px, py, r, depth) => {
      const x0 = Math.max(0, Math.floor(px - r * 1.4));
      const x1 = Math.min(W - 1, Math.ceil(px + r * 1.4));
      const y0 = Math.max(0, Math.floor(py - r * 1.4));
      const y1 = Math.min(H - 1, Math.ceil(py + r * 1.4));
      const invR = 1 / r;
      for (let yy = y0; yy <= y1; yy++) {
        const dy = (yy - py) * invR;
        const dy2 = dy * dy;
        for (let xx = x0; xx <= x1; xx++) {
          const dx = (xx - px) * invR;
          const d2 = dx * dx + dy2;
          if (d2 >= 1.96) continue;
          const pIdx = yy * W + xx;
          if (nostrilMask[pIdx] > 0.35) continue;
          if (lipMaskArr && lipMaskArr[pIdx] > 0.25) continue;
          const pit = Math.exp(-d2 * 2.1);
          const rim = d2 > 0.55 ? 0.14 * Math.exp(-Math.pow(Math.sqrt(d2) - 1.08, 2) * 9) : 0;
          poreH[pIdx] -= depth * pit;
          poreH[pIdx] += depth * rim;
          if (pit > 0.12) {
            poreAO[pIdx] = Math.min(1, poreAO[pIdx] + pit * depth * 0.72);
          }
        }
      }
    };

    const poreCount = activeArea === "nose" ? 1180 : 1020;
    for (let i = 0; i < poreCount; i++) {
      const px = 36 + rng() * (W - 72);
      const py = 30 + rng() * (H - 60);
      if (isInNostril(px, py, 5)) continue;
      if (activeArea === "forehead" && (py < 92 || py > 405)) continue;
      if (activeArea === "chin" && (py < 138 || py > 410)) continue;

      const onTarget = isInsideActiveArea(px, py);
      if (!onTarget && rng() > 0.42) continue;

      let r = onTarget ? 1.4 + rng() * 1.7 : 0.95 + rng() * 1.05;
      let depth = onTarget ? 0.46 + rng() * 0.44 : 0.22 + rng() * 0.22;
      if (activeArea === "nose" && onTarget) {
        r += 0.18;
        depth += 0.08;
      } else if (activeArea === "cheek" && px < 370 && onTarget) {
        r += 0.14;
        depth += 0.05;
      }
      stampPore(px, py, r, depth);
    }

    // 3. Normal-Map Lighting + Subsurface Scattering + Specular T-Zone
    const img = sCtx.createImageData(W, H);
    const data = img.data;

    const lxRaw = -0.46, lyRaw = -0.56, lzRaw = 0.69;
    const lLen = Math.hypot(lxRaw, lyRaw, lzRaw);
    const Lx = lxRaw / lLen, Ly = lyRaw / lLen, Lz = lzRaw / lLen;

    const flLen = Math.hypot(0.55, 0.22, 0.8);
    const Fx = 0.55 / flLen, Fy = 0.22 / flLen, Fz = 0.8 / flLen;

    const hxRaw = Lx, hyRaw = Ly, hzRaw = Lz + 1;
    const hLen = Math.hypot(hxRaw, hyRaw, hzRaw);
    const Hx = hxRaw / hLen, Hy = hyRaw / hLen, Hz = hzRaw / hLen;

    const lipR = clamp(tone.base[0] * 0.9 + 18, 0, 255);
    const lipG = clamp(tone.base[1] * 0.68, 0, 255);
    const lipB = clamp(tone.base[2] * 0.69, 0, 255);

    for (let y = 0; y < H; y++) {
      const ym = y > 0 ? y - 1 : y;
      const yp = y < H - 1 ? y + 1 : y;
      const vy = (y - 266) / 435;

      for (let x = 0; x < W; x++) {
        const xm = x > 0 ? x - 1 : x;
        const xp = x < W - 1 ? x + 1 : x;
        const idx = y * W + x;

        const mDx = (macroH[y * W + xm] - macroH[y * W + xp]) * 64;
        const mDy = (macroH[ym * W + x] - macroH[yp * W + x]) * 64;
        const cDx = (microH[y * W + xm] - microH[y * W + xp]) * 0.44;
        const cDy = (microH[ym * W + x] - microH[yp * W + x]) * 0.44;
        const pDx = (poreH[y * W + xm] - poreH[y * W + xp]) * 0.72;
        const pDy = (poreH[ym * W + x] - poreH[yp * W + x]) * 0.72;

        const nxRaw = mDx + cDx + pDx;
        const nyRaw = mDy + cDy + pDy;
        const nInv = 1 / Math.hypot(nxRaw, nyRaw, 1);
        const nx = nxRaw * nInv;
        const ny = nyRaw * nInv;
        const nz = nInv;

        const ndotl = nx * Lx + ny * Ly + nz * Lz;
        const diff = clamp((ndotl + 0.4) / 1.4, 0, 1);
        const fill = clamp(nx * Fx + ny * Fy + nz * Fz, 0, 1);
        const sssFactor = Math.exp(-Math.pow((ndotl - 0.14) / 0.42, 2));

        const ndoth = Math.max(0, nx * Hx + ny * Hy + nz * Hz);
        const sh = sheenMask[idx];
        const specBroad = Math.pow(ndoth, 16) * sh * 0.2;
        const specSharp = Math.pow(ndoth, 62) * sh * 0.24;

        const vx = (x - 360) / 455;
        const vig = clamp(1 - Math.max(0, vx * vx + vy * vy - 0.22) * 0.54, 0.5, 1);
        const ao = (1 - creaseAO[idx]) * (1 - poreAO[idx] * 0.48);

        const patch = patchArr[idx];
        const grain = (rng() - 0.5) * 4.5;
        const rm = rednessMask[idx];
        let ar = lerp(tone.base[0], tone.rosy[0], rm * 0.48) + patch * 10 + grain;
        let ag = lerp(tone.base[1], tone.rosy[1], rm * 0.48) + patch * 7.5 + grain * 0.9;
        let ab = lerp(tone.base[2], tone.rosy[2], rm * 0.48) + patch * 6 + grain * 0.8;

        if (lipMaskArr && lipMaskArr[idx] > 0.001) {
          const lm = lipMaskArr[idx] * 0.82;
          ar = lerp(ar, lipR, lm);
          ag = lerp(ag, lipG, lm);
          ab = lerp(ab, lipB, lm);
        }

        const cellShade = lerp(0.92, 1.03, microH[idx]);
        const light = (0.22 + diff * 0.83 + fill * 0.15) * ao * cellShade;

        let r = ar * light + tone.sss[0] * sssFactor * ao + (specBroad + specSharp) * 255;
        let g = ag * light + tone.sss[1] * sssFactor * ao + (specBroad * 0.95 + specSharp * 0.98) * 246;
        let b = ab * light + tone.sss[2] * sssFactor * ao + (specBroad * 0.88 + specSharp * 0.95) * 238;

        const nm = nostrilMask[idx];
        if (nm > 0.001) {
          const depthNoise = 0.85 + rng() * 0.18;
          r = lerp(r, 26 * depthNoise, nm * 0.92);
          g = lerp(g, 13 * depthNoise, nm * 0.92);
          b = lerp(b, 10 * depthNoise, nm * 0.92);
        }

        const p = idx * 4;
        data[p] = clamp(r * vig, 0, 255);
        data[p + 1] = clamp(g * vig, 0, 255);
        data[p + 2] = clamp(b * vig, 0, 255);
        data[p + 3] = 255;
      }
    }
    sCtx.putImageData(img, 0, 0);

    // 4. Detail anatomis permukaan khusus tiap area
    if (activeArea === "forehead") {
      // Garis rambut halus di tepi atas dahi
      sCtx.save();
      const hg = sCtx.createLinearGradient(0, 0, 0, 92);
      hg.addColorStop(0, rgb(tone.hair, 0.72));
      hg.addColorStop(0.55, rgb(tone.hair, 0.25));
      hg.addColorStop(1, rgb(tone.hair, 0));
      sCtx.fillStyle = hg;
      sCtx.fillRect(0, 0, W, 94);

      sCtx.lineCap = "round";
      for (let i = 0; i < 340; i++) {
        const hx = rng() * W;
        const arch = Math.pow((hx - 360) / 360, 2) * 28;
        const len = 34 + arch + rng() * 44;
        sCtx.strokeStyle = rgb(tone.hair, 0.2 + rng() * 0.36);
        sCtx.lineWidth = 0.9 + rng() * 1.4;
        sCtx.beginPath();
        sCtx.moveTo(hx, -4);
        sCtx.quadraticCurveTo(hx + (hx < 360 ? -8 : 8) + (rng() - 0.5) * 14, len * 0.5, hx + (rng() - 0.5) * 22, len);
        sCtx.stroke();
      }

      // Alis lembut kiri dan kanan di tepi bawah
      [-1, 1].forEach((side) => {
        sCtx.save();
        sCtx.filter = "blur(6px)";
        sCtx.strokeStyle = rgb(tone.hair, 0.24);
        sCtx.lineWidth = 22;
        sCtx.lineCap = "round";
        sCtx.beginPath();
        const xStart = side < 0 ? 74 : 408;
        const xEnd = side < 0 ? 312 : 646;
        for (let x = xStart; x <= xEnd; x += 12) {
          const y = foreheadBrowY(x, side);
          if (x === xStart) sCtx.moveTo(x, y);
          else sCtx.lineTo(x, y);
        }
        sCtx.stroke();
        sCtx.restore();

        for (let i = 0; i < 120; i++) {
          const u = rng();
          const x = side < 0 ? lerp(312, 74, u) : lerp(408, 646, u);
          const cy = foreheadBrowY(x, side) + (rng() - 0.5) * 16;
          const ang = side < 0
            ? lerp(-1.1, -2.75, u)
            : lerp(-2.05, -0.4, u);
          const len = 10 + rng() * 10;
          sCtx.strokeStyle = rgb(tone.hair, 0.18 + rng() * 0.28);
          sCtx.lineWidth = 0.8 + rng() * 0.65;
          sCtx.beginPath();
          sCtx.moveTo(x, cy);
          sCtx.lineTo(x + Math.cos(ang) * len, cy + Math.sin(ang) * len);
          sCtx.stroke();
        }
      });
      sCtx.restore();
    } else if (activeArea === "chin") {
      // Garis halus bibir bawah yang lembut & alami
      sCtx.save();
      sCtx.lineCap = "round";
      for (let i = 0; i < 95; i++) {
        const lx = 200 + rng() * 320;
        const maxY = 82 + 0.0007 * (lx - 360) * (lx - 360);
        const startY = 8 + rng() * 24;
        const endY = startY + 24 + rng() * Math.max(12, maxY - startY - 12);
        sCtx.strokeStyle = "rgba(95, 42, 42, 0.1)";
        sCtx.lineWidth = 0.9;
        sCtx.beginPath();
        sCtx.moveTo(lx, startY);
        sCtx.quadraticCurveTo(lx + (lx < 360 ? -3 : 3), (startY + endY) * 0.5, lx, endY);
        sCtx.stroke();
      }
      // Kilau halus alami di bibir bawah
      sCtx.globalCompositeOperation = "screen";
      sCtx.filter = "blur(6px)";
      sCtx.fillStyle = "rgba(255, 240, 236, 0.22)";
      sCtx.beginPath();
      sCtx.ellipse(342, 46, 48, 12, -0.05, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.restore();
    }

    // 5. Pantulan studio ring-light halus sesuai posisi puncak area
    const rl = AREA_CONFIG[activeArea].ringLight;
    sCtx.save();
    sCtx.globalCompositeOperation = "screen";
    sCtx.filter = "blur(3.5px)";
    sCtx.strokeStyle = "rgba(255, 248, 240, 0.16)";
    sCtx.lineWidth = 4.5;
    sCtx.beginPath();
    sCtx.arc(rl.x, rl.y, rl.r, rl.a0, rl.a1);
    sCtx.stroke();
    sCtx.restore();

    // 6. Rambut tipis alami (vellus hair)
    sCtx.save();
    sCtx.lineCap = "round";
    for (let i = 0; i < 110; i++) {
      const hx = 90 + rng() * 540;
      const hy = 95 + rng() * 360;
      if (isInNostril(hx, hy, 12)) continue;
      if (activeArea === "nose" && Math.abs(hx - 360) < 38 && hy > 240 && hy < 340) continue;
      if (activeArea === "chin" && hy < 145) continue;
      if (activeArea === "forehead" && hy > 395) continue;
      const dir = activeArea === "cheek" ? 1 : hx < 360 ? -1 : 1;
      const len = 5 + rng() * 9;
      sCtx.strokeStyle = rgb(tone.fuzz, 0.14 + rng() * 0.11);
      sCtx.lineWidth = 0.68;
      sCtx.beginPath();
      sCtx.moveTo(hx, hy);
      sCtx.quadraticCurveTo(hx + dir * len * 0.5, hy + 2, hx + dir * len, hy + 4.5 + rng() * 3);
      sCtx.stroke();
    }
    sCtx.restore();

    // 7. Efek bokeh depth-of-field makro (fokus tajam di area target, lembut di tepi)
    try {
      const blurCanvas = document.createElement("canvas");
      blurCanvas.width = W;
      blurCanvas.height = H;
      const bCtx = blurCanvas.getContext("2d");
      bCtx.filter = "blur(4.5px)";
      bCtx.drawImage(skinCanvas, 0, 0);
      bCtx.filter = "none";

      bCtx.globalCompositeOperation = "destination-in";
      const mask = bCtx.createRadialGradient(360, 270, 185, 360, 270, 420);
      mask.addColorStop(0, "rgba(0,0,0,0)");
      mask.addColorStop(0.65, "rgba(0,0,0,0.38)");
      mask.addColorStop(1, "rgba(0,0,0,0.88)");
      bCtx.fillStyle = mask;
      bCtx.fillRect(0, 0, W, H);

      sCtx.drawImage(blurCanvas, 0, 0);
    } catch {
      // Abaikan bila browser lama tidak mendukung canvas filter
    }
  }

  // --- Pembuatan Komedo di Area Aktif ---
  function generatePores() {
    pores = [];
    const cfg = AREA_CONFIG[activeArea];
    const b = cfg.bounds;
    const rng = createRng(textureSeed + 101);
    const minDist = 18;

    const tryAdd = (x, y, type, size, customMinDist = minDist) => {
      if (!isInsideActiveArea(x, y)) return false;
      for (const p of pores) {
        if (dist(x, y, p.x, p.y) < customMinDist) return false;
      }
      pores.push({
        id: pores.length + 1,
        x,
        y,
        type,
        size,
        state: "clogged",
        softness: type === "deep" ? 0.18 : 0.92,
        pull: 0,
        pullAngle: -Math.PI / 2 + (rng() - 0.5) * 0.5,
        stuckToStrip: false,
        darkness: 0.72 + rng() * 0.28,
        shakeTimer: 0,
        sootheGlow: 0,
        hinted: false
      });
      return true;
    };

    cfg.clusters.forEach((c) => {
      let placed = 0;
      for (let t = 0; t < 45 && placed < 4; t++) {
        const px = c.x + (rng() - 0.5) * 48;
        const py = c.y + (rng() - 0.5) * 32;
        if (tryAdd(px, py, "cluster", 3.6 + rng() * 1.1, 13)) placed++;
      }
    });

    const spanX = b.x1 - b.x0;
    const spanY = b.y1 - b.y0;

    let count = 0;
    for (let t = 0; t < 320 && count < 9; t++) {
      if (tryAdd(b.x0 + rng() * spanX, b.y0 + rng() * spanY, "protruding", 4.6 + rng() * 1.4, 21)) count++;
    }

    count = 0;
    for (let t = 0; t < 320 && count < 9; t++) {
      if (tryAdd(b.x0 + rng() * spanX, b.y0 + rng() * spanY, "deep", 5.2 + rng() * 1.3, 21)) count++;
    }

    count = 0;
    for (let t = 0; t < 360 && count < 10; t++) {
      if (tryAdd(b.x0 + rng() * spanX, b.y0 + rng() * spanY, "surface", 4.1 + rng() * 1.3, 18)) count++;
    }
  }

  // --- Partikel Visual ---
  function spawnSteamParticle(x, y) {
    particles.push({
      kind: "steam",
      x: x + (Math.random() - 0.5) * 26,
      y: y + (Math.random() - 0.5) * 18,
      vx: (Math.random() - 0.5) * 16,
      vy: -26 - Math.random() * 22,
      r: 12 + Math.random() * 16,
      life: 0,
      maxLife: 0.8 + Math.random() * 0.45
    });
  }

  function spawnSparkle(x, y, color = "#e6fffa", amount = 6) {
    for (let i = 0; i < amount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 55;
      particles.push({
        kind: "sparkle",
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        r: 1.5 + Math.random() * 2.2,
        color,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25
      });
    }
  }

  function spawnPlugPop(pore) {
    particles.push({
      kind: "plug",
      x: pore.x,
      y: pore.y - pore.pull * 10,
      vx: (Math.random() - 0.5) * 45,
      vy: -70 - Math.random() * 40,
      r: pore.size,
      darkness: pore.darkness,
      rot: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 8,
      life: 0,
      maxLife: 0.55
    });
  }

  function spawnRipple(x, y, color = "rgba(99, 179, 237, 0.75)", maxR = 24) {
    ripples.push({ x, y, r: 3, maxR, color, life: 0, maxLife: 0.55 });
  }

  // --- Ekstraksi & Pembaruan Skor ---
  function extractPore(pore, bonusPoints = 100, emitPlug = true) {
    if (pore.state !== "clogged") return;
    pore.state = "extracted";
    pore.pull = 0;
    score += bonusPoints;
    calm = clamp(calm + 0.6, 40, 100);
    if (emitPlug) spawnPlugPop(pore);
    spawnSparkle(pore.x, pore.y, "#e6fffa", 5);
    sfx.pop(Math.min(4, Math.floor(score / 600)));
    updateHUD();
    checkProgress();
  }

  function soothePore(pore) {
    if (pore.state !== "extracted") return;
    pore.state = "soothed";
    pore.sootheGlow = 1;
    score += 40;
    calm = clamp(calm + 1.5, 40, 100);
    spawnRipple(pore.x, pore.y, "rgba(116, 224, 240, 0.85)", 22);
    spawnSparkle(pore.x, pore.y, "#90cdf4", 4);
    sfx.droplet();
    updateHUD();
    checkProgress();
  }

  function updateHUD() {
    const total = pores.length || 1;
    const extracted = pores.filter((p) => p.state !== "clogged").length;
    const soothed = pores.filter((p) => p.state === "soothed").length;

    scoreValEl.textContent = String(score);
    timerValEl.textContent = formatTime(elapsedSec);

    extractedTextEl.textContent = `${extracted} / ${total}`;
    extractedBarEl.style.width = `${(extracted / total) * 100}%`;

    soothedTextEl.textContent = `${soothed} / ${total}`;
    soothedBarEl.style.width = `${(soothed / total) * 100}%`;

    calmTextEl.textContent = `${Math.round(calm)}%`;
    calmBarEl.style.width = `${calm}%`;

    if (extracted === total && !gameEnded) {
      finishBtn.classList.remove("hidden");
    } else {
      finishBtn.classList.add("hidden");
    }
  }

  function checkProgress() {
    const total = pores.length;
    const extracted = pores.filter((p) => p.state !== "clogged").length;
    const soothed = pores.filter((p) => p.state === "soothed").length;

    if (extracted === total && !allExtractedNotified) {
      allExtractedNotified = true;
      if (soothed < total) {
        showHint("Semua komedo terangkat! Gunakan Serum Penenang atau klik Selesaikan.", 4.5);
      }
    }
    if (soothed === total && !gameEnded) {
      finishGame();
    }
  }

  function finishGame() {
    if (gameEnded) return;
    gameEnded = true;
    const total = pores.length;
    const extracted = pores.filter((p) => p.state !== "clogged").length;
    const soothed = pores.filter((p) => p.state === "soothed").length;
    const sootheRatio = total ? soothed / total : 0;

    let starCount = 1;
    if (extracted === total && sootheRatio >= 0.4) starCount = 2;
    if (extracted === total && sootheRatio >= 0.9 && calm >= 80) starCount = 3;

    winStarsEl.textContent = "★".repeat(starCount) + "☆".repeat(3 - starCount);
    winExtractedEl.textContent = `${extracted} / ${total}`;
    winSoothedEl.textContent = `${soothed} / ${total}`;
    winScoreEl.textContent = String(score);
    winTimeEl.textContent = formatTime(elapsedSec);
    winOverlay.classList.remove("hidden");
    sfx.chime();
    updateHUD();
  }

  function resetGame() {
    textureSeed = Math.floor(Math.random() * 99999);
    score = 0;
    calm = 95;
    elapsedSec = 0;
    gameEnded = false;
    allExtractedNotified = false;
    particles = [];
    ripples = [];
    pointer.grabbedPore = null;
    pointer.peelingStrip = false;
    syncStripToArea();
    stripStatusEl.classList.add("hidden");
    winOverlay.classList.add("hidden");

    bakeSkinTexture();
    generatePores();
    updateHUD();
    showHint(`Area ${AREA_CONFIG[activeArea].label} aktif! Mulai dengan Uap Wajah untuk melembutkan pori.`, 3.6);
  }

  // --- Interaksi Plester Pori ---
  function placeStrip() {
    strip.state = "setting";
    strip.setProgress = 0;
    strip.peelProgress = 0;
    strip.captured = [];
    sfx.softTick(240, 0.06);
    showHint("Plester menempel... gosok pelan agar lebih cepat siap dikelupas.", 2.8);
  }

  function collectStripTargets() {
    strip.captured = [];
    for (const p of pores) {
      if (p.state !== "clogged") continue;
      if (!isInsideStripShape(p.x, p.y)) continue;
      if (p.type === "cluster" || p.type === "surface" || p.softness >= 0.65) {
        strip.captured.push(p);
      }
    }
  }

  // --- Penggambaran Komedo & Pori ---
  function drawPore(p) {
    const tone = SKIN_TONES[toneIndex];
    const shakeX = p.shakeTimer > 0 ? Math.sin(p.shakeTimer * 52) * 2.1 : 0;
    const x = p.x + shakeX;
    const y = p.y;
    const r = p.size;

    ctx.save();

    if (p.state === "soothed") {
      const shrink = r * 0.42;
      ctx.fillStyle = rgb(tone.poreRim, 0.25);
      ctx.beginPath();
      ctx.ellipse(x, y, shrink, shrink * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      if (p.sootheGlow > 0.02) {
        const sg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.3);
        sg.addColorStop(0, `rgba(144, 224, 239, ${0.46 * p.sootheGlow})`);
        sg.addColorStop(1, "rgba(144, 224, 239, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(x, y, r * 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = `rgba(255, 255, 255, ${0.65 + p.sootheGlow * 0.3})`;
      ctx.beginPath();
      ctx.arc(x - shrink * 0.52, y - shrink * 0.46, 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(220, 248, 255, ${0.26 + p.sootheGlow * 0.3})`;
      ctx.beginPath();
      ctx.arc(x + shrink * 0.28, y + shrink * 0.24, shrink * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (p.state === "extracted") {
      const g = ctx.createRadialGradient(x - 0.8, y - 0.8, 0.4, x, y, r * 0.92);
      g.addColorStop(0, rgb(tone.deep, 0.65));
      g.addColorStop(0.72, rgb(tone.poreRim, 0.28));
      g.addColorStop(1, rgb(tone.poreRim, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.88, r * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = rgb(tone.highlight, 0.42);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(x + 0.4, y + 0.5, r * 0.72, 0.12, Math.PI * 0.92);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (p.type === "deep" && p.softness >= 0.65) {
      ctx.strokeStyle = "rgba(129, 230, 217, 0.62)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r + 2.8, 0, Math.PI * 2);
      ctx.stroke();
    }

    const cavGrad = ctx.createRadialGradient(x - r * 0.28, y - r * 0.28, 0.4, x, y, r * 1.24);
    cavGrad.addColorStop(0, rgb(tone.deep, 0.68));
    cavGrad.addColorStop(0.76, rgb(tone.poreRim, 0.34));
    cavGrad.addColorStop(1, rgb(tone.poreRim, 0));
    ctx.fillStyle = cavGrad;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.24, r * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = rgb(tone.highlight, 0.46);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x + 0.45, y + 0.55, r * 1.08, 0.12, Math.PI * 0.88);
    ctx.stroke();

    const lift = p.pull * (r * 2.55 + 5);
    const lx = x + Math.cos(p.pullAngle) * lift;
    const ly = y + Math.sin(p.pullAngle) * lift;

    if (p.pull > 0.04) {
      ctx.save();
      const midX = (x + lx) * 0.5 + Math.sin(p.pull * Math.PI) * (p.pullAngle > 0 ? -4.0 : 4.0);
      const midY = (y + ly) * 0.5 + 1.5;

      const plugLineGrad = ctx.createLinearGradient(x, y, lx, ly);
      plugLineGrad.addColorStop(0, "#f5ecd9");
      plugLineGrad.addColorStop(0.65, "#dfd0b0");
      plugLineGrad.addColorStop(1, "#705b46");

      ctx.strokeStyle = plugLineGrad;
      ctx.lineWidth = r * (1.3 - p.pull * 0.36);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(midX, midY, lx, ly);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
      ctx.lineWidth = Math.max(0.85, r * 0.25);
      ctx.beginPath();
      ctx.moveTo(x - 0.6, y - 0.25);
      ctx.quadraticCurveTo(midX - 0.6, midY - 0.25, lx - 0.6, ly - 0.25);
      ctx.stroke();
      ctx.restore();
    }

    const tipR = p.type === "protruding" ? r * 0.78 : r * 0.86;
    const tipX = p.type === "protruding" ? lx : lerp(x, lx, 0.9);
    const tipY = p.type === "protruding" ? ly - 1.2 : lerp(y, ly, 0.9);

    const shade = Math.round(lerp(88, 42, p.darkness));
    const plugGrad = ctx.createRadialGradient(
      tipX - tipR * 0.34,
      tipY - tipR * 0.34,
      0.4,
      tipX,
      tipY,
      tipR
    );
    plugGrad.addColorStop(0, `rgb(${shade + 56}, ${shade + 44}, ${shade + 32})`);
    plugGrad.addColorStop(0.55, `rgb(${shade + 14}, ${shade + 5}, ${shade - 4})`);
    plugGrad.addColorStop(1, `rgb(${Math.max(20, shade - 10)}, ${Math.max(15, shade - 15)}, ${Math.max(12, shade - 18)})`);

    ctx.fillStyle = plugGrad;
    ctx.beginPath();
    ctx.ellipse(tipX, tipY, tipR, tipR * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.type === "protruding" || p.type === "surface") {
      ctx.fillStyle = "rgba(255, 250, 240, 0.54)";
      ctx.beginPath();
      ctx.arc(tipX - tipR * 0.28, tipY - tipR * 0.28, tipR * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p.type === "deep" && p.softness < 0.65) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.arc(x, y, r + 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // --- Penggambaran Plester Pori ---
  function drawPoreStrip() {
    if (strip.state === "idle") {
      if (activeTool === "strip" && (pointer.inside || isCoarseDevice)) {
        ctx.save();
        ctx.globalAlpha = pointer.inside ? 0.42 : 0.3;
        drawStripPath(ctx, strip.x, strip.y, strip.w, strip.h);
        ctx.fillStyle = "#242c38";
        ctx.fill();
        ctx.strokeStyle = "#4fd1c5";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    const foldX = strip.x + strip.w * (1 - strip.peelProgress);

    ctx.save();
    ctx.beginPath();
    ctx.rect(strip.x - 10, strip.y - 10, Math.max(0, foldX - strip.x + 10), strip.h + 20);
    ctx.clip();

    ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3.5;

    drawStripPath(ctx, strip.x, strip.y, strip.w, strip.h);
    const bodyGrad = ctx.createLinearGradient(strip.x, strip.y, strip.x, strip.y + strip.h);
    const dryDark = strip.state === "setting" ? lerp(0.76, 0.98, strip.setProgress) : 0.98;
    bodyGrad.addColorStop(0, `rgba(48, 56, 70, ${dryDark})`);
    bodyGrad.addColorStop(0.45, `rgba(28, 33, 43, ${dryDark})`);
    bodyGrad.addColorStop(1, `rgba(18, 22, 30, ${dryDark})`);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = "rgba(255,255,255,0.055)";
    ctx.lineWidth = 1;
    for (let sx = strip.x + 10; sx < strip.x + strip.w; sx += 11) {
      ctx.beginPath();
      ctx.moveTo(sx, strip.y + 4);
      ctx.lineTo(sx - 6, strip.y + strip.h - 4);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(0,0,0,0.16)";
    for (let sy = strip.y + 10; sy < strip.y + strip.h; sy += 11) {
      ctx.beginPath();
      ctx.moveTo(strip.x + 6, sy);
      ctx.lineTo(strip.x + strip.w - 6, sy + 4);
      ctx.stroke();
    }

    if (strip.state === "ready" || strip.state === "peeling") {
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.beginPath();
      ctx.ellipse(strip.x + strip.w * 0.48, strip.y + strip.h * 0.34, strip.w * 0.32, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (strip.state === "peeling" && strip.peelProgress > 0.01) {
      const peeledW = Math.min(strip.w * strip.peelProgress, 134);

      ctx.save();
      const shadowG = ctx.createLinearGradient(foldX, 0, foldX + 30, 0);
      shadowG.addColorStop(0, "rgba(0,0,0,0.48)");
      shadowG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = shadowG;
      ctx.fillRect(foldX, strip.y + 10, 30, strip.h - 20);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(foldX, strip.y - 16, peeledW + 24, strip.h + 32);
      ctx.clip();

      ctx.translate(foldX * 2, 0);
      ctx.scale(-1, 1);
      drawStripPath(ctx, strip.x, strip.y, strip.w, strip.h);
      const backGrad = ctx.createLinearGradient(foldX - peeledW, strip.y, foldX, strip.y);
      backGrad.addColorStop(0, "#d9e0e8");
      backGrad.addColorStop(0.68, "#b7c2ce");
      backGrad.addColorStop(1, "#84909e");
      ctx.fillStyle = backGrad;
      ctx.fill();
      ctx.strokeStyle = "rgba(40,50,65,0.32)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      for (const cp of strip.captured) {
        if (cp.stuckToStrip && cp.x >= foldX) {
          ctx.fillStyle = "#dfd0b4";
          ctx.beginPath();
          ctx.ellipse(cp.x, cp.y - 2.2, cp.size * 0.56, cp.size * 1.24, 0.14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#3c3028";
          ctx.beginPath();
          ctx.arc(cp.x, cp.y + 2.2, cp.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Garis lipatan terang tepat di batas lipat plester (terpotong rapi sesuai bentuk strip)
      ctx.save();
      drawStripPath(ctx, strip.x, strip.y, strip.w, strip.h);
      ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,0.62)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(foldX, strip.y - 10);
      ctx.lineTo(foldX, strip.y + strip.h + 10);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    if (strip.state === "ready") {
      const pulse = (Math.sin(performance.now() * 0.008) + 1) * 0.5;
      const tabX = strip.x + strip.w - 16 - pulse * 8;
      const tabY = strip.y + strip.h * 0.52;
      ctx.save();
      ctx.fillStyle = `rgba(79, 209, 197, ${0.72 + pulse * 0.28})`;
      ctx.beginPath();
      ctx.arc(tabX, tabY, isCoarseDevice ? 18 : 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0e171e";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(tabX + 4, tabY - 5);
      ctx.lineTo(tabX - 4, tabY);
      ctx.lineTo(tabX + 4, tabY + 5);
      ctx.stroke();
      ctx.restore();
    }
  }

  // --- Penggambaran Dunia ---
  function drawWorldContent() {
    ctx.drawImage(skinCanvas, 0, 0);

    for (const rp of ripples) {
      const alpha = 1 - rp.life / rp.maxLife;
      ctx.save();
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of pores) {
      drawPore(p);
    }

    drawPoreStrip();

    for (const pt of particles) {
      const t = pt.life / pt.maxLife;
      const alpha = 1 - t;
      ctx.save();
      if (pt.kind === "steam") {
        const sg = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, pt.r);
        sg.addColorStop(0, `rgba(240, 252, 255, ${0.24 * alpha})`);
        sg.addColorStop(1, "rgba(240, 252, 255, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === "sparkle") {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === "plug") {
        ctx.globalAlpha = alpha;
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = "#e8dcc4";
        ctx.beginPath();
        ctx.ellipse(0, -3, pt.r * 0.55, pt.r * 1.18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3c3028";
        ctx.beginPath();
        ctx.arc(0, 3, pt.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // --- Penggambaran Alat Aktif ---
  function drawActiveTool() {
    if (!pointer.inside) return;
    const x = pointer.x;
    const y = pointer.y;

    const pressAmt = pointer.down ? 1 : 0;
    const shadowDist = lerp(12, 2.5, pressAmt);
    const shadowBlur = lerp(15, 4, pressAmt);

    if (pointer.down && (activeTool === "loop" || activeTool === "vacuum")) {
      const dimpleR = activeTool === "loop" ? 19 : 26;
      const dg = ctx.createRadialGradient(x, y, 2, x, y, dimpleR);
      dg.addColorStop(0, "rgba(38, 20, 12, 0.32)");
      dg.addColorStop(0.65, "rgba(38, 20, 12, 0.1)");
      dg.addColorStop(1, "rgba(255, 240, 225, 0.16)");
      ctx.save();
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(x, y, dimpleR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);

    const setContactShadow = () => {
      ctx.shadowColor = `rgba(0, 0, 0, ${lerp(0.28, 0.48, pressAmt)})`;
      ctx.shadowBlur = shadowBlur;
      ctx.shadowOffsetX = shadowDist * 0.55;
      ctx.shadowOffsetY = shadowDist;
    };

    const clearShadow = () => {
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    };

    if (activeTool === "steam") {
      ctx.strokeStyle = "rgba(180, 238, 245, 0.72)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      setContactShadow();
      ctx.rotate(-0.45);
      const bodyG = ctx.createLinearGradient(10, -9, 10, 9);
      bodyG.addColorStop(0, "#ffffff");
      bodyG.addColorStop(0.5, "#cbd5e1");
      bodyG.addColorStop(1, "#64748b");
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.roundRect(10, -8.5, 44, 17, 7);
      ctx.fill();
      ctx.fillStyle = "#4fd1c5";
      ctx.beginPath();
      ctx.roundRect(5, -10.5, 11, 21, 4);
      ctx.fill();
    } else if (activeTool === "tweezers") {
      const pinch = pointer.down ? 1.4 : 8.2;
      ctx.rotate(0.55);
      setContactShadow();

      ctx.fillStyle = createSteelGrad(ctx, 0, -10, 0, 10);
      ctx.beginPath();
      ctx.moveTo(0, -pinch * 0.5);
      ctx.quadraticCurveTo(36, -pinch - 3.5, 76, -2.5);
      ctx.lineTo(76, 1.5);
      ctx.quadraticCurveTo(36, -pinch + 1.5, 2, -pinch * 0.35 + 1.4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = createSteelGrad(ctx, 0, 10, 0, -10);
      ctx.beginPath();
      ctx.moveTo(0, pinch * 0.5);
      ctx.quadraticCurveTo(36, pinch + 3.5, 76, 2.5);
      ctx.lineTo(76, -1.5);
      ctx.quadraticCurveTo(36, pinch - 1.5, 2, pinch * 0.35 - 1.4);
      ctx.closePath();
      ctx.fill();

      clearShadow();
      ctx.strokeStyle = "rgba(255,255,255,0.92)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(1, -pinch * 0.5);
      ctx.quadraticCurveTo(22, -pinch * 0.85, 46, -pinch * 0.7);
      ctx.stroke();
    } else if (activeTool === "loop") {
      const press = pointer.down ? 0.92 : 1;
      ctx.scale(press, press);
      setContactShadow();

      ctx.strokeStyle = createSteelGrad(ctx, -12, -12, 12, 12);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(0.75);
      ctx.fillStyle = createSteelGrad(ctx, 11, -3.5, 11, 3.5);
      ctx.beginPath();
      ctx.roundRect(11, -3.8, 72, 7.6, 3);
      ctx.fill();

      clearShadow();
      ctx.strokeStyle = "rgba(40, 50, 62, 0.38)";
      ctx.lineWidth = 1;
      for (let kx = 36; kx <= 70; kx += 4.5) {
        ctx.beginPath();
        ctx.moveTo(kx, -3.3);
        ctx.lineTo(kx - 2.5, 3.3);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.72)";
      ctx.beginPath();
      ctx.moveTo(14, -1.8);
      ctx.lineTo(78, -1.8);
      ctx.stroke();
    } else if (activeTool === "strip") {
      setContactShadow();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1a202c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, pointer.down ? 6 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (activeTool === "vacuum") {
      if (pointer.down) {
        const pulse = (performance.now() * 0.015) % 1;
        ctx.strokeStyle = `rgba(129, 230, 217, ${1 - pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 32 * (1 - pulse * 0.65), 0, Math.PI * 2);
        ctx.stroke();
      }
      setContactShadow();
      const tipG = ctx.createRadialGradient(-4, -4, 1, 0, 0, 14);
      tipG.addColorStop(0, "rgba(255, 255, 255, 0.62)");
      tipG.addColorStop(0.7, "rgba(210, 224, 236, 0.25)");
      tipG.addColorStop(1, "rgba(180, 200, 218, 0.55)");
      ctx.fillStyle = tipG;
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(0.8);
      const collarG = ctx.createLinearGradient(14, -9, 14, 9);
      collarG.addColorStop(0, "#64748b");
      collarG.addColorStop(0.35, "#f1f5f9");
      collarG.addColorStop(1, "#334155");
      ctx.fillStyle = collarG;
      ctx.beginPath();
      ctx.roundRect(14, -9.5, 54, 19, 8);
      ctx.fill();
      clearShadow();
      ctx.fillStyle = pointer.down ? "#4fd1c5" : "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(24, -4, 22, 8, 4);
      ctx.fill();
    } else if (activeTool === "spatula") {
      const vibX = pointer.down ? Math.sin(performance.now() * 0.14) * 1.6 : 0;
      const vibY = pointer.down ? Math.cos(performance.now() * 0.18) * 1.2 : 0;
      ctx.translate(vibX, vibY);
      ctx.rotate(-0.62);
      setContactShadow();

      ctx.fillStyle = createSteelGrad(ctx, -2, -16, 14, 16);
      ctx.beginPath();
      ctx.moveTo(-2, -16);
      ctx.lineTo(15, -14);
      ctx.lineTo(15, 14);
      ctx.lineTo(-2, 16);
      ctx.closePath();
      ctx.fill();

      const hGrad = ctx.createLinearGradient(15, -12, 15, 12);
      hGrad.addColorStop(0, "#475569");
      hGrad.addColorStop(0.3, "#1e293b");
      hGrad.addColorStop(1, "#0f172a");
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.roundRect(15, -12, 62, 24, 9);
      ctx.fill();
      clearShadow();
      ctx.fillStyle = pointer.down ? "#4fd1c5" : "#64748b";
      ctx.beginPath();
      ctx.arc(38, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (activeTool === "serum") {
      ctx.rotate(-0.65);
      setContactShadow();

      const dropR = pointer.down ? 5.6 : 4.2;
      const dg = ctx.createRadialGradient(-1.5, -1.5, 0.5, 0, 0, dropR);
      dg.addColorStop(0, "#ffffff");
      dg.addColorStop(0.4, "rgba(116, 224, 240, 0.92)");
      dg.addColorStop(1, "rgba(56, 178, 172, 0.85)");
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(0, 0, dropR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(218, 244, 255, 0.5)";
      ctx.strokeStyle = "rgba(255,255,255,0.88)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(3, -2);
      ctx.lineTo(42, -6.5);
      ctx.lineTo(42, 6.5);
      ctx.lineTo(3, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      clearShadow();
      ctx.fillStyle = "rgba(103, 232, 249, 0.45)";
      ctx.beginPath();
      ctx.moveTo(6, -1.2);
      ctx.lineTo(34, -4);
      ctx.lineTo(34, 4);
      ctx.lineTo(6, 1.2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,0.72)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, -2.5);
      ctx.lineTo(38, -4.8);
      ctx.stroke();

      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.roundRect(42, -8.5, 22, 17, 7);
      ctx.fill();
    }

    ctx.restore();
  }

  // --- Kaca Pembesar Makro ---
  function drawMacroLoupe(breathY, breathScale) {
    if (!isLoupeVisible()) return;

    const loupeR = 64;
    const zoom = 1.65;
    const rawLx = pointer.x < 185 ? pointer.x + 106 : pointer.x - 106;
    const rawLy = pointer.y < 160 ? pointer.y + 86 : pointer.y - 86;
    const lx = clamp(rawLx, loupeR + 10, W - loupeR - 10);
    const ly = clamp(rawLy, loupeR + 10, H - loupeR - 10);

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 5;
    ctx.beginPath();
    ctx.arc(lx, ly, loupeR, 0, Math.PI * 2);
    ctx.fillStyle = "#1a1310";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.arc(lx, ly, loupeR - 1, 0, Math.PI * 2);
    ctx.clip();

    ctx.save();
    ctx.translate(lx, ly);
    ctx.scale(zoom, zoom);
    ctx.translate(-pointer.x, -pointer.y);
    ctx.translate(W / 2, H / 2 + breathY);
    ctx.scale(breathScale, breathScale);
    ctx.translate(-W / 2, -H / 2);
    drawWorldContent();
    drawActiveTool();
    ctx.restore();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx - 8, ly);
    ctx.lineTo(lx - 3, ly);
    ctx.moveTo(lx + 3, ly);
    ctx.lineTo(lx + 8, ly);
    ctx.moveTo(lx, ly - 8);
    ctx.lineTo(lx, ly - 3);
    ctx.moveTo(lx, ly + 3);
    ctx.lineTo(lx, ly + 8);
    ctx.stroke();

    const glare = ctx.createLinearGradient(lx - loupeR, ly - loupeR, lx + loupeR, ly + loupeR);
    glare.addColorStop(0, "rgba(255,255,255,0.22)");
    glare.addColorStop(0.36, "rgba(255,255,255,0)");
    glare.addColorStop(1, "rgba(79,209,197,0.12)");
    ctx.fillStyle = glare;
    ctx.fillRect(lx - loupeR, ly - loupeR, loupeR * 2, loupeR * 2);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = "rgba(235, 245, 250, 0.8)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(lx, ly, loupeR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = "600 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(15, 22, 30, 0.78)";
    ctx.beginPath();
    ctx.roundRect(lx - 18, ly + loupeR - 14, 36, 15, 7);
    ctx.fill();
    ctx.fillStyle = "#e2f5f3";
    ctx.fillText("1.65x", lx, ly + loupeR - 3);
    ctx.restore();
  }

  // --- Pembaruan Logika per Frame ---
  function update(dt) {
    if (!gameEnded) {
      elapsedSec += dt;
      if (Math.floor(elapsedSec) !== Math.floor(elapsedSec - dt)) {
        timerValEl.textContent = formatTime(elapsedSec);
      }
    }

    if (hintTimer > 0) {
      hintTimer -= dt;
      if (hintTimer <= 0) hintBannerEl.classList.add("hidden");
    }

    if (strip.state === "setting") {
      const rubbing = pointer.down && isNearStripPlacement(pointer.x, pointer.y);
      strip.setProgress += dt * (rubbing ? 0.72 : 0.32);
      if (rubbing && Math.random() < 0.35) {
        sfx.softTick(300, 0.02);
      }
      stripStatusEl.classList.remove("hidden");
      stripStatusEl.textContent = `Plester menempel: ${Math.min(100, Math.round(strip.setProgress * 100))}%`;
      if (strip.setProgress >= 1) {
        strip.state = "ready";
        collectStripTargets();
        stripStatusEl.textContent = `Siap! Tarik tombol kanan ke kiri (${strip.captured.length} komedo).`;
        showHint("Geser tab kanan plester ke arah kiri!", 3.2);
      }
    } else if (strip.state === "ready" || strip.state === "peeling") {
      stripStatusEl.classList.remove("hidden");
      if (strip.state === "peeling") {
        stripStatusEl.textContent = `Mengelupas... ${Math.round(strip.peelProgress * 100)}%`;
      }
    } else {
      stripStatusEl.classList.add("hidden");
    }

    const touch = isTouchMode();
    const steamRadius = touch ? 62 : 52;
    const loopRadius = touch ? 36 : 20;
    const vacuumRadius = touch ? 40 : 30;
    const spatulaRadius = touch ? 38 : 28;
    const serumRadius = touch ? 46 : 34;
    const pullResetRadius = touch ? 42 : 32;

    if (pointer.down && !gameEnded && strip.state !== "peeling") {
      if (activeTool === "steam") {
        if (Math.random() < 0.55) spawnSteamParticle(pointer.x, pointer.y);
        sfx.softTick(120, 0.014);
        for (const p of pores) {
          if (p.state === "clogged" && dist(pointer.x, pointer.y, p.x, p.y) <= steamRadius) {
            const wasReady = p.softness >= 0.65;
            p.softness = clamp(p.softness + dt * 0.65, 0, 1);
            if (!wasReady && p.softness >= 0.65 && p.type === "deep") {
              spawnSparkle(p.x, p.y, "#81e6d9", 4);
              score += 15;
              updateHUD();
            }
          }
        }
      } else if (activeTool === "loop") {
        // Pilih komedo terdekat di dalam radius agar akurat di layar sentuh
        let hit = null;
        let bestD = loopRadius;
        for (const p of pores) {
          if (p.state !== "clogged") continue;
          const d = dist(pointer.x, pointer.y, p.x, p.y);
          if (d <= bestD) {
            bestD = d;
            hit = p;
          }
        }
        if (hit) {
          if (hit.type === "deep" && hit.softness < 0.65) {
            hit.shakeTimer = 0.25;
            calm = clamp(calm - dt * 1.4, 55, 100);
            updateHUD();
            if (!hit.hinted) {
              hit.hinted = true;
              showHint("Pori ini masih kencang — lembutkan dulu dengan Uap Wajah.", 2.8);
            }
          } else {
            hit.pull = clamp(hit.pull + dt * 1.75, 0, 1);
            sfx.softTick(240 + hit.pull * 140, 0.025);
            if (hit.pull >= 1) {
              extractPore(hit, hit.type === "deep" ? 130 : 95, true);
            }
          }
        }
      } else if (activeTool === "vacuum") {
        sfx.softTick(95, 0.02);
        for (const p of pores) {
          if (p.state !== "clogged") continue;
          if (dist(pointer.x, pointer.y, p.x, p.y) <= vacuumRadius) {
            if (p.type === "deep" && p.softness < 0.65) {
              p.shakeTimer = 0.2;
              if (!p.hinted) {
                p.hinted = true;
                showHint("Komedo dalam perlu Uap Wajah dulu sebelum dihisap.", 2.6);
              }
            } else {
              const spd = p.type === "surface" || p.type === "cluster" ? 2.15 : 1.05;
              p.pull = clamp(p.pull + dt * spd, 0, 1);
              if (p.pull >= 1) {
                extractPore(p, p.type === "surface" ? 115 : 90, true);
              }
            }
          }
        }
      } else if (activeTool === "spatula") {
        sfx.softTick(420, 0.014);
        if (Math.random() < 0.4) {
          spawnSparkle(
            pointer.x + (Math.random() - 0.5) * 14,
            pointer.y + (Math.random() - 0.5) * 14,
            "#b2f5ea",
            1
          );
        }
        for (const p of pores) {
          if (p.state !== "clogged") continue;
          if (dist(pointer.x, pointer.y, p.x, p.y) <= spatulaRadius) {
            if (p.type === "surface" || p.type === "cluster" || p.softness >= 0.7) {
              p.pull = clamp(p.pull + dt * 2.5, 0, 1);
              if (p.pull >= 1) {
                extractPore(p, p.type === "cluster" ? 110 : 100, true);
              }
            }
          }
        }
      } else if (activeTool === "serum") {
        if (Math.random() < 0.25) {
          spawnRipple(pointer.x, pointer.y, "rgba(116, 224, 240, 0.4)", 16);
        }
        for (const p of pores) {
          if (p.state === "extracted" && dist(pointer.x, pointer.y, p.x, p.y) <= serumRadius) {
            soothePore(p);
          }
        }
      }
    }

    for (const p of pores) {
      if (p.shakeTimer > 0) p.shakeTimer = Math.max(0, p.shakeTimer - dt);
      if (p.sootheGlow > 0) p.sootheGlow = Math.max(0, p.sootheGlow - dt * 0.65);

      const beingGrabbed = pointer.down && pointer.grabbedPore === p;
      const nearActiveHold =
        pointer.down &&
        (activeTool === "loop" || activeTool === "vacuum" || activeTool === "spatula") &&
        dist(pointer.x, pointer.y, p.x, p.y) <= pullResetRadius;

      if (!beingGrabbed && !nearActiveHold && p.pull > 0) {
        p.pull = Math.max(0, p.pull - dt * 3.8);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === "plug") {
        pt.vy += 260 * dt;
        pt.rot += pt.vRot * dt;
      } else if (pt.kind === "steam") {
        pt.r += dt * 16;
      }
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.life += dt;
      if (rp.life >= rp.maxLife) {
        ripples.splice(i, 1);
        continue;
      }
      rp.r = lerp(3, rp.maxR, rp.life / rp.maxLife);
    }
  }

  // --- Render Utama ---
  function render(now) {
    ctx.clearRect(0, 0, W, H);

    const breathY = Math.sin(now * 0.0011) * 1.4;
    const breathScale = 1 + Math.sin(now * 0.0011) * 0.0022;

    ctx.save();
    ctx.translate(W / 2, H / 2 + breathY);
    ctx.scale(breathScale, breathScale);
    ctx.translate(-W / 2, -H / 2);

    drawWorldContent();
    drawActiveTool();
    ctx.restore();

    drawMacroLoupe(breathY, breathScale);
  }

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    update(dt);
    render(now);
    requestAnimationFrame(loop);
  }

  // --- Event Pointer ---
  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Abaikan bila browser tidak mendukung pointer capture
    }
    const pos = getPos(e);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.startX = pos.x;
    pointer.startY = pos.y;
    pointer.isTouch = e.pointerType === "touch";
    pointer.down = true;
    pointer.inside = true;
    sfx.ensure();

    if (gameEnded) return;

    if (strip.state === "ready" && canGrabStripTab(pos.x, pos.y)) {
      strip.state = "peeling";
      pointer.peelingStrip = true;
      return;
    }

    if (activeTool === "strip") {
      if (strip.state === "idle" && isNearStripPlacement(pos.x, pos.y)) {
        placeStrip();
      } else if (strip.state === "ready") {
        strip.state = "peeling";
        pointer.peelingStrip = true;
      }
      return;
    }

    if (activeTool === "tweezers") {
      let best = null;
      let bestDist = isTouchMode() ? 38 : 22;
      for (const p of pores) {
        if (p.state !== "clogged") continue;
        const d = dist(pos.x, pos.y, p.x, p.y);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      if (best) {
        if (best.type === "deep" && best.softness < 0.65) {
          best.shakeTimer = 0.28;
          calm = clamp(calm - 1, 55, 100);
          updateHUD();
          showHint("Pori terlalu dalam untuk pinset — uapkan dulu lalu pakai Loop.", 2.8);
        } else {
          pointer.grabbedPore = best;
          sfx.softTick(540, 0.04);
        }
      }
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const pos = getPos(e);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.isTouch = e.pointerType === "touch";
    pointer.inside = true;

    if (!pointer.down || gameEnded) return;

    if (pointer.peelingStrip && strip.state === "peeling") {
      const rightEdge = strip.x + strip.w;
      const newProg = clamp((rightEdge - pos.x) / strip.w, 0, 1);
      if (newProg > strip.peelProgress) {
        strip.peelProgress = newProg;
        sfx.peel();

        const foldX = rightEdge - strip.peelProgress * strip.w;
        for (const cp of strip.captured) {
          if (!cp.stuckToStrip && cp.x >= foldX) {
            cp.stuckToStrip = true;
            extractPore(cp, 110, false);
          }
        }

        if (strip.peelProgress >= 0.88) {
          for (const cp of strip.captured) {
            if (!cp.stuckToStrip) {
              cp.stuckToStrip = true;
              extractPore(cp, 110, false);
            }
          }
          const lifted = strip.captured.length;
          strip.state = "idle";
          strip.peelProgress = 0;
          strip.captured = [];
          pointer.peelingStrip = false;
          showHint(
            lifted > 0
              ? `Bersih! ${lifted} komedo terangkat bersama plester.`
              : "Plester selesai dilepas.",
            2.6
          );
          updateHUD();
        }
      }
      return;
    }

    if (activeTool === "tweezers" && pointer.grabbedPore) {
      const p = pointer.grabbedPore;
      const dx = pos.x - pointer.startX;
      const dy = pos.y - pointer.startY;
      const pullDist = Math.hypot(dx, dy);
      if (pullDist > 2) {
        p.pullAngle = Math.atan2(dy, dx);
      }
      p.pull = clamp(pullDist / 34, 0, 1);
      if (p.pull >= 0.94) {
        extractPore(p, p.type === "protruding" ? 130 : 95, true);
        pointer.grabbedPore = null;
      }
    }
  });

  function endPointer(e) {
    pointer.down = false;
    pointer.grabbedPore = null;
    if (pointer.peelingStrip && strip.state === "peeling" && strip.peelProgress < 0.88) {
      pointer.peelingStrip = false;
    }
    if (e && e.pointerType === "touch") {
      pointer.inside = false;
    }
  }

  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("pointerleave", () => {
    pointer.inside = false;
    endPointer();
  });

  // --- Pilihan Alat, Warna Kulit, Area Wajah & Tombol ---
  function selectTool(toolKey) {
    if (!TOOLS[toolKey]) return;
    activeTool = toolKey;
    document.querySelectorAll(".tool-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tool === toolKey);
    });
    const info = TOOLS[toolKey];
    toolNameEl.textContent = info.name;
    toolDescEl.textContent = info.desc;
    toolTargetEl.textContent = info.target;
    toolKeyEl.textContent = `Tombol: ${info.key}`;
  }

  function selectArea(areaKey) {
    if (!AREA_CONFIG[areaKey] || areaKey === activeArea) return;
    activeArea = areaKey;
    document.querySelectorAll(".area-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.area === areaKey);
    });
    resetGame();
  }

  document.querySelectorAll(".tool-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectTool(btn.dataset.tool));
  });

  document.querySelectorAll(".area-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectArea(btn.dataset.area));
  });

  document.querySelectorAll(".tone-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      toneIndex = Number(btn.dataset.tone) || 0;
      document.querySelectorAll(".tone-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      bakeSkinTexture();
    });
  });

  loupeBtn.addEventListener("click", toggleLoupe);

  soundBtn.addEventListener("click", () => {
    sfx.enabled = !sfx.enabled;
    soundOnIcon.classList.toggle("hidden", !sfx.enabled);
    soundOffIcon.classList.toggle("hidden", sfx.enabled);
  });

  finishBtn.addEventListener("click", finishGame);
  resetBtn.addEventListener("click", resetGame);
  playAgainBtn.addEventListener("click", resetGame);

  const toolOrder = ["steam", "tweezers", "loop", "strip", "vacuum", "spatula", "serum"];
  window.addEventListener("keydown", (e) => {
    const idx = Number(e.key) - 1;
    if (idx >= 0 && idx < toolOrder.length) {
      selectTool(toolOrder[idx]);
      return;
    }
    if (e.key === "m" || e.key === "M") {
      toggleLoupe();
    }
  });

  updateLoupeButton();
  resetGame();
  requestAnimationFrame(loop);
})();
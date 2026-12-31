export type VibePresetId =
  | "emerald"
  | "aurora"
  | "pulse"
  | "midnight"
  | "sunset"
  | "violet"
  | "ocean"
  | "mono";

export type VibeStyleId = "fluid" | "rings" | "waves" | "equalizer" | "nebula";

export interface VibePreset {
  id: VibePresetId;
  label: string;
  desc: string;
  accent: string;
  bg: string;
  colors: [string, string, string];
}

export const VIBE_PRESETS: VibePreset[] = [
  {
    id: "emerald",
    label: "Изумруд",
    desc: "Свежий неон",
    accent: "#1ed760",
    bg: "#070b09",
    colors: ["#1ed760", "#0fa895", "#68f5a7"],
  },
  {
    id: "aurora",
    label: "Аврора",
    desc: "Северное сияние",
    accent: "#4ce6c2",
    bg: "#070a12",
    colors: ["#38f2c2", "#5a8bff", "#a36bff"],
  },
  {
    id: "pulse",
    label: "Пульс",
    desc: "Яркий драйв",
    accent: "#ff5c93",
    bg: "#0f0810",
    colors: ["#ff4d8d", "#ff904d", "#8d5cff"],
  },
  {
    id: "midnight",
    label: "Полночь",
    desc: "Ночное озеро",
    accent: "#7fb4ff",
    bg: "#080c16",
    colors: ["#6fa8ff", "#3dc4b8", "#e6c88f"],
  },
  {
    id: "sunset",
    label: "Закат",
    desc: "Тёплый свет",
    accent: "#ff7e52",
    bg: "#10090b",
    colors: ["#ff6b4a", "#f5be4c", "#cf5292"],
  },
  {
    id: "violet",
    label: "Неон",
    desc: "Кибер-вечер",
    accent: "#a78bfa",
    bg: "#0a0714",
    colors: ["#a78bfa", "#38bdf8", "#f472b6"],
  },
  {
    id: "ocean",
    label: "Океан",
    desc: "Арктический лёд",
    accent: "#38bdf8",
    bg: "#060c12",
    colors: ["#38bdf8", "#2dd4bf", "#a5f3fc"],
  },
  {
    id: "mono",
    label: "Графит",
    desc: "Чистый минимал",
    accent: "#d8dce3",
    bg: "#0c0d0f",
    colors: ["#f1f5f9", "#94a3b8", "#475569"],
  },
];

export const VIBE_STYLES: { id: VibeStyleId; label: string }[] = [
  { id: "fluid", label: "Аврора" },
  { id: "rings", label: "Кольца" },
  { id: "waves", label: "Волны" },
  { id: "equalizer", label: "Спектр" },
  { id: "nebula", label: "Космос" },
];

export interface VibeSettings {
  enabled: boolean;
  spotifySkin: boolean;
  ambientGlow: boolean;
  particles: boolean;
  progressGlow: boolean;
  preset: VibePresetId;
  style: VibeStyleId;
  intensity: number; // 0.4 .. 1.6
  glow: number; // 0.4 .. 1.5
}

export const DEFAULT_VIBE_SETTINGS: VibeSettings = {
  enabled: true,
  spotifySkin: true,
  ambientGlow: true,
  particles: true,
  progressGlow: true,
  preset: "emerald",
  style: "fluid",
  intensity: 1,
  glow: 1,
};

export interface VibeRenderState {
  energy: number; // 0.32 (paused) .. 1.0 (playing)
  progress: number; // 0 .. 1
  pulseBurst: number; // 0 .. 1 (triggered on new track)
}

export function getVibePreset(id: string | undefined): VibePreset {
  return VIBE_PRESETS.find((p) => p.id === id) ?? VIBE_PRESETS[0]!;
}

export function hexAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export function drawVibeFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  preset: VibePreset,
  style: VibeStyleId,
  settings: Pick<VibeSettings, "intensity" | "glow" | "particles" | "progressGlow">,
  state: VibeRenderState,
) {
  ctx.clearRect(0, 0, w, h);

  // Deep matte obsidian background
  ctx.fillStyle = preset.bg;
  ctx.fillRect(0, 0, w, h);

  const [c1, c2, c3] = preset.colors;
  const amp = (0.65 + state.energy * 0.48) * settings.intensity;
  const gMult = settings.glow * (0.75 + state.energy * 0.3);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const minDim = Math.min(w, h);
  const maxDim = Math.max(w, h);

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  if (style === "fluid") {
    const orbs = [
      { color: c1, ox: 0.28, oy: 0.44, rx: 0.24, ry: 0.24, sx: 0.54, sy: 0.41, ph: 0, r: 0.58 },
      { color: c2, ox: 0.72, oy: 0.54, rx: 0.25, ry: 0.22, sx: 0.45, sy: 0.62, ph: 2.1, r: 0.64 },
      { color: c3, ox: 0.5, oy: 0.66, rx: 0.22, ry: 0.24, sx: 0.37, sy: 0.49, ph: 4.2, r: 0.54 },
      { color: c1, ox: 0.5, oy: 0.3, rx: 0.16, ry: 0.16, sx: 0.68, sy: 0.63, ph: 1.4, r: 0.4 },
    ];

    for (const o of orbs) {
      const px = (o.ox + Math.sin(timeSec * o.sx + o.ph) * o.rx) * w;
      const py = (o.oy + Math.cos(timeSec * o.sy + o.ph * 1.15) * o.ry) * h;
      const breathe = 1 + Math.sin(timeSec * 1.85 + o.ph) * 0.09 * amp + state.pulseBurst * 0.18;
      const radius = maxDim * o.r * breathe;

      const grad = ctx.createRadialGradient(px, py, 0, px, py, radius);
      grad.addColorStop(0, hexAlpha(o.color, Math.min(0.65, 0.33 * gMult)));
      grad.addColorStop(0.45, hexAlpha(o.color, Math.min(0.32, 0.15 * gMult)));
      grad.addColorStop(1, hexAlpha(o.color, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual silk ribbons across the stage
    ctx.lineWidth = Math.max(1.4, minDim * 0.011);
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      const step = Math.max(8, w / 48);
      for (let x = 0; x <= w + step; x += step) {
        const nx = x / w;
        const y =
          cy +
          Math.sin(nx * Math.PI * 2.4 + timeSec * (0.85 + k * 0.38) + k * 1.8) * minDim * 0.15 * amp +
          Math.cos(nx * Math.PI * 4 - timeSec * 0.58) * minDim * 0.04;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = hexAlpha(k === 0 ? c1 : c3, Math.min(0.4, 0.22 * gMult));
      ctx.stroke();
    }
  } else if (style === "rings") {
    const coreR = minDim * (0.4 + Math.sin(timeSec * 2.2) * 0.06 * amp + state.pulseBurst * 0.16);
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 1.65);
    core.addColorStop(0, hexAlpha(c1, Math.min(0.58, 0.34 * gMult)));
    core.addColorStop(0.45, hexAlpha(c2, Math.min(0.3, 0.17 * gMult)));
    core.addColorStop(1, hexAlpha(c3, 0));
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 1.65, 0, Math.PI * 2);
    ctx.fill();

    const ringCount = 6;
    for (let i = 0; i < ringCount; i++) {
      const phase = (timeSec * (0.26 + settings.intensity * 0.08) + i / ringCount) % 1;
      const r = minDim * (0.08 + phase * 0.78);
      const alpha = (1 - phase) * (1 - phase * 0.32) * Math.min(0.7, 0.44 * gMult);
      const col = preset.colors[i % 3]!;

      ctx.beginPath();
      const segs = 76;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const wobble = Math.sin(a * 4 + timeSec * 1.7 + i) * minDim * 0.018 * amp * (1 - phase * 0.45);
        const px = cx + Math.cos(a) * (r + wobble);
        const py = cy + Math.sin(a) * (r + wobble);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = hexAlpha(col, alpha);
      ctx.lineWidth = Math.max(1.2, (1 - phase) * minDim * 0.02);
      ctx.stroke();
    }
  } else if (style === "waves") {
    const baseGlow = ctx.createRadialGradient(cx, cy * 1.05, 0, cx, cy * 1.05, maxDim * 0.68);
    baseGlow.addColorStop(0, hexAlpha(c2, Math.min(0.42, 0.23 * gMult)));
    baseGlow.addColorStop(0.55, hexAlpha(c1, Math.min(0.24, 0.12 * gMult)));
    baseGlow.addColorStop(1, hexAlpha(c1, 0));
    ctx.fillStyle = baseGlow;
    ctx.fillRect(0, 0, w, h);

    const layers = [
      { col: c2, freq: 1.5, speed: 0.65, height: 0.2, yOff: 0.58, alpha: 0.3, ph: 0 },
      { col: c1, freq: 2.2, speed: 1.05, height: 0.15, yOff: 0.53, alpha: 0.42, ph: 1.7 },
      { col: c3, freq: 3.1, speed: 0.85, height: 0.11, yOff: 0.49, alpha: 0.35, ph: 3.3 },
    ];

    for (const l of layers) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      const step = Math.max(6, w / 64);
      for (let x = 0; x <= w + step; x += step) {
        const nx = Math.min(1, x / w);
        const env = Math.sin(nx * Math.PI);
        const y =
          h * l.yOff +
          Math.sin(nx * Math.PI * l.freq * 2 + timeSec * l.speed + l.ph) *
            h *
            l.height *
            amp *
            (0.35 + env * 0.65) +
          Math.cos(nx * Math.PI * 5 - timeSec * l.speed * 0.7) * h * 0.03 * amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, h * 0.22, 0, h);
      grad.addColorStop(0, hexAlpha(l.col, Math.min(0.56, l.alpha * gMult)));
      grad.addColorStop(1, hexAlpha(l.col, 0.02));
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = hexAlpha(l.col, Math.min(0.7, l.alpha * 1.45 * gMult));
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  } else if (style === "equalizer") {
    // Deep pulsing halo + radial circular audio-spectrum bars
    const baseR = minDim * 0.25;
    const halo = ctx.createRadialGradient(cx, cy, baseR * 0.3, cx, cy, minDim * 0.62);
    halo.addColorStop(0, hexAlpha(c1, Math.min(0.42, 0.24 * gMult)));
    halo.addColorStop(0.55, hexAlpha(c2, Math.min(0.24, 0.14 * gMult)));
    halo.addColorStop(1, hexAlpha(c3, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, minDim * 0.62, 0, Math.PI * 2);
    ctx.fill();

    // Inner track ring
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    ctx.strokeStyle = hexAlpha(c1, Math.min(0.35, 0.2 * gMult));
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const barCount = Math.min(72, Math.max(40, Math.round(minDim / 4.5)));
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, (Math.PI * 2 * baseR) / barCount * 0.48);

    for (let i = 0; i < barCount; i++) {
      // Mirror symmetrically around vertical axis for organic Spotify-like look
      const sym = Math.abs((i / barCount) * 2 - 1);
      const a = (i / barCount) * Math.PI * 2 - Math.PI / 2;
      const wave =
        0.35 +
        0.35 * Math.sin(sym * 10 + timeSec * 3.1) +
        0.25 * Math.cos(sym * 18 - timeSec * 2.2) +
        0.15 * Math.sin(i * 1.7 + timeSec * 4.4);
      const len = Math.max(4, minDim * 0.18 * Math.abs(wave) * amp + state.pulseBurst * minDim * 0.08);
      const r0 = baseR + 4;
      const r1 = r0 + len;

      const col = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      ctx.strokeStyle = hexAlpha(col, Math.min(0.92, (0.48 + wave * 0.4) * gMult));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
  } else {
    // Deep nebula clouds + twinkling parallax starfield
    const clouds = [
      { col: c2, ox: 0.32, oy: 0.38, r: 0.52, sp: 0.25, ph: 0.4 },
      { col: c1, ox: 0.68, oy: 0.6, r: 0.56, sp: 0.21, ph: 2.3 },
      { col: c3, ox: 0.52, oy: 0.32, r: 0.44, sp: 0.29, ph: 4.1 },
    ];
    for (const cl of clouds) {
      const px = (cl.ox + Math.sin(timeSec * cl.sp + cl.ph) * 0.12) * w;
      const py = (cl.oy + Math.cos(timeSec * cl.sp * 0.9 + cl.ph) * 0.12) * h;
      const rad = maxDim * cl.r;
      const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, hexAlpha(cl.col, Math.min(0.45, 0.24 * gMult)));
      g.addColorStop(0.5, hexAlpha(cl.col, Math.min(0.2, 0.1 * gMult)));
      g.addColorStop(1, hexAlpha(cl.col, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    const starCount = Math.min(64, Math.max(26, Math.round((w * h) / 2800)));
    for (let i = 0; i < starCount; i++) {
      const sx = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1;
      const sy = (((Math.sin(i * 78.233) * 24634.6345) % 1) + 1) % 1;
      const depth = 0.3 + (i % 5) * 0.16;
      const px = ((sx + timeSec * 0.008 * depth * amp) % 1) * w;
      const py = ((sy - timeSec * 0.004 * depth * amp + 1) % 1) * h;
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * (1.8 + (i % 4) * 0.7) + i));
      const size = (0.7 + (i % 3) * 0.55) * (1 + state.pulseBurst * 0.35);
      const col = i % 5 === 0 ? c1 : i % 5 === 2 ? c3 : "#ffffff";
      ctx.fillStyle = hexAlpha(col, Math.min(0.95, twinkle * (0.55 + 0.3 * state.energy)));
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // New-track shockwave burst
  if (state.pulseBurst > 0.02) {
    const burstR = maxDim * (0.15 + (1 - state.pulseBurst) * 0.68);
    ctx.beginPath();
    ctx.arc(cx, cy, burstR, 0, Math.PI * 2);
    ctx.strokeStyle = hexAlpha(c1, state.pulseBurst * 0.55);
    ctx.lineWidth = 3 * state.pulseBurst;
    ctx.stroke();
  }

  // Subtle floating luminous dust particles
  if (settings.particles && style !== "nebula") {
    const particleCount = Math.min(22, Math.max(8, Math.round(w / 62)));
    for (let i = 0; i < particleCount; i++) {
      const seed = i * 19.37;
      const px = (((seed * 0.618 + timeSec * (0.012 + (i % 3) * 0.006)) % 1) + 1) % 1;
      const py = (((seed * 0.371 - timeSec * (0.01 + (i % 4) * 0.005)) % 1) + 1) % 1;
      const alpha = (0.16 + 0.24 * Math.sin(timeSec * 2 + seed)) * Math.min(1.2, amp);
      const col = preset.colors[i % 3]!;
      ctx.fillStyle = hexAlpha(col, Math.max(0.05, alpha));
      ctx.beginPath();
      ctx.arc(px * w, py * h, 1.2 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Soft vignette for crisp readability of Yandex Music's native Vibe controls
  const vig = ctx.createRadialGradient(cx, cy, minDim * 0.22, cx, cy, maxDim * 0.78);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.48)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Sleek glowing progress bar along the bottom edge of the Vibe block
  if (settings.progressGlow && state.progress > 0.002) {
    const barH = 3;
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(0, h - barH, w, barH);
    const barW = Math.min(w, Math.max(0, state.progress * w));
    const grad = ctx.createLinearGradient(0, 0, barW, 0);
    grad.addColorStop(0, hexAlpha(c2, 0.85));
    grad.addColorStop(1, hexAlpha(c1, 1));
    ctx.fillStyle = grad;
    ctx.fillRect(0, h - barH, barW, barH);
  }
}

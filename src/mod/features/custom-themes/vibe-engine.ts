import { getProgress, getTrackMeta, isPlaying } from "~/mod/features/utils/player";
import {
  DEFAULT_VIBE_SETTINGS,
  VibeSettings,
  drawVibeFrame,
  getVibePreset,
} from "./vibe-presets";

const CANVAS_ID = "melorvix-vibe-canvas";
const SKIN_STYLE_ID = "melorvix-spotify-skin";

let settings: VibeSettings = { ...DEFAULT_VIBE_SETTINGS };
let rafId: number | null = null;
let observer: MutationObserver | null = null;
let playPollTimer: number | null = null;
let currentEnergy = 0.45;
let targetEnergy = 0.45;
let currentProgress = 0;
let pulseBurst = 0;
let lastTrackId = "";
let lastFrameTime = performance.now();
let elapsed = 0;

function readBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function readNum(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export async function loadVibeSettings(): Promise<VibeSettings> {
  const [enabled, spotifySkin, ambientGlow, particles, progressGlow, preset, style, intensity, glow] =
    await Promise.all([
      window.yandexMusicMod.getStorageValue("melorvix/vibeEnabled"),
      window.yandexMusicMod.getStorageValue("melorvix/spotifySkin"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeAmbientGlow"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeParticles"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeProgressGlow"),
      window.yandexMusicMod.getStorageValue("melorvix/vibePreset"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeStyle"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeIntensity"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeGlow"),
    ]);

  return {
    enabled: readBool(enabled, DEFAULT_VIBE_SETTINGS.enabled),
    spotifySkin: readBool(spotifySkin, DEFAULT_VIBE_SETTINGS.spotifySkin),
    ambientGlow: readBool(ambientGlow, DEFAULT_VIBE_SETTINGS.ambientGlow),
    particles: readBool(particles, DEFAULT_VIBE_SETTINGS.particles),
    progressGlow: readBool(progressGlow, DEFAULT_VIBE_SETTINGS.progressGlow),
    preset: (typeof preset === "string" ? preset : DEFAULT_VIBE_SETTINGS.preset) as VibeSettings["preset"],
    style: (typeof style === "string" ? style : DEFAULT_VIBE_SETTINGS.style) as VibeSettings["style"],
    intensity: readNum(intensity, DEFAULT_VIBE_SETTINGS.intensity),
    glow: readNum(glow, DEFAULT_VIBE_SETTINGS.glow),
  };
}

function applySpotifySkin() {
  const preset = getVibePreset(settings.preset);

  document.documentElement.style.setProperty("--mx-accent", preset.accent);
  document.documentElement.style.setProperty("--mx-vibe-c1", preset.colors[0]);
  document.documentElement.style.setProperty("--mx-vibe-c2", preset.colors[1]);
  document.documentElement.style.setProperty("--mx-vibe-c3", preset.colors[2]);
  document.documentElement.classList.toggle("melorvix-spotify-skin", settings.spotifySkin);
  document.documentElement.classList.toggle("melorvix-vibe-active", settings.enabled);

  document.getElementById(SKIN_STYLE_ID)?.remove();

  const styleEl = document.createElement("style");
  styleEl.id = SKIN_STYLE_ID;

  let css = `
    :root {
      --mx-accent: ${preset.accent};
      --mx-vibe-c1: ${preset.colors[0]};
      --mx-vibe-c2: ${preset.colors[1]};
      --mx-vibe-c3: ${preset.colors[2]};
    }
  `;

  if (settings.enabled) {
    css += `
      div[data-test-id="VIBE_BLOCK"] {
        position: relative !important;
        overflow: hidden !important;
        border-radius: 22px !important;
        border: 1px solid color-mix(in srgb, ${preset.accent} 24%, rgba(255,255,255,0.08)) !important;
        box-shadow: 0 22px 64px rgba(0, 0, 0, 0.45), 0 0 90px color-mix(in srgb, ${preset.accent} ${settings.ambientGlow ? 20 : 8}%, transparent) !important;
      }

      div[data-test-id="VIBE_BLOCK"] > :not(#${CANVAS_ID}) {
        position: relative;
        z-index: 2;
      }

      div[data-test-id="VIBE_ANIMATION"] {
        opacity: 0 !important;
        pointer-events: none !important;
      }

      #${CANVAS_ID} {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 1;
        pointer-events: none;
        border-radius: inherit;
      }
    `;
  }

  if (settings.spotifySkin) {
    const ambientTop = settings.ambientGlow
      ? `radial-gradient(ellipse 95% 380px at 50% 0%, color-mix(in srgb, ${preset.accent} 16%, transparent), transparent 68%),`
      : "";

    css += `
      .ym-dark-theme {
        --ym-background-color-primary-enabled-basic: #09090b !important;
        --ym-background-color-primary-enabled-content: #121215 !important;
        --ym-background-color-primary-enabled-popover: #1b1b20 !important;
        --ym-surface-color-primary-enabled-list: rgba(255, 255, 255, 0.08) !important;
        --ym-controls-color-primary-default-enabled: ${preset.accent} !important;
        --ym-controls-color-primary-default-hovered: color-mix(in srgb, ${preset.accent} 88%, white 12%) !important;
        --ym-controls-color-primary-default-pressed: color-mix(in srgb, ${preset.accent} 78%, black 22%) !important;
        --ym-controls-color-primary-text-enabled_variant: #f4f6f8 !important;
        --ym-logo-color-primary-variant: ${preset.accent} !important;
      }

      .ym-dark-theme aside[data-test-id="NAVBAR"] {
        background: #09090b !important;
      }

      .ym-dark-theme main,
      .ym-dark-theme div[class*="CommonLayout_content__"] {
        background: ${ambientTop} #121215 !important;
      }

      .ym-dark-theme section[data-test-id="PLAYERBAR_DESKTOP"] {
        background: rgba(12, 12, 15, 0.92) !important;
        backdrop-filter: blur(22px) saturate(145%);
        border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
        --player-average-color-background: color-mix(in srgb, ${preset.accent} 20%, #121215) !important;
      }

      .ym-dark-theme div[class*="CommonLayout_content__"] [class*="HorizontalCardContainer_root__"] img,
      .ym-dark-theme div[class*="PlaylistCard_cover__"],
      .ym-dark-theme div[class*="AlbumCard_cover__"] {
        border-radius: 12px !important;
      }

      .ym-dark-theme aside[data-test-id="NAVBAR"] li a {
        border-radius: 10px !important;
        transition: background-color 140ms ease, color 140ms ease;
      }
    `;
  }

  styleEl.textContent = css;
  document.head.appendChild(styleEl);
}

function ensureCanvas(): HTMLCanvasElement | null {
  if (!settings.enabled) {
    document.getElementById(CANVAS_ID)?.remove();
    return null;
  }

  const block = document.querySelector<HTMLElement>('div[data-test-id="VIBE_BLOCK"]');
  if (!block) return null;

  let canvas = block.querySelector<HTMLCanvasElement>(`#${CANVAS_ID}`);
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = CANVAS_ID;
    block.prepend(canvas);
  }
  return canvas;
}

function renderLoop(now: number) {
  rafId = requestAnimationFrame(renderLoop);

  if (!settings.enabled || document.visibilityState === "hidden") {
    lastFrameTime = now;
    return;
  }

  const canvas = ensureCanvas();
  if (!canvas) {
    lastFrameTime = now;
    return;
  }

  const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  currentEnergy += (targetEnergy - currentEnergy) * Math.min(1, dt * 3.5);
  pulseBurst = Math.max(0, pulseBurst - dt * 1.15);

  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const speedMult = reduced ? 0.14 : 0.42 + currentEnergy * 0.78 * settings.intensity;
  elapsed += dt * speedMult;

  const rect = canvas.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const preset = getVibePreset(settings.preset);
  drawVibeFrame(ctx, rect.width, rect.height, elapsed, preset, settings.style, settings, {
    energy: currentEnergy,
    progress: currentProgress,
    pulseBurst,
  });
}

function pollPlaybackState() {
  const playingRes = isPlaying();
  if (playingRes.isOk()) {
    targetEnergy = playingRes.value ? 1.0 : 0.36;
  } else {
    targetEnergy = 0.62;
  }

  const progressRes = getProgress();
  if (progressRes.isOk()) {
    currentProgress = progressRes.value.duration > 0 ? progressRes.value.position / progressRes.value.duration : 0;
  }

  const metaRes = getTrackMeta();
  if (metaRes.isOk() && metaRes.value?.id && metaRes.value.id !== lastTrackId) {
    if (lastTrackId) {
      pulseBurst = 1.0; // trigger silky radial shockwave on track switch
    }
    lastTrackId = metaRes.value.id;
  }
}

export async function refreshVibeEngine() {
  settings = await loadVibeSettings();
  applySpotifySkin();
  ensureCanvas();
}

export function triggerVibeBurst() {
  pulseBurst = 1.0;
}

export function initVibeEngine() {
  refreshVibeEngine();

  if (playPollTimer === null) {
    pollPlaybackState();
    playPollTimer = window.setInterval(pollPlaybackState, 350);
  }

  if (!observer) {
    observer = new MutationObserver(() => {
      if (settings.enabled && !document.getElementById(CANVAS_ID)) {
        ensureCanvas();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (rafId === null) {
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(renderLoop);
  }

  window.yandexMusicMod.onStorageChanged((key: string) => {
    if (key.includes("melorvix/vibe") || key.includes("melorvix/spotifySkin")) {
      refreshVibeEngine();
    }
  });
}

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_VIBE_SETTINGS,
  VIBE_PRESETS,
  VIBE_STYLES,
  VibePresetId,
  VibeSettings,
  VibeStyleId,
  drawVibeFrame,
  getVibePreset,
} from "~/mod/features/custom-themes/vibe-presets";
import { triggerVibeBurst } from "~/mod/features/custom-themes/vibe-engine";
import { getProgress, getTrackMeta, isPlaying } from "~/mod/features/utils/player";
import { Label } from "@ui/components/ui/label";
import { Switch } from "@ui/components/ui/switch";
import { Slider } from "@ui/components/ui/slider";
import {
  AudioLines,
  Check,
  CloudMoon,
  Disc3,
  Gamepad2,
  Joystick,
  Leaf,
  Shuffle,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";

const QUICK_MOODS = [
  { label: "Для игр", query: "музыка для игр", icon: Gamepad2 },
  { label: "Спокойная", query: "спокойная музыка", icon: Leaf },
  { label: "Энергичная", query: "энергичная музыка", icon: Zap },
  { label: "Фокус", query: "музыка для концентрации", icon: Target },
  { label: "8 бит", query: "8 bit chiptune", icon: Joystick },
  { label: "Эмбиент", query: "ambient game soundtrack", icon: CloudMoon },
];

export function VibeStudio(props: {
  compactMenu: boolean;
  onCompactMenuChange: (value: boolean) => void;
  onClosePanel?: () => void;
}) {
  const [settings, setSettings] = useState<VibeSettings>(DEFAULT_VIBE_SETTINGS);
  const [trackInfo, setTrackInfo] = useState<{ title: string; artist: string; playing: boolean; progress: number } | null>(
    null,
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<VibeSettings>(DEFAULT_VIBE_SETTINGS);
  const previewBurstRef = useRef(0);
  const trackRef = useRef({ playing: true, progress: 0.35 });
  stateRef.current = settings;

  useEffect(() => {
    let active = true;
    Promise.all([
      window.yandexMusicMod.getStorageValue("melorvix/vibeEnabled"),
      window.yandexMusicMod.getStorageValue("melorvix/spotifySkin"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeAmbientGlow"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeParticles"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeProgressGlow"),
      window.yandexMusicMod.getStorageValue("melorvix/vibePreset"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeStyle"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeIntensity"),
      window.yandexMusicMod.getStorageValue("melorvix/vibeGlow"),
    ])
      .then(([enabled, spotifySkin, ambientGlow, particles, progressGlow, preset, style, intensity, glow]) => {
        if (!active) return;
        setSettings({
          enabled: typeof enabled === "boolean" ? enabled : DEFAULT_VIBE_SETTINGS.enabled,
          spotifySkin: typeof spotifySkin === "boolean" ? spotifySkin : DEFAULT_VIBE_SETTINGS.spotifySkin,
          ambientGlow: typeof ambientGlow === "boolean" ? ambientGlow : DEFAULT_VIBE_SETTINGS.ambientGlow,
          particles: typeof particles === "boolean" ? particles : DEFAULT_VIBE_SETTINGS.particles,
          progressGlow: typeof progressGlow === "boolean" ? progressGlow : DEFAULT_VIBE_SETTINGS.progressGlow,
          preset: (typeof preset === "string" ? preset : DEFAULT_VIBE_SETTINGS.preset) as VibePresetId,
          style: (typeof style === "string" ? style : DEFAULT_VIBE_SETTINGS.style) as VibeStyleId,
          intensity:
            typeof intensity === "number" && Number.isFinite(intensity) ? intensity : DEFAULT_VIBE_SETTINGS.intensity,
          glow: typeof glow === "number" && Number.isFinite(glow) ? glow : DEFAULT_VIBE_SETTINGS.glow,
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Poll live track info for preview reactivity
  useEffect(() => {
    const sync = () => {
      const pRes = isPlaying();
      const progRes = getProgress();
      const metaRes = getTrackMeta();
      const playing = pRes.isOk() ? pRes.value : false;
      const progress =
        progRes.isOk() && progRes.value.duration > 0 ? progRes.value.position / progRes.value.duration : 0;

      trackRef.current = { playing, progress };

      if (metaRes.isOk() && metaRes.value?.title) {
        setTrackInfo({
          title: metaRes.value.title,
          artist: (metaRes.value.artists || []).map((a: any) => a.name).join(", "),
          playing,
          progress,
        });
      }
    };
    sync();
    const id = window.setInterval(sync, 500);
    return () => window.clearInterval(id);
  }, []);

  // Live animated preview canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let energy = 0.85;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      const s = stateRef.current;
      const target = s.enabled ? (trackRef.current.playing ? 1.0 : 0.45) : 0.25;
      energy += (target - energy) * Math.min(1, dt * 3.5);
      previewBurstRef.current = Math.max(0, previewBurstRef.current - dt * 1.25);
      elapsed += dt * (0.45 + energy * 0.72 * s.intensity);

      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const tw = Math.round(rect.width * dpr);
      const th = Math.round(rect.height * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const preset = getVibePreset(s.preset);
      drawVibeFrame(ctx, rect.width, rect.height, elapsed, preset, s.style, s, {
        energy,
        progress: trackRef.current.progress,
        pulseBurst: previewBurstRef.current,
      });
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const update = <K extends keyof VibeSettings>(key: K, value: VibeSettings[K], storageKey: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    window.yandexMusicMod.setStorageValue(storageKey, value);
    if (key === "preset" || key === "style") {
      previewBurstRef.current = 0.85;
      triggerVibeBurst();
    }
  };

  const shuffleVibe = () => {
    const otherPresets = VIBE_PRESETS.filter((p) => p.id !== settings.preset);
    const nextPreset = otherPresets[Math.floor(Math.random() * otherPresets.length)] ?? VIBE_PRESETS[0]!;
    const nextStyle = VIBE_STYLES[Math.floor(Math.random() * VIBE_STYLES.length)]!.id;
    update("preset", nextPreset.id, "melorvix/vibePreset");
    update("style", nextStyle, "melorvix/vibeStyle");
  };

  const activePreset = getVibePreset(settings.preset);

  return (
    <div className="flex flex-col gap-3">
      {/* Live Hero Preview of "Моя волна" */}
      <div
        className="mx-vibe-hero"
        style={{
          borderColor: `color-mix(in srgb, ${activePreset.accent} 34%, rgba(255,255,255,0.08))`,
          boxShadow: `0 14px 38px rgba(0,0,0,0.4), 0 0 46px color-mix(in srgb, ${activePreset.accent} 18%, transparent)`,
        }}
      >
        <canvas ref={canvasRef} className="mx-vibe-hero-canvas" />
        <div className="mx-vibe-hero-overlay">
          <div className="flex items-center justify-between gap-2">
            <span className="mx-vibe-chip">
              <Sparkles className="size-3" />
              Моя волна
            </span>
            <button
              type="button"
              onClick={shuffleVibe}
              className="mx-vibe-chip hover:bg-black/65 transition cursor-pointer"
              title="Случайный вайб"
            >
              <Shuffle className="size-3" />
              Микс
            </button>
          </div>

          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[18px] font-bold tracking-tight text-white leading-tight truncate">
                {trackInfo ? trackInfo.title : activePreset.label}
              </div>
              <div className="text-[12px] text-white/75 mt-0.5 truncate">
                {trackInfo ? trackInfo.artist || "Моя волна" : activePreset.desc}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white/90 border border-white/10">
              <Disc3
                className={`size-3.5 ${settings.enabled ? "animate-spin" : ""}`}
                style={{ animationDuration: "5s", color: activePreset.accent }}
              />
              {VIBE_STYLES.find((st) => st.id === settings.style)?.label}
            </div>
          </div>
        </div>
      </div>

      {/* Animation Style + Sliders */}
      <div className="mx-card p-3 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Стиль волны</span>
          <span className="text-[11px] text-muted-foreground">{activePreset.label}</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {VIBE_STYLES.map((st) => {
            const active = settings.style === st.id;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={active}
                className="mx-style-pill px-3 flex-1 min-w-[70px]"
                onClick={() => update("style", st.id, "melorvix/vibeStyle")}
              >
                {st.label}
              </button>
            );
          })}
        </div>

        {/* 8 Palette Orbs */}
        <div className="flex flex-col gap-2 pt-0.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Палитра</span>
          <div className="grid grid-cols-4 gap-1.5">
            {VIBE_PRESETS.map((preset) => {
              const active = settings.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  className="mx-preset-tile flex-col justify-center gap-1 py-2 px-1"
                  style={
                    {
                      "--preset-accent": preset.accent,
                      "--preset-c2": preset.colors[1],
                    } as React.CSSProperties
                  }
                  onClick={() => update("preset", preset.id, "melorvix/vibePreset")}
                >
                  <span className="mx-preset-orb">
                    {active && <Check className="size-3 text-[#090d0b] stroke-[3]" />}
                  </span>
                  <span className="text-[11px] font-semibold leading-tight truncate max-w-full">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 pt-1 border-t border-border">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Энергия и скорость</span>
              <span className="font-semibold tabular-nums">{Math.round(settings.intensity * 100)}%</span>
            </div>
            <Slider
              value={[settings.intensity]}
              min={0.4}
              max={1.6}
              step={0.05}
              onValueChange={(v) => update("intensity", v[0]!, "melorvix/vibeIntensity")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Яркость свечения</span>
              <span className="font-semibold tabular-nums">{Math.round(settings.glow * 100)}%</span>
            </div>
            <Slider
              value={[settings.glow]}
              min={0.4}
              max={1.5}
              step={0.05}
              onValueChange={(v) => update("glow", v[0]!, "melorvix/vibeGlow")}
            />
          </div>
        </div>
      </div>

      {/* Focused Switches */}
      <div className="mx-card p-2 flex flex-col gap-1.5">
        <div className="mx-setting-row">
          <div>
            <Label htmlFor="mx-vibe-enabled">Живая анимация волны</Label>
            <p className="mx-setting-desc">Реагирует на паузу и смену трека</p>
          </div>
          <Switch
            id="mx-vibe-enabled"
            checked={settings.enabled}
            onCheckedChange={(v) => update("enabled", v, "melorvix/vibeEnabled")}
          />
        </div>

        <div className="mx-setting-row">
          <div>
            <Label htmlFor="mx-spotify-skin">Стиль в духе Spotify</Label>
            <p className="mx-setting-desc">Тёмный графит, скругления и мягкий плеер</p>
          </div>
          <Switch
            id="mx-spotify-skin"
            checked={settings.spotifySkin}
            onCheckedChange={(v) => update("spotifySkin", v, "melorvix/spotifySkin")}
          />
        </div>

        <div className="mx-setting-row">
          <div>
            <Label htmlFor="mx-ambient-glow">Ореол вокруг страницы</Label>
            <p className="mx-setting-desc">Подсветка верха окна в цвет волны</p>
          </div>
          <Switch
            id="mx-ambient-glow"
            checked={settings.ambientGlow}
            onCheckedChange={(v) => update("ambientGlow", v, "melorvix/vibeAmbientGlow")}
          />
        </div>

        <div className="mx-setting-row">
          <div>
            <Label htmlFor="mx-particles">Светящиеся частицы</Label>
            <p className="mx-setting-desc">Лёгкие искры поверх фона волны</p>
          </div>
          <Switch
            id="mx-particles"
            checked={settings.particles}
            onCheckedChange={(v) => update("particles", v, "melorvix/vibeParticles")}
          />
        </div>

        <div className="mx-setting-row">
          <div>
            <Label htmlFor="mx-progress-glow">Полоса прогресса на волне</Label>
            <p className="mx-setting-desc">Тонкая светящаяся линия снизу блока</p>
          </div>
          <Switch
            id="mx-progress-glow"
            checked={settings.progressGlow}
            onCheckedChange={(v) => update("progressGlow", v, "melorvix/vibeProgressGlow")}
          />
        </div>

        <div className="mx-setting-row">
          <div>
            <Label htmlFor="mx-compact-nav">Компактное меню</Label>
            <p className="mx-setting-desc">Скрывает подкасты, концерты и «Детям»</p>
          </div>
          <Switch
            id="mx-compact-nav"
            checked={props.compactMenu}
            onCheckedChange={props.onCompactMenuChange}
          />
        </div>
      </div>

      {/* Quick mood / game launches */}
      <div className="mx-card p-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <AudioLines className="size-3.5 text-[var(--mx-accent)]" />
          Быстрый запуск по вайбу
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_MOODS.map(({ label, query, icon: Icon }) => (
            <a
              key={label}
              href={"/search?text=" + encodeURIComponent(query)}
              className="mx-mood-pill"
              onClick={() => props.onClosePanel?.()}
            >
              <Icon className="size-3.5" />
              {label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

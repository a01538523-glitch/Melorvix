import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AudioLines,
  Brain,
  CloudMoon,
  CloudRain,
  Disc3,
  Gamepad2,
  Heart,
  Joystick,
  Leaf,
  Sun,
  Swords,
  Target,
  X,
  Zap,
} from "lucide-react";

type Mode = "games" | "mood";

interface Choice {
  title: string;
  desc: string;
  query: string;
  color: string;
  icon: React.ComponentType<{ className?: string }>;
}

const choices: Record<Mode, Choice[]> = {
  games: [
    {
      title: "Музыка для игр",
      desc: "Универсальные плейлисты",
      query: "музыка для игр",
      color: "#7c67e8",
      icon: Gamepad2,
    },
    {
      title: "Саундтреки",
      desc: "OST любимых тайтлов",
      query: "саундтреки из игр",
      color: "#4a7ee0",
      icon: Disc3,
    },
    {
      title: "Экшен",
      desc: "Боевой темп и драйв",
      query: "энергичная игровая музыка",
      color: "#df5863",
      icon: Swords,
    },
    {
      title: "Ретро и 8 бит",
      desc: "Чиптюн и пиксель-вайб",
      query: "8 bit chiptune",
      color: "#b467d4",
      icon: Joystick,
    },
    {
      title: "Атмосферная",
      desc: "Эмбиент для погружения",
      query: "ambient game soundtrack",
      color: "#38a391",
      icon: CloudMoon,
    },
    {
      title: "Для фокуса",
      desc: "Без лишнего отвлечения",
      query: "gaming focus music",
      color: "#5d74c7",
      icon: Target,
    },
  ],
  mood: [
    {
      title: "Спокойная",
      desc: "Мягкий фон и отдых",
      query: "спокойная музыка",
      color: "#3b9ca6",
      icon: Leaf,
    },
    {
      title: "Весёлая",
      desc: "Лёгкий позитивный ритм",
      query: "весёлая музыка",
      color: "#d49435",
      icon: Sun,
    },
    {
      title: "Энергичная",
      desc: "Заряд на весь день",
      query: "энергичная музыка",
      color: "#de5e56",
      icon: Zap,
    },
    {
      title: "Грустная",
      desc: "Для тихих раздумий",
      query: "грустная музыка",
      color: "#567fc4",
      icon: CloudRain,
    },
    {
      title: "Романтичная",
      desc: "Тёплый вечерний настрой",
      query: "романтическая музыка",
      color: "#c95c8f",
      icon: Heart,
    },
    {
      title: "Концентрация",
      desc: "Учёба, код и работа",
      query: "музыка для концентрации",
      color: "#7663c7",
      icon: Brain,
    },
  ],
};

export function DiscoveryMenu() {
  const [mount, setMount] = useState<HTMLLIElement | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let node: HTMLLIElement | null = null;
    const place = () => {
      const link = document.querySelector<HTMLAnchorElement>(
        'aside[data-test-id="NAVBAR"] li a[href="/home"], aside[data-test-id="NAVBAR"] li a[href="/"]',
      );
      const item = link?.closest("li");
      if (!item?.parentElement) return;
      if (node?.isConnected && node.parentElement === item.parentElement) return;
      node?.remove();
      node = document.createElement("li");
      node.className = item.className;
      node.dataset.melorvixDiscovery = "true";
      item.after(node);
      setMount(node);
    };
    place();
    const observer = new MutationObserver(place);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      node?.remove();
    };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (mode && element && !element.open) element.showModal();
  }, [mode]);

  return (
    <>
      {mount &&
        createPortal(
          <div className="melorvix-discovery-links">
            <button type="button" onClick={() => setMode("games")} aria-haspopup="dialog" title="Музыка для игр">
              <Gamepad2 size={18} />
              <span>Музыка для игр</span>
            </button>
            <button type="button" onClick={() => setMode("mood")} aria-haspopup="dialog" title="По настроению">
              <AudioLines size={18} />
              <span>По настроению</span>
            </button>
          </div>,
          mount,
        )}
      {mode &&
        createPortal(
          <dialog
            ref={dialog}
            className="melorvix-discovery-dialog"
            onClose={() => setMode(null)}
            onClick={(event) => {
              if (event.target === event.currentTarget) event.currentTarget.close();
            }}
          >
            <div className="melorvix-discovery-content">
              <div className="melorvix-discovery-header">
                <div className="melorvix-discovery-title-wrap">
                  <span className="mx-card-icon size-10 rounded-xl">
                    {mode === "games" ? <Gamepad2 className="size-5" /> : <AudioLines className="size-5" />}
                  </span>
                  <div>
                    <h2>{mode === "games" ? "Музыка для игр" : "Выбор настроения"}</h2>
                    <p className="melorvix-discovery-subtitle">
                      {mode === "games"
                        ? "Подберите саундтрек под любимый жанр"
                        : "Откройте подборку под текущий настрой"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="melorvix-discovery-close"
                  aria-label="Закрыть"
                  onClick={() => dialog.current?.close()}
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="melorvix-discovery-grid">
                {choices[mode].map(({ title, desc, query, color, icon: Icon }) => (
                  <a
                    key={title}
                    className="melorvix-discovery-tile"
                    style={{ "--tile-color": color } as React.CSSProperties}
                    href={"/search?text=" + encodeURIComponent(query)}
                    onClick={() => dialog.current?.close()}
                  >
                    <span className="melorvix-discovery-tile-icon">
                      <Icon className="size-4" />
                    </span>
                    <div>
                      <div className="melorvix-discovery-tile-title">{title}</div>
                      <div className="melorvix-discovery-tile-desc">{desc}</div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AudioLines, Gamepad2, X } from "lucide-react";

type Mode = "games" | "mood";

const choices: Record<Mode, { title: string; query: string; color: string }[]> = {
  games: [
    { title: "Музыка для игр", query: "музыка для игр", color: "#7756c9" },
    { title: "Саундтреки", query: "саундтреки из игр", color: "#4169b1" },
    { title: "Экшен", query: "энергичная игровая музыка", color: "#bc4c50" },
    { title: "Ретро и 8 бит", query: "8 bit chiptune", color: "#a258b7" },
    { title: "Атмосферная", query: "ambient game soundtrack", color: "#388779" },
    { title: "Для фокуса", query: "gaming focus music", color: "#5265a7" },
  ],
  mood: [
    { title: "Спокойная", query: "спокойная музыка", color: "#397d83" },
    { title: "Весёлая", query: "весёлая музыка", color: "#b27828" },
    { title: "Энергичная", query: "энергичная музыка", color: "#b34c47" },
    { title: "Грустная", query: "грустная музыка", color: "#496da4" },
    { title: "Романтичная", query: "романтическая музыка", color: "#a84d79" },
    { title: "Для концентрации", query: "музыка для концентрации", color: "#6654a4" },
  ],
};

export function DiscoveryMenu() {
  const [mount, setMount] = useState<HTMLLIElement | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let node: HTMLLIElement | null = null;
    const place = () => {
      const link = document.querySelector<HTMLAnchorElement>('aside[data-test-id="NAVBAR"] li a[href="/home"], aside[data-test-id="NAVBAR"] li a[href="/"]');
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
    return () => { observer.disconnect(); node?.remove(); };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (mode && element && !element.open) element.showModal();
  }, [mode]);

  return <>
    {mount && createPortal(
      <div className="melorvix-discovery-links">
        <button type="button" onClick={() => setMode("games")} aria-haspopup="dialog"><Gamepad2 size={20} /><span>Музыка для игр</span></button>
        <button type="button" onClick={() => setMode("mood")} aria-haspopup="dialog"><AudioLines size={20} /><span>По настроению</span></button>
      </div>, mount)}
    {mode && createPortal(
      <dialog ref={dialog} className="melorvix-discovery-dialog" onClose={() => setMode(null)} onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
        <div className="melorvix-discovery-content">
          <div className="melorvix-discovery-header">
            <h2>{mode === "games" ? "Музыка для игр" : "Выбор настроения"}</h2>
            <button type="button" aria-label="Закрыть" onClick={() => dialog.current?.close()}><X size={20} /></button>
          </div>
          <p>Выберите направление, чтобы найти музыку.</p>
          <div className="melorvix-discovery-grid">
            {choices[mode].map((choice) => <a key={choice.title} style={{ backgroundColor: choice.color }}
              href={"/search?text=" + encodeURIComponent(choice.query)} onClick={() => dialog.current?.close()}>{choice.title}</a>)}
          </div>
        </div>
      </dialog>, document.body)}
  </>;
}

import { ThemeProvider } from "./contexts/ThemeContext";
import { DiscoveryMenu } from "./DiscoveryMenu";
import { useQuery } from "@tanstack/react-query";

import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@ui/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui/components/ui/tooltip";
import { ScrollArea } from "@ui/components/ui/scroll-area";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Toaster } from "@ui/components/ui/sonner";

import { Playground } from "@ui/components/playground";
import { IPChecker } from "@ui/components/ip-checker";
import { FontChanger } from "@ui/components/font-changer";
import { Devtools } from "@ui/components/devtools";
import { Downloader } from "@ui/components/downloader";
import { AutoBestQuality } from "@ui/components/auto-best-quality";
import { DiscordRPC } from "@ui/components/discord-rpc";
import { Settings } from "@ui/components/settings";
import { AutoLiker } from "@ui/components/auto-liker";
import { ExperimentsToggle } from "@ui/components/experiments-toggle";
import { ScaleChanger } from "@ui/components/scale-changer";
import { CustomThemes } from "@ui/components/custom-themes";
import { NewYearSnowfall, NewYearSnowfallAnimation } from "@ui/components/snowfall-animation";

import { Button } from "./components/ui/button";
import { Switch } from "./components/ui/switch";
import { Label } from "./components/ui/label";

import logo from "@ui/assets/logo.webp?inline";
import discordBg from "@ui/assets/discord-bg.png?inline";
import boostyBg from "@ui/assets/boosty-bg.png?inline";

import { FaDiscord, FaGithub } from "react-icons/fa";
import { SiBoosty } from "react-icons/si";
import { RxUpdate } from "react-icons/rx";
import { Search, X, SlidersHorizontal, Palette, Wrench } from "lucide-react";

const IS_DEV = false;
const DISCORD_INVITE_URL = "https://discord.gg/4nK7nk2sY8";
const BOOSTY_URL = "https://boosty.to/yandexmusic";
const GITHUB_REPO_URL = "https://github.com/a01538523-glitch/Melorvix/";

function isNewerVersion(remote: string, local: string) {
  const parse = (value: string) => /^\d+\.\d+\.\d+$/.test(value) ? value.split(".").map(Number) : null;
  const next = parse(remote);
  const current = parse(local);
  if (!next || !current) return false;
  for (let i = 0; i < 3; i++) {
    if (next[i]! !== current[i]!) return next[i]! > current[i]!;
  }
  return false;
}

export default function App() {
  const [mountNode, setMountNode] = useState<HTMLDivElement | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(IS_DEV);
  const [devtoolsEnabled, setDevtoolsEnabled] = useState(false);
  const [compactMenu, setCompactMenu] = useState(true);
  const [section, setSection] = useState("all");
  const [search, setSearch] = useState("");

  const sections = [
    { id: "all", label: "Все", icon: SlidersHorizontal },
    { id: "appearance", label: "Внешний вид", icon: Palette },
    { id: "settings", label: "Настройки", icon: Wrench },
  ];
  const matches = (group: string, title: string) =>
    (!search.trim() && (section === "all" || section === group)) ||
    (!!search.trim() && title.toLocaleLowerCase("ru").includes(search.trim().toLocaleLowerCase("ru")));
  const item = (group: string, title: string, content: React.ReactNode) => (
    <div hidden={!matches(group, title)}>{content}</div>
  );

  useEffect(() => {
    let active = true;
    Promise.resolve(window.yandexMusicMod.getStorageValue("melorvix/compactMenu"))
      .then((value) => {
        if (active && typeof value === "boolean") setCompactMenu(value);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("melorvix-compact-menu", compactMenu);
    return () => document.documentElement.classList.remove("melorvix-compact-menu");
  }, [compactMenu]);

  const appMetaQuery = useQuery({
    queryKey: ["appMeta"],
    queryFn: async () => {
      const data = await fetch(
        "https://raw.githubusercontent.com/a01538523-glitch/Melorvix/refs/heads/master/.meta/meta.json",
      );
      if (data.status !== 200) {
        throw new Error("Failed to fetch app meta");
      }
      return data.json();
    },
    enabled: true,
    retry: true,
  });

  useEffect(() => {
    (async () => {
      setDevtoolsEnabled((await window.yandexMusicMod.getStorageValue("devtools/enabled")) || false);
    })();

    window.yandexMusicMod.onStorageChanged((key: string, value: any) => {
      if (key.includes("devtools/enabled")) setDevtoolsEnabled(value);
    });
  }, []);

  useEffect(() => {
    const targetSelector = 'div[class*="NavbarDesktopUserWidget_userProfileContainer"]';
    const containerId = "mod-sheet-container";

    const checkAndPlaceButton = () => {
      const targetElement = IS_DEV ? document.body : document.querySelector(targetSelector);
      let container = document.getElementById(containerId) as HTMLDivElement | null;

      if (targetElement) {
        if (!container) {
          container = document.createElement("div");
          container.id = containerId;
          container.style.display = "flex";
          container.style.justifyContent = "center";

          targetElement.parentNode?.insertBefore(container, targetElement);
        }
        setMountNode(container);
      } else {
        if (container) {
          container.remove();
        }
        setMountNode(null);
      }
    };

    checkAndPlaceButton();

    const observer = new MutationObserver(checkAndPlaceButton);

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      const container = document.getElementById(containerId);
      if (container) {
        container.remove();
      }
    };
  }, []);

  const sheetTrigger = (
    <>
      <SheetTrigger className="flex w-full items-center justify-center gap-2.5 rounded-full border-2 border-[var(--ym-outline-color-primary-disabled)] p-[5px] text-[var(--ym-controls-color-primary-text-enabled_variant)] transition-colors duration-100 ease-in-out hover:bg-[var(--ym-surface-color-primary-enabled-list)] px-6">
        <div
          className="h-[25px] w-[25px] bg-contain bg-no-repeat"
          style={{
            backgroundImage: `url(${logo})`,
          }}
        ></div>
        <span className="trigger-text hidden lg:inline">Melorvix</span>
        <Toaster position="bottom-right" />
      </SheetTrigger>

      <NewYearSnowfallAnimation />
    </>
  );

  return (
    <ThemeProvider>
      <DiscoveryMenu />
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        {mountNode && createPortal(sheetTrigger, mountNode)}
        <SheetContent side="left" className="mod-panel w-full gap-0 border-r lg:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
          <div
            id="header"
            className="flex items-center justify-between px-4"
            style={{
              height: "var(--ym-spacer-size-xxxl)",
              backgroundColor: "var(--ym-background-color-primary-enabled-basic)",
            }}
          ></div>

          <div className="mod-panel-header flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div
                className="h-6 w-6 bg-contain bg-no-repeat"
                style={{
                  backgroundImage: `url(${logo})`,
                }}
              />
              <SheetTitle className="text-foreground text-lg font-semibold">Melorvix</SheetTitle>
              <span className="text-muted-foreground text-xs font-semibold">v{import.meta.env.VITE_MOD_VERSION}</span>
            </div>

            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => window.open(DISCORD_INVITE_URL, "_blank", "noreferrer")}
                  >
                    <FaDiscord className="text-blue-500 h-[1.3rem]! w-[1.3rem]!" fill="currentColor" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p>Discord сервер</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => window.open(GITHUB_REPO_URL, "_blank", "noreferrer")}
                  >
                    <FaGithub className="text-foreground h-[1.3rem]! w-[1.3rem]!" fill="currentColor" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p>Исходный код на Github</p>
                </TooltipContent>
              </Tooltip>
              <Button variant="ghost" size="icon" aria-label="Закрыть меню" onClick={() => setIsSheetOpen(false)}>
                <X className="size-4" />
              </Button>
            </div>
          </div>

          <SheetDescription className="sr-only">Настройки интерфейса и функций мода</SheetDescription>
          <div className="mod-panel-controls">
            <label className="mod-search">
              <Search className="size-4 shrink-0" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск по настройкам" aria-label="Поиск по настройкам" />
              {search && <button type="button" aria-label="Очистить поиск" onClick={() => setSearch("")}><X className="size-4" /></button>}
            </label>
            <nav className="mod-tabs" aria-label="Разделы настроек">
              {sections.map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" aria-pressed={section === id && !search} onClick={() => { setSection(id); setSearch(""); }}>
                  <Icon className="size-4" />{label}
                </button>
              ))}
            </nav>
            <div className="mod-compact-setting">
              <div>
                <Label htmlFor="melorvix-compact-menu">Компактное меню</Label>
                <p>Скрыть подкасты, концерты и детский раздел в боковом меню.</p>
              </div>
              <Switch
                id="melorvix-compact-menu"
                checked={compactMenu}
                onCheckedChange={(value) => {
                  setCompactMenu(value);
                  window.yandexMusicMod.setStorageValue("melorvix/compactMenu", value);
                }}
              />
            </div>
          </div>

          <ScrollArea
            className="flex h-full flex-col p-1 pt-0 overflow-hidden overflow-x-auto overflow-y-auto rounded-md"
            viewportClassName="gap-2"
          >
            {/* Проверка IP адреса на геолокацию, отключил за ненадобностью */}
            {/* {devtoolsEnabled && <IPChecker />} */}

            {appMetaQuery.isSuccess &&
              appMetaQuery.data &&
              isNewerVersion(appMetaQuery.data.modStable, import.meta.env.VITE_MOD_VERSION) && (
                <div
                  className="m-4 py-4 px-5 flex flex-row justify-center items-center gap-3 bg-secondary border-border rounded-xl hover:scale-105 transition-all cursor-pointer"
                  onClick={() => window.open(appMetaQuery.data.downloadUrl, "_blank", "noreferrer")}
                >
                  <RxUpdate className="text-foreground h-[2.5rem]! w-[2.5rem]!" fill="currentColor" />
                  <div className="flex flex-col gap-1 justify-center items-start">
                    <span className="text-foreground text-base font-semibold">
                      Доступно обновление v{appMetaQuery.data.modStable}
                    </span>
                    <span className="text-muted-foreground text-sm">Нажмите, чтобы скачать новую версию мода</span>
                  </div>
                </div>
              )}

            {item("settings", "Скачать треки", <Downloader />)}
            {item("appearance", "Падающий снежок", <NewYearSnowfall />)}
            {item("settings", "Интеграция с Discord", <DiscordRPC />)}
            {item("settings", "Перенести треки из плейлиста", <AutoLiker />)}
            {item("appearance", "Интерфейс и тема", <CustomThemes />)}
            {item("appearance", "Замена шрифтов", <FontChanger />)}
            {item("appearance", "Размер интерфейса", <ScaleChanger />)}
            {item("settings", "Авто-выбор качества", <AutoBestQuality />)}
            {item("settings", "Настройки", <Settings />)}
            {item("settings", "Для разработчиков", <Devtools />)}

            {devtoolsEnabled && (
              <>
                {item("settings", "Экспериментальные функции", <ExperimentsToggle />)}
                {/* <Playground /> */}
              </>
            )}

            <div hidden={!!search || section !== "all"} className="mod-community flex flex-col gap-4 justify-center items-center m-6 ">
              <div
                className="py-3 px-2 w-full flex flex-row justify-center items-center gap-4 border-violet-400 border-1 rounded-xl hover:scale-105 transition-all cursor-pointer opacity-90 dark:opacity-100"
                style={{
                  backgroundImage: `url(${discordBg})`,
                  backgroundSize: "contain",
                  backgroundRepeat: "repeat-x",
                  zoom: ".9",
                }}
                onClick={() => window.open(DISCORD_INVITE_URL, "_blank", "noreferrer")}
              >
                <FaDiscord className="text-white h-[2.5rem]! w-[2.5rem]!" fill="currentColor" />
                <div className="flex flex-col gap-1 justify-center items-start">
                  <span className="text-white text-lg font-semibold">Сообщество исходного проекта</span>
                  <span className="text-slate-200 text-sm mt-[-3px]">Присоединяйтесь к нам в Discord</span>
                </div>
              </div>

              {/* <div
                className="py-3 px-6 w-full flex flex-row justify-center items-center gap-4 border-amber-500 border-1 rounded-xl hover:scale-105 transition-all cursor-pointer opacity-90 dark:opacity-100"
                style={{
                  backgroundImage: `url(${boostyBg})`,
                  backgroundSize: "contain",
                  backgroundRepeat: "repeat-x",
                  zoom: ".9",
                }}
                onClick={() => window.open(BOOSTY_URL, "_blank", "noreferrer")}
              >
                <SiBoosty className="text-white h-[3rem]! w-[3rem]!" fill="currentColor" />
                <div className="flex flex-col gap-1 justify-center items-start">
                  <span className="text-white text-lg font-semibold">Поддержать на boosty</span>
                  <span className="text-white/80 text-sm mt-[-3px]">Ранний доступ к обновлениям и роль в Discord</span>
                </div>
              </div> */}
            </div>
          </ScrollArea>

          <div className="mod-panel-footer">
            <Button variant="outline" className="w-full" onClick={() => setIsSheetOpen(false)}>Закрыть</Button>
          </div>
        </SheetContent>
      </Sheet>
    </ThemeProvider>
  );
}

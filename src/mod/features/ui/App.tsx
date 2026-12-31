import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { FaGithub } from "react-icons/fa";
import { RxUpdate } from "react-icons/rx";
import { ArrowUpRight, X } from "lucide-react";

import { ThemeProvider } from "./contexts/ThemeContext";
import { DiscoveryMenu } from "./DiscoveryMenu";
import { VibeStudio } from "@ui/components/vibe-studio";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@ui/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui/components/ui/tooltip";
import { ScrollArea } from "@ui/components/ui/scroll-area";
import { Toaster } from "@ui/components/ui/sonner";
import { Button } from "./components/ui/button";

import logo from "@ui/assets/logo.webp?inline";

const IS_DEV = false;
const GITHUB_REPO_URL = "https://github.com/a01538523-glitch/Melorvix/";

function isNewerVersion(remote: string, local: string) {
  const parse = (value: string) => (/^\d+\.\d+\.\d+$/.test(value) ? value.split(".").map(Number) : null);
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
  const [compactMenu, setCompactMenu] = useState(true);

  // Alt+M quickly toggles Melorvix Wave Studio from anywhere
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.code === "KeyM") {
        e.preventDefault();
        setIsSheetOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve(window.yandexMusicMod.getStorageValue("melorvix/compactMenu"))
      .then((value) => {
        if (active && typeof value === "boolean") setCompactMenu(value);
      })
      .catch(() => {});

    const unsubscribe = window.yandexMusicMod.onStorageChanged((key: string, value: any) => {
      if (key.includes("melorvix/compactMenu") && typeof value === "boolean") setCompactMenu(value);
    });

    return () => {
      active = false;
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("melorvix-compact-menu", compactMenu);
    return () => document.documentElement.classList.remove("melorvix-compact-menu");
  }, [compactMenu]);

  const handleCompactMenuChange = (value: boolean) => {
    setCompactMenu(value);
    window.yandexMusicMod.setStorageValue("melorvix/compactMenu", value);
  };

  const appMetaQuery = useQuery({
    queryKey: ["appMeta"],
    queryFn: async () => {
      const data = await fetch(
        "https://raw.githubusercontent.com/a01538523-glitch/Melorvix/refs/heads/master/.meta/meta.json",
      );
      if (data.status !== 200) throw new Error("Failed to fetch app meta");
      return data.json();
    },
    enabled: true,
    retry: false,
  });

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
        if (container) container.remove();
        setMountNode(null);
      }
    };

    checkAndPlaceButton();
    const observer = new MutationObserver(checkAndPlaceButton);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      document.getElementById(containerId)?.remove();
    };
  }, []);

  const hasUpdate =
    appMetaQuery.isSuccess &&
    appMetaQuery.data &&
    isNewerVersion(appMetaQuery.data.modStable, import.meta.env.VITE_MOD_VERSION || "");

  const sheetTrigger = (
    <SheetTrigger className="melorvix-trigger flex w-full items-center justify-center gap-2.5 rounded-full px-5 py-1.5 cursor-pointer">
      <div
        className="h-[22px] w-[22px] shrink-0 bg-contain bg-no-repeat"
        style={{ backgroundImage: `url(${logo})` }}
      />
      <span className="trigger-text hidden text-sm font-semibold tracking-tight lg:inline">Melorvix</span>
      <Toaster position="bottom-right" />
    </SheetTrigger>
  );

  return (
    <ThemeProvider>
      <DiscoveryMenu />
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        {mountNode && createPortal(sheetTrigger, mountNode)}
        <SheetContent
          side="left"
          className="mod-panel w-full gap-0 border-r p-0 lg:max-w-[392px]"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div id="header" className="mod-panel-titlebar" />

          <div className="mod-panel-header border-b border-border pb-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="mod-brand-mark">
                <div
                  className="h-5 w-5 bg-contain bg-no-repeat"
                  style={{ backgroundImage: `url(${logo})` }}
                />
              </div>
              <div className="flex min-w-0 items-center gap-2">
                <SheetTitle className="text-foreground text-[17px] font-bold tracking-tight">Melorvix</SheetTitle>
                <span className="mod-version-pill">v{import.meta.env.VITE_MOD_VERSION || "2.3.0"}</span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <span className="hidden sm:inline-flex items-center rounded-full border border-border bg-white/5 px-2 py-0.5 text-[10px] font-medium text-muted-foreground mr-1">
                Alt+M
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 rounded-full"
                    aria-label="Исходный код на GitHub"
                    onClick={() => window.open(GITHUB_REPO_URL, "_blank", "noreferrer")}
                  >
                    <FaGithub className="size-4" fill="currentColor" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">GitHub</TooltipContent>
              </Tooltip>

              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-full"
                aria-label="Закрыть панель"
                onClick={() => setIsSheetOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          <SheetDescription className="sr-only">Моя волна Studio — настройки анимации и стиля Melorvix</SheetDescription>

          <ScrollArea className="flex-1 overflow-hidden">
            <div className="flex flex-col gap-3 p-3.5 pb-6">
              {hasUpdate && (
                <button
                  type="button"
                  className="mx-update-banner w-full text-left"
                  onClick={() => window.open(appMetaQuery.data.downloadUrl, "_blank", "noreferrer")}
                >
                  <span className="mx-card-icon size-9">
                    <RxUpdate className="size-5" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-foreground text-[13px] font-semibold leading-tight">
                      Вышел Melorvix v{appMetaQuery.data.modStable}
                    </span>
                    <span className="text-muted-foreground text-xs mt-0.5">Открыть релиз</span>
                  </div>
                  <ArrowUpRight className="text-muted-foreground size-4 shrink-0" />
                </button>
              )}

              <VibeStudio
                compactMenu={compactMenu}
                onCompactMenuChange={handleCompactMenuChange}
                onClosePanel={() => setIsSheetOpen(false)}
              />
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </ThemeProvider>
  );
}

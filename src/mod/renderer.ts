import { initFetchInterceptor } from "~/mod/features/utils";

// Перехват запросов к Yandex API (нужно для работы плеера и треков)
initFetchInterceptor();

// Базовая разблокировка воспроизведения
import "./features/plus-unlocker";

// Движок живой «Моей волны» и стиль в духе Spotify
import "./features/custom-themes";

// Интерфейс Melorvix (Моя волна Studio)
import "./features/ui/index";

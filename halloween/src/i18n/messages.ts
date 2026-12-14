import { translations } from "./translations";

type Key = keyof typeof translations.en;
type Message = (values?: Record<string, string>) => string;

const LOCALES = ["de", "en", "fr", "zh"] as const;
const inPage = typeof document !== "undefined";
const asked = inPage ? new URLSearchParams(location.search).get("lang") : "en";

function pick(): keyof typeof translations {
  for (const tag of asked ? [asked] : navigator.languages) {
    const primary = tag.toLowerCase().split(/[-_]/)[0];
    for (const locale of LOCALES) if (locale === primary) return locale;
  }
  return "en";
}

const locale = pick();
if (inPage) document.documentElement.lang = locale === "zh" ? "zh-Hans" : locale;

function message(key: Key): Message {
  const text = translations[locale][key];
  return (values = {}) => text.replace(/\{(\w+)\}/g, (hole, name: string) => values[name] ?? hole);
}

export const m = {
  halloween_acceleration_chrome: message("halloween_acceleration_chrome"),
  halloween_acceleration_chrome_1: message("halloween_acceleration_chrome_1"),
  halloween_acceleration_chrome_2: message("halloween_acceleration_chrome_2"),
  halloween_acceleration_chrome_3: message("halloween_acceleration_chrome_3"),
  halloween_acceleration_confirm: message("halloween_acceleration_confirm"),
  halloween_acceleration_explanation: message("halloween_acceleration_explanation"),
  halloween_acceleration_firefox: message("halloween_acceleration_firefox"),
  halloween_acceleration_firefox_1: message("halloween_acceleration_firefox_1"),
  halloween_acceleration_firefox_2: message("halloween_acceleration_firefox_2"),
  halloween_acceleration_firefox_3: message("halloween_acceleration_firefox_3"),
  halloween_acceleration_guide: message("halloween_acceleration_guide"),
  halloween_acceleration_help: message("halloween_acceleration_help"),
  halloween_acceleration_required: message("halloween_acceleration_required"),
  halloween_credits_code: message("halloween_credits_code"),
  halloween_credits_images: message("halloween_credits_images"),
  halloween_credits_label: message("halloween_credits_label"),
  halloween_credits_models: message("halloween_credits_models"),
  halloween_credits_music: message("halloween_credits_music"),
  halloween_credits_sounds: message("halloween_credits_sounds"),
  halloween_credits_videos: message("halloween_credits_videos"),
  halloween_flashlight_toggle: message("halloween_flashlight_toggle"),
  halloween_guide_subtitle: message("halloween_guide_subtitle"),
  halloween_hint_alarm: message("halloween_hint_alarm"),
  halloween_intro_enter: message("halloween_intro_enter"),
  halloween_intro_fullscreen: message("halloween_intro_fullscreen"),
  halloween_intro_lead: message("halloween_intro_lead"),
  halloween_intro_skip: message("halloween_intro_skip"),
  halloween_intro_warning: message("halloween_intro_warning"),
  halloween_mode: message("halloween_mode"),
  halloween_scene_exit: message("halloween_scene_exit"),
  halloween_scene_load_error: message("halloween_scene_load_error"),
  halloween_wall_arrows: message("halloween_wall_arrows"),
  halloween_wall_click: message("halloween_wall_click"),
  halloween_wall_escape: message("halloween_wall_escape"),
  halloween_wall_flee: message("halloween_wall_flee"),
  halloween_wall_lamp: message("halloween_wall_lamp"),
  halloween_wall_look: message("halloween_wall_look"),
  halloween_wall_mouse: message("halloween_wall_mouse"),
  halloween_wall_run: message("halloween_wall_run"),
  halloween_wall_shift: message("halloween_wall_shift"),
  halloween_wall_walk: message("halloween_wall_walk"),
  ui_retry: message("ui_retry"),
} satisfies Record<Key, Message>;

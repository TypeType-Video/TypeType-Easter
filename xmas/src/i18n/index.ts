import { locale } from "./choice";
import type { Messages } from "./fr";
import { TABLE } from "./table";

const SAMPLE = locale === "zh" ? "a你" : "a";

await document.fonts.load('12px "Pixelify Sans"', SAMPLE).catch((error: unknown) => {
  console.warn("The pixel font did not load:", error);
});

export const t: Messages = TABLE[locale];

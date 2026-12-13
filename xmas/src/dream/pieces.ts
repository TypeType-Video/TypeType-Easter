import { asset } from "../core/asset";
import { drawingUrls } from "../wake/drawing";
import { soundUrls } from "./audio-stems";
import { sheetUrls } from "./white-paint";

export async function pieces(): Promise<string[]> {
  return [...drawingUrls(), ...(await soundUrls()), ...sheetUrls(), asset("dream/bois.avif")];
}

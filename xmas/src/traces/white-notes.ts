import { speaker } from "../pause";
import { farNotes } from "./far-notes";

const LEVEL = 0.24;

export function whiteNotes(wait: number): AudioContext {
  const context = new AudioContext();
  farNotes(context, speaker(context), LEVEL, wait);
  return context;
}

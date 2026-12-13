import type { Moment } from "./moment";

export type Mood = {
  readonly t: number;
  readonly x: number;
  readonly y: number;
  readonly open: number;
  readonly stare: number;
  readonly squint: number;
};

export function moodOf(
  { t, since, next, voice, heart }: Moment,
  who: 0 | 1,
  gaze: { readonly x: number; readonly y: number },
): Mood {
  const shot = since[who] < 0 ? 0 : Math.exp(-since[who] * 9);
  const sung = voice[who] * (5 + Math.sin(t * 34));
  return {
    t,
    ...gaze,
    open: Math.round(Math.min(8, Math.max(sung, 4 * shot))),
    stare: heart,
    squint: next[who] < 0.16 ? 0.45 * (1 - heart) : 0,
  };
}

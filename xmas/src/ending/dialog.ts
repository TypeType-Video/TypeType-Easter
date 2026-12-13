import { asset } from "../core/asset";
import { fetchBytes } from "../core/fetch-bytes";
import { t } from "../i18n";

const SILENT_LETTER = 60;

export type Line = { who: string; text: string; voice: string };

export const LINES = {
  me: { who: t.you, text: "... where am I?", voice: "me" },
  ane: { who: t.anesthetist, text: "He's awake?! Mask! Mask, now!", voice: "ane" },
  sur: { who: t.surgeon, text: "These f*cking interns.", voice: "sur" },
} as const satisfies Record<string, Line>;

export type Dialog = {
  say(line: Line): Promise<void>;
  hide(): void;
};

const STYLE = `
.box-a { position: fixed; left: 5%; right: 5%; bottom: 6%; min-height: 18%; padding: 14px 20px; background: #000; border: 6px solid #fff;
  color: #fff; font-family: "Pixelify Sans", monospace; border-radius: 2px; z-index: 20; opacity: 0; transition: opacity 0.15s; pointer-events: none; }
.box-a.on { opacity: 1; }
.box-a .who { font-size: clamp(14px, 1.6vw, 22px); margin-bottom: 6px; opacity: 0.85; }
.box-a .say { font-size: clamp(18px, 2.8vw, 40px); line-height: 1.3; white-space: pre-wrap; }`;

export function createDialog(ctx: AudioContext, out: AudioNode): Dialog {
  const style = document.createElement("style");
  style.textContent = STYLE;
  document.head.append(style);
  const box = document.createElement("div");
  box.className = "box-a";
  box.setAttribute("role", "status");
  const who = document.createElement("div");
  who.className = "who";
  const say = document.createElement("div");
  say.className = "say";
  box.append(who, say);
  document.body.append(box);
  const voices = new Map<string, Promise<AudioBuffer | null>>();
  function load(name: string): Promise<AudioBuffer | null> {
    const known = voices.get(name);
    if (known) return known;
    const buffer = fetchBytes(asset(`ending/voice-${name}.mp3`))
      .then((data) => ctx.decodeAudioData(data))
      .catch((error: unknown) => {
        console.warn(`The voice line ${name} is shown without sound:`, error);
        return null;
      });
    voices.set(name, buffer);
    return buffer;
  }
  for (const line of Object.values(LINES)) void load(line.voice);
  const state = { token: 0 };
  return {
    async say(line) {
      state.token += 1;
      const mine = state.token;
      const buffer = await load(line.voice);
      if (mine !== state.token) return;
      who.textContent = line.who;
      say.textContent = "";
      box.classList.add("on");
      if (buffer) {
        const source = new AudioBufferSourceNode(ctx, { buffer });
        source.connect(out);
        source.start();
      }
      const started = performance.now();
      const long = buffer ? buffer.duration * 1000 : line.text.length * SILENT_LETTER;
      await new Promise<void>((done) => {
        const type = (): void => {
          if (mine !== state.token) {
            done();
            return;
          }
          const k = Math.min(1, (performance.now() - started) / (long * 0.85));
          say.textContent = line.text.slice(0, Math.ceil(k * line.text.length));
          if (performance.now() - started < long) requestAnimationFrame(type);
          else done();
        };
        type();
      });
    },
    hide() {
      state.token += 1;
      box.classList.remove("on");
    },
  };
}

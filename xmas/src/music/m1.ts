import { seeded } from "../core/random";
import { createGraph } from "./m1-graph";
import { createInstruments } from "./m1-instruments";
import { createKit, createVoices } from "./m1-kit";
import { createPlayer } from "./m1-play";
import { scoreAt } from "./m1-reprises";
import { createRoute, type Route } from "./m1-route";
import { STEP } from "./m1-score";

const AHEAD = 0.3;
const TICK = 40;
const SETTLE_MS = 300;
const LOUD = 0.8;

export type M1 = {
  start(from: number, at: number, until?: number): void;
  stop(seconds?: number): void;
  fade(to: number, seconds: number): void;
  readonly route: Route | null;
  readonly startedAt: number;
  readonly from: number;
};

type Session = { stop(seconds?: number): void; readonly route: Route };

export function createM1(ctx: AudioContext, destination: AudioNode, didge?: AudioBuffer): M1 {
  const random = seeded(136);
  const kit = createKit(ctx, random);
  const master = new GainNode(ctx, { gain: LOUD });
  master.connect(new DynamicsCompressorNode(ctx)).connect(destination);
  const state: { live: Session | null; startedAt: number; from: number; loud: number } = {
    live: null,
    loud: 1,
    startedAt: 0,
    from: 0,
  };

  function session(from: number, t0: number, until: number | undefined): Session {
    const voices = createVoices(ctx, kit, random);
    const graph = createGraph(ctx, kit, voices, master, scoreAt(from), didge);
    const play = createPlayer(graph, createInstruments(ctx, kit, graph));
    const route = createRoute(from, t0);
    function due(): boolean {
      if (until !== undefined) return route.played < until - from;
      return t0 + route.played * STEP < ctx.currentTime + AHEAD;
    }
    function book(): void {
      while (due()) {
        const t = t0 + route.played * STEP;
        const step = route.take(t);
        if (t >= ctx.currentTime) play(scoreAt(step, route.pass), t);
      }
    }
    book();
    const timer = until === undefined ? setInterval(book, TICK) : 0;
    return {
      route,
      stop(seconds = 0.4) {
        const t = ctx.currentTime;
        graph.out.gain.cancelScheduledValues(t);
        graph.out.gain.setValueAtTime(graph.out.gain.value, t);
        graph.out.gain.linearRampToValueAtTime(0, t + seconds);
        setTimeout(
          () => {
            clearInterval(timer);
            for (const n of voices.nodes) n.stop();
            graph.out.disconnect();
          },
          seconds * 1000 + SETTLE_MS,
        );
      },
    };
  }

  return {
    start(from, at, until) {
      state.live?.stop();
      state.from = from;
      state.startedAt = at;
      state.live = session(from, at, until);
    },
    stop(seconds) {
      state.live?.stop(seconds);
      state.live = null;
    },
    fade(to, seconds) {
      if (state.loud === to) return;
      state.loud = to;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(LOUD * to, now + seconds);
    },
    get route() {
      return state.live?.route ?? null;
    },
    get startedAt() {
      return state.startedAt;
    },
    get from() {
      return state.from;
    },
  };
}

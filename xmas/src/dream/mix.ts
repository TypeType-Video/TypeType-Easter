import type { Dream } from "./dream";
import { ramp } from "./glsl";
import { GONE, OFF, ON } from "./tv-time";

function nurserySong({ live, player, nursery, white, audio }: Dream): void {
  const m = live.mode;
  const deep = nursery.state.deep;
  const go = m === "room" ? white.state.swing : 1;
  const leaving = 1 - ramp(-0.5, -7, player.pos.y);
  const near = m === "sink" ? leaving : m === "room" || m === "nursery" ? 1 : 0;
  const lit =
    m === "end" ? ramp(ON, ON + 7, live.done) * (1 - ramp(OFF - 1, GONE + 2, live.done)) : 0;
  const home =
    ramp(0, 3, live.done) *
    (1.3 - 0.6 * ramp(OFF, GONE, live.done)) *
    (1 - ramp(GONE + 3, GONE + 16, live.done));
  audio.level("toy", near * (0.3 + 0.7 * ramp(0, 8, deep)) * go * 1.25 + home);
  audio.level("chord", near * ramp(11, 27, deep) + lit);
  audio.level("lead", near * ramp(36, 52, deep) * 1.1 + lit * 1.1);
  audio.level("drum", near * ramp(64, 82, deep) + lit);
  const waking = 1.5 * ramp(1, 5, live.endT) * (1 - ramp(0, 4, live.done));
  audio.level("coeur", m === "end" ? waking : m === "room" ? 0.9 * (1 - go) : 0);
}

function poolSong({ live, player, pool, drain, audio }: Dream): void {
  const m = live.mode;
  const q = drain.state;
  const far = m === "sink" ? 0 : pool.state.far;
  const spin = m === "whirl" ? ramp(0.3, 4.6, q.t) : 0;
  const level =
    m === "sink"
      ? ramp(-1.5, -7, player.pos.y)
      : m === "pool"
        ? 1
        : m === "whirl"
          ? 1 - ramp(0, 1.2, q.t)
          : 0;
  if (m === "whirl") audio.roar(0.35 + 2.3 * spin, 170 + 2300 * spin * spin);
  else if (m === "fall") audio.roar(2.3, 1500 + 2200 * q.speed);
  else audio.roar(0, 160);
  audio.level("piscine-fond", level);
  audio.level("piscine-keys", level * ramp(9, 30, far));
  audio.level("piscine-pouls", level * ramp(38, 58, far) * 1.25);
}

function paperSong({ live, tube, feast, audio }: Dream): void {
  const m = live.mode;
  const s = tube.state.front;
  const inside = m === "tube" || m === "field" ? 1 : 0;
  const bye = 1 - ramp(106, 122, live.s);
  const table = m === "feast" ? 1 - ramp(0.35, 1, feast.state.blank) : 0;
  audio.level("papier-fond", inside * ramp(3, 12, s) * bye * 1.15);
  audio.level("papier-piano", inside * ramp(7, 17, s) * bye * 1.6);
  audio.level("papier-chant", inside * ramp(30, 44, s) * bye * 1.25);
  audio.level("valse", inside * 0.35 * ramp(96, 122, live.s) ** 2 + table);
}

export function mixSound(d: Dream, dt: number): void {
  const { live, audio, feast } = d;
  const open = live.mode === "feast" ? 2600 - 1500 * feast.state.blank : live.deep ? 420 : 18000;
  audio.water.frequency.setTargetAtTime(open, audio.ac.currentTime, 0.35);
  nurserySong(d);
  poolSong(d);
  paperSong(d);
  audio.frame(dt);
}

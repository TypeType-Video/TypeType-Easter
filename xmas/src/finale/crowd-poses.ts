import type { Pose } from "../ending/staff";
import type { Place } from "./race-crowd";
import { HALF } from "./race-hall";

const WALK = 1.25;
const CROSS = 1.7;
const RUN = 3.4;
const walking: Pose = {};
const idling: Pose = {};

export function put(pose: Pose, bone: string, x: number, y: number, z: number): void {
  const known = pose[bone];
  if (!known) {
    pose[bone] = [x, y, z];
    return;
  }
  known[0] = x;
  known[1] = y;
  known[2] = z;
}

function walkPose(phase: number, stride: number, into: Pose): Pose {
  const s = Math.sin(phase) * stride;
  const c = Math.cos(phase);
  put(into, "spine01", 0, 1, 0.05);
  put(into, "head", 0, 1, 0.1);
  put(into, "upperleg01.L", 0.06, -1, 0.5 * s);
  put(into, "lowerleg01.L", 0.04, -1, 0.5 * s - 0.5 * Math.max(0, c) * stride);
  put(into, "upperleg01.R", -0.06, -1, -0.5 * s);
  put(into, "lowerleg01.R", -0.04, -1, -0.5 * s - 0.5 * Math.max(0, -c) * stride);
  put(into, "upperarm01.L", 0.18, -1, -0.35 * s);
  put(into, "lowerarm01.L", 0.12, -1, -0.35 * s + 0.3);
  put(into, "upperarm01.R", -0.18, -1, 0.35 * s);
  put(into, "lowerarm01.R", -0.12, -1, 0.35 * s + 0.3);
  return into;
}

function panicPose(phase: number): Pose {
  walkPose(phase, 1.3, walking);
  put(walking, "spine01", 0, 1, -0.2);
  put(walking, "head", 0, 1, -0.3);
  put(walking, "upperarm01.L", 0.6, 1, 0.25);
  put(walking, "lowerarm01.L", 0.35, 1, 0);
  put(walking, "upperarm01.R", -0.6, 1, 0.25);
  put(walking, "lowerarm01.R", -0.35, 1, 0);
  return walking;
}

function idlePose(time: number, talk: number): Pose {
  put(idling, "spine01", 0, 1, 0.02 * Math.sin(time * 0.7));
  put(idling, "head", 0.25 * Math.sin(time * 0.4 + talk), 1, 0.15);
  put(idling, "upperleg01.L", 0.07, -1, 0);
  put(idling, "lowerleg01.L", 0.05, -1, 0);
  put(idling, "upperleg01.R", -0.07, -1, 0);
  put(idling, "lowerleg01.R", -0.05, -1, 0);
  put(idling, "upperarm01.L", 0.16, -1, 0.05);
  put(idling, "lowerarm01.L", 0.1, -1, 0.15);
  put(idling, "upperarm01.R", -0.4, -0.6, 0.5);
  put(idling, "lowerarm01.R", -0.6 + 0.4 * Math.sin(time * 3 + talk), 0.3, 0.8);
  return idling;
}

export function advance(place: Place, dt: number, time: number, live: { yaw: number }): Pose {
  if (place.mode === "panic") {
    place.x += place.dir * RUN * dt;
    place.phase += dt * 11;
    live.yaw = (place.dir * Math.PI) / 2;
    if (Math.abs(place.x) > HALF - 0.32) {
      place.x = Math.sign(place.x) * (HALF - 0.32);
      place.mode = "idle";
    }
    return panicPose(place.phase);
  }
  if (place.mode === "cross") {
    place.x += place.dir * CROSS * dt;
    place.phase += dt * 7;
    live.yaw = (place.dir * Math.PI) / 2;
    if (Math.abs(place.x) > HALF - 0.35 && Math.sign(place.x) === place.dir) place.mode = "idle";
    return walkPose(place.phase, 1, walking);
  }
  if (place.mode === "walk") {
    place.at += WALK * dt;
    place.phase += dt * 6;
    live.yaw = 0;
    return walkPose(place.phase, 0.85, walking);
  }
  live.yaw = place.kind === "chat" ? (-place.side * Math.PI) / 2 : 0;
  return idlePose(time, place.z);
}

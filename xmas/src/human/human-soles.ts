import * as THREE from "three";
import type { FloorShape } from "./human-floor";
import type { JointAngles } from "./human-joints";
import { type Frame, type Frames, forward } from "./human-kinematics";
import type { HumanModel, Piece } from "./human-model";
import type { SegmentName } from "./human-segments";

const SOLES: readonly SegmentName[] = ["footL", "footR"];
const end = new THREE.Vector3();

function tipSink(
  tip: THREE.Vector3,
  piece: Piece,
  frame: Frame,
  ground: number,
  floor: FloorShape | undefined,
): number {
  end.copy(tip).sub(piece.centre).applyQuaternion(frame.q).add(frame.p);
  return (floor?.(end.x, end.z) ?? ground) - (end.y - piece.radius);
}

function soleSink(
  model: HumanModel,
  frames: Frames,
  ground: number,
  floor: FloorShape | undefined,
): number {
  const live = { most: 0 };
  for (const name of SOLES) {
    const frame = frames.get(name);
    const piece = model.pieces.get(name);
    if (!frame || !piece) continue;
    live.most = Math.max(
      live.most,
      tipSink(piece.a, piece, frame, ground, floor),
      tipSink(piece.b, piece, frame, ground, floor),
    );
  }
  return live.most;
}

export function standOn(
  model: HumanModel,
  goal: Frames,
  { pelvis, angles }: { readonly pelvis: Frame; readonly angles: JointAngles },
  ground: number,
  floor: FloorShape,
): void {
  const sunk = soleSink(model, goal, ground, floor);
  if (sunk <= 0) return;
  pelvis.p.y += sunk;
  forward(model, pelvis, angles, goal);
}

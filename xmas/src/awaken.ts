import type * as THREE from "three";
import { element } from "./page";
import type { Pause } from "./pause";
import { drawRoom } from "./wake/drawing";

const WHITE = 5800;

function leaveCanvas(renderer: THREE.WebGLRenderer): void {
  const old = element("scene", HTMLCanvasElement);
  const fresh = document.createElement("canvas");
  old.replaceWith(fresh);
  fresh.id = "scene";
  renderer.dispose();
  renderer.forceContextLoss();
}

export async function awaken(renderer: THREE.WebGLRenderer, pause: Pause): Promise<void> {
  const veil = drawRoom();
  const rest = new Promise((done) => setTimeout(done, WHITE));
  document.documentElement.classList.add("back");
  history.replaceState(null, "", `${location.pathname}?retour`);
  await new Promise((done) => requestAnimationFrame(done));
  leaveCanvas(renderer);
  const { openDream } = await import("./dream/start");
  await openDream({ veil, rest, pause });
}

export const HOSTED = window.parent !== window;

export function tellHost(type: "over"): void {
  if (HOSTED) window.parent.postMessage({ source: "noel", type }, "*");
}

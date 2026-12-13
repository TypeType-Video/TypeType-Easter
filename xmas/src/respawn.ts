export type Veil = { readonly node: HTMLElement; lift(seconds: number): void };

export function whiteVeil(): Veil {
  const veil = document.createElement("div");
  veil.style.cssText =
    "position:fixed;inset:0;background:#fff;z-index:100;pointer-events:none;opacity:1";
  document.body.append(veil);
  return {
    node: veil,
    lift(seconds) {
      veil.style.transition = `opacity ${seconds}s ease-in`;
      requestAnimationFrame(() => {
        veil.style.opacity = "0";
      });
      setTimeout(() => veil.remove(), seconds * 1000 + 200);
    },
  };
}

export function returning(): boolean {
  return new URLSearchParams(location.search).has("retour");
}

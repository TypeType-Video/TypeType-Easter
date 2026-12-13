export function paintOnce(root: HTMLElement): void {
  root.style.opacity = "0.01";
  root.style.display = "block";
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      root.style.display = "none";
      root.style.opacity = "";
    }),
  );
}

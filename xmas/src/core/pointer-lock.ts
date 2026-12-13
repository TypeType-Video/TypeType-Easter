export function lockPointer(): void {
  if (document.pointerLockElement !== null) return;
  Promise.resolve(document.documentElement.requestPointerLock()).catch((error: unknown) =>
    console.warn("The pointer stays free, the browser refused to lock it", error),
  );
}

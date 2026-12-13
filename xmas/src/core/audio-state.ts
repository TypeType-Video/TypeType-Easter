type Change = "resume" | "suspend";

export function setAudio(context: AudioContext, change: Change): void {
  if (context.state === "closed") return;
  context[change]().catch((error: unknown) => {
    if (context.state !== "closed") console.warn(`The sound could not ${change}`, error);
  });
}

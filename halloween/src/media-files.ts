declare const MEDIA_FILES: readonly string[] | undefined;

const present = new Set(typeof MEDIA_FILES === "undefined" ? [] : MEDIA_FILES);

export function hasMedia(url: string): boolean {
  return present.has(url.replace(/^\.\//, ""));
}

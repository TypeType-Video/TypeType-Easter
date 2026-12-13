export async function prefetchDream(): Promise<void> {
  const { pieces } = await import("./dream/pieces");
  await import("./dream/start");
  for (const url of await pieces())
    await fetch(url, { priority: "low" })
      .then((response) => response.arrayBuffer())
      .catch((error: unknown) => console.warn(`${url} will load later:`, error));
}

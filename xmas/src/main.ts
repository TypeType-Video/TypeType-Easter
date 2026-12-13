import { place } from "./place";

await (place?.at === "dream"
  ? import("./dream/start").then(({ reopenDream }) => reopenDream())
  : import("./game"));

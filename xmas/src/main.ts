import { returning } from "./respawn";

await (returning()
  ? import("./dream/start").then(({ reopenDream }) => reopenDream())
  : import("./game"));

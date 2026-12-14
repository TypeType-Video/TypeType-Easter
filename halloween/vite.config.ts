import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { Glob } from "bun";
import { defineConfig } from "vite";

const media = [...new Glob("{audio,video}/**/*.{m4a,wav,mp4,webm}").scanSync("public")];

export default defineConfig({
  base: "./",
  define: { MEDIA_FILES: JSON.stringify(media) },
  plugins: [react(), tailwindcss()],
});

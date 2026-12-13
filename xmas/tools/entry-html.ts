import type { Messages } from "../src/i18n/fr";
import { htmlLang } from "../src/i18n/locale";
import { TABLE } from "../src/i18n/table";

function plain(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function each(render: (locale: string, text: Messages) => string): string {
  return Object.entries(TABLE)
    .map(([locale, text]) => render(locale, text))
    .join("");
}

export async function bootScript(root: string): Promise<string> {
  const built = await Bun.build({
    entrypoints: [`${root}/src/i18n/boot.ts`],
    target: "browser",
    format: "iife",
    minify: true,
  });
  const [output] = built.outputs;
  if (!built.success || !output) throw new Error("the language script did not build");
  return output.text();
}

export function fillEntry(html: string, boot: string): string {
  const who = each(
    (locale, text) =>
      `<p class="warning-who said" lang="${htmlLang(locale)}">${plain(text.warnWho)}</p>`,
  );
  const title = each(
    (locale, text) =>
      `<p class="warning-title said" lang="${htmlLang(locale)}">${plain(text.warnTitle)}</p>`,
  );
  const go = each(
    (locale, text) => `<span class="said" lang="${htmlLang(locale)}">${plain(text.go)}</span>`,
  );
  const warning = each(
    (locale, text) =>
      `<div class="said" lang="${htmlLang(locale)}"><p>${plain(text.warnIntro)}</p><p>${plain(text.warnBody)}</p><p class="warning-health">${plain(text.warnHealth)}</p></div>`,
  );
  const leave = each(
    (locale, text) => `<span class="said" lang="${htmlLang(locale)}">${plain(text.leave)}</span>`,
  );
  return html
    .replace("/*boot*/", () => boot)
    .replace("<!--who-->", () => who)
    .replace("<!--title-->", () => title)
    .replace("<!--go-->", () => go)
    .replace("<!--warning-->", () => warning)
    .replace("<!--leave-->", () => leave);
}

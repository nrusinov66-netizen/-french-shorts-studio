#!/usr/bin/env node
// Контроль уникальности локаций. Для роликов с meta.uniqueLocations=true:
//  1) ни один фон не должен встречаться в других выпусках (story/archive/*.json и story/locations.json);
//  2) две сцены подряд не должны иметь одинаковую композицию (фон + набор флагов fx).
// Старые ролики (без флага) проверяются в режиме «только информация».
//   node scripts/verify-locations.mjs           — проверка story/story.json
//   node scripts/verify-locations.mjs --register — добавить текущий ролик в story/locations.json
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const story = JSON.parse(readFileSync(join(root, "story", "story.json"), "utf8"));
const title = story.meta.title;
const used = [...new Set(story.scenes.map((s) => s.background))];
const strict = story.meta.uniqueLocations === true;
const regPath = join(root, "story", "locations.json");
const reg = JSON.parse(readFileSync(regPath, "utf8"));

if (process.argv.includes("--register")) {
  const entry = { title, source: "story/story.json", backgrounds: used.map((name) => ({ name, look: "" })) };
  const i = reg.videos.findIndex((v) => v.title === title);
  if (i >= 0) { entry.backgrounds = reg.videos[i].backgrounds.length ? entry.backgrounds.map((b) => reg.videos[i].backgrounds.find((x) => x.name === b.name) ?? b) : entry.backgrounds; reg.videos[i] = entry; } else reg.videos.push(entry);
  writeFileSync(regPath, JSON.stringify(reg, null, 2) + "\n");
  console.log(`зарегистрировано: «${title}» — ${used.join(", ")}`);
  process.exit(0);
}

// фоны других выпусков: архив + реестр (по заголовку; копии того же ролика пропускаем)
const others = new Map(); // фон → название ролика
const note = (bg, t) => { if (t !== title && !others.has(bg)) others.set(bg, t); };
for (const f of readdirSync(join(root, "story", "archive")).filter((x) => x.endsWith(".json"))) {
  const d = JSON.parse(readFileSync(join(root, "story", "archive", f), "utf8"));
  for (const s of d.scenes) note(s.background, d.meta.title);
}
for (const v of reg.videos) for (const b of v.backgrounds) note(b.name, v.title);

let bad = 0;
const fail = (m) => { bad++; console.log(`${strict ? "FAIL" : "info"} ${m}`); };
console.log(`Ролик «${title}»: фонов ${used.length} (${used.join(", ")}); режим: ${strict ? "строгий (uniqueLocations)" : "старый ролик — только информация"}`);
for (const bg of used) if (others.has(bg)) fail(`фон «${bg}» уже использован в ролике «${others.get(bg)}»`);

story.scenes.forEach((s, i) => {
  if (i === 0) return;
  const p = story.scenes[i - 1];
  const key = (x) => `${x.background}|${[...(x.fx ?? [])].sort().join(",")}`;
  if (key(s) === key(p)) fail(`сцены «${p.id}» и «${s.id}» подряд имеют одинаковый фон и флаги — смените композицию`);
});
const uniq = used.length;
if (strict && uniq < 5) fail(`в ролике всего ${uniq} разных фонов — нужно не меньше 5`);
if (strict && bad === 0) console.log(`ok   все ${uniq} фонов новые, соседние сцены различаются`);
process.exit(strict && bad > 0 ? 1 : 0);

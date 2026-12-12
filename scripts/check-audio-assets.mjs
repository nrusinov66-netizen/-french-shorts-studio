// Проверка перед рендером: все звуковые файлы, на которые ссылается story/story.json, существуют и не пустые.
//   node scripts/check-audio-assets.mjs
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const story = JSON.parse(readFileSync(join(root, "story", "story.json"), "utf8"));
const need = new Map(); // файл → зачем нужен
const want = (rel, why) => need.set(rel, [...(need.get(rel) ?? []), why]);
const auto = story.meta.autoSfx !== false;
story.scenes.forEach((sc, si) => {
  for (const e of sc.sfx ?? []) want(`sfx/${e.name}.wav`, `${sc.id}.sfx`);
  if (sc.ambience) want(`sfx/${sc.ambience.name}.wav`, `${sc.id}.ambience`);
  for (const l of sc.lines) if (l.audio) want(l.audio, `${sc.id}: реплика «${l.text.slice(0, 25)}…»`);
  if (auto) {
    const t = sc.transition?.type;
    if (si > 0 && t && t !== "cut" && t !== "fade") want(t === "flash" ? "sfx/impact.wav" : "sfx/whoosh.wav", `${sc.id}: автозвук перехода`);
    for (const p of sc.popups ?? []) want(p.style === "slam" ? "sfx/impact.wav" : "sfx/pop.wav", `${sc.id}: автозвук титра`);
  }
});
if (story.music) want(story.music.file, "фоновая музыка (npm run music)");
let bad = 0;
for (const [rel, why] of need) {
  const f = join(root, "public", rel);
  if (!existsSync(f) || statSync(f).size < 1000) { bad++; console.error(`НЕТ ФАЙЛА public/${rel}  ← ${why.slice(0, 3).join("; ")}`); }
}
if (bad) { console.error(`\nОтсутствует файлов: ${bad}. Запустите: npm run sfx && npm run music`); process.exit(1); }
console.log(`Звуковые файлы на месте: ${need.size}`);

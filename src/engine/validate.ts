import type { StoryData } from "../types";

export const BACKGROUNDS = ["bedroom_night", "hallway", "street_night", "bakery_outside", "bakery_inside", "building_night", "stairwell", "door_close", "phone_screen", "bedroom_wide", "elevator_cab", "elevator_panel", "plaque", "phone_msg", "living_room", "drawing", "calendar", "gamer_room", "salon_odette", "palier_deco", "hall_boites", "boulangerie_jour", "ecg_hook", "funchal_ocean", "quai_nuit", "dortoir_vide", "hopital_abstrait", "vestiaire_vide", "terrain_aube", "tunnel_stade", "stade_euro", "tableau_900", "entrainement_nuit", "boucle_coeur"];
export const POSES = [
  "idle", "scared", "surprised", "point", "shrug", "think", "hold", "cheer", "crouch", "sneak",
  "knead", "hips", "run", "freeze", "phone", "wave", "sad", "reach", "sit_up",
  "sit", "stand", "arch", "pounce",
];
export const FACES = [
  "neutral", "happy", "scared", "surprised", "shocked", "angry", "sad", "worried", "sly",
  "sleep", "determined", "laugh", "tired", "grin",
];
export const HELD = ["baguette", "note", "key", "phone", "flashlight", "rolling_pin", "handcuffs", "hammer"];
export const LOOPS = ["none", "bounce", "tremble", "sway", "wave", "knead", "gesture", "pace"];
export const FX = [
  "vignette", "rain", "flour", "fog", "sirens", "flicker", "fireflies", "speedlines", "dust", "glow_warm", "peephole", "slats", "lights_off", "cracked", "handle_off", "call_ended", "handle_turn", "floor_13", "doors_open", "passenger", "rule1", "rule2", "rule3", "msg_thanks", "day", "dinner", "tv", "gifts", "castle", "star", "cross", "hours", "screens", "viewB", "viewC", "viewD", "evening", "night",
];
export const ACCESSORIES = [
  "glasses", "mustache", "beard", "scarf", "freckles", "earrings", "kepi", "beanie", "chef_hat", "hood",
];
export const HAIR_STYLES = ["short", "long", "curly", "bun", "bald", "spiky"];
export const TOP_STYLES = ["plain", "stripes", "apron", "coat", "robe", "uniform"];
export const SFX = ["whoosh", "impact", "riser", "pop", "sting", "heartbeat", "creak", "ding", "steps", "siren", "door_open", "door_close", "thud", "paper", "tick", "lowhit", "boom", "glitch", "buzz", "notify", "breath", "metal", "stab"];
export const AMB = ["amb_room", "amb_street", "amb_night", "amb_bakery", "amb_lift"];
export const TRANSITIONS = ["cut", "fade", "wipe", "iris", "zoom", "flash", "slide"];

type Obj = Record<string, unknown>;

const fail = (path: string, msg: string): never => {
  throw new Error(`story.json → ${path}: ${msg}`);
};

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

const oneOf = (path: string, v: unknown, allowed: string[]): void => {
  if (typeof v !== "string" || !allowed.includes(v)) {
    fail(path, `значение «${String(v)}» недопустимо. Допустимо: ${allowed.join(", ")}`);
  }
};

const num = (path: string, v: unknown, lo = -Infinity, hi = Infinity): void => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < lo || v > hi) {
    fail(path, `ожидалось число в диапазоне ${lo}..${hi}, получено ${JSON.stringify(v)}`);
  }
};

const str = (path: string, v: unknown): void => {
  if (typeof v !== "string" || v.trim() === "") fail(path, "ожидалась непустая строка");
};

/** Проверяет JSON истории и возвращает его с типом StoryData. Ошибки содержат путь к полю. */
export function parseStory(raw: unknown): StoryData {
  if (!isObj(raw)) return fail("(корень)", "ожидался объект");
  const meta = raw.meta;
  if (!isObj(meta)) return fail("meta", "ожидался объект");
  str("meta.title", meta.title);

  const chars = raw.characters;
  if (!isObj(chars) || Object.keys(chars).length === 0) return fail("characters", "нужен хотя бы один персонаж");
  for (const [key, def] of Object.entries(chars)) {
    const p = `characters.${key}`;
    if (key === "narrator") fail(p, "имя «narrator» зарезервировано для закадрового голоса");
    if (!isObj(def)) return fail(p, "ожидался объект");
    str(`${p}.name`, def.name);
    str(`${p}.color`, def.color);
    if (def.kind !== undefined) oneOf(`${p}.kind`, def.kind, ["human", "cat"]);
    if (def.hairStyle !== undefined) oneOf(`${p}.hairStyle`, def.hairStyle, HAIR_STYLES);
    if (def.topStyle !== undefined) oneOf(`${p}.topStyle`, def.topStyle, TOP_STYLES);
    if (def.build !== undefined) oneOf(`${p}.build`, def.build, ["slim", "normal", "round"]);
    if (def.height !== undefined) num(`${p}.height`, def.height, 0.3, 2.5);
    if (def.accessories !== undefined) {
      if (!Array.isArray(def.accessories)) fail(`${p}.accessories`, "ожидался массив");
      (def.accessories as unknown[]).forEach((a, i) => oneOf(`${p}.accessories[${i}]`, a, ACCESSORIES));
    }
  }

  const scenes = raw.scenes;
  if (!Array.isArray(scenes) || scenes.length === 0) return fail("scenes", "нужна хотя бы одна сцена");
  const ids = new Set<string>();
  scenes.forEach((scene: unknown, si: number) => {
    const p = `scenes[${si}]`;
    if (!isObj(scene)) return fail(p, "ожидался объект");
    str(`${p}.id`, scene.id);
    if (ids.has(scene.id as string)) fail(`${p}.id`, `id «${scene.id}» повторяется`);
    ids.add(scene.id as string);
    oneOf(`${p}.background`, scene.background, BACKGROUNDS);
    if (scene.duration !== undefined) num(`${p}.duration`, scene.duration, 1, 60);
    if (scene.transition !== undefined) {
      if (!isObj(scene.transition)) fail(`${p}.transition`, "ожидался объект");
      oneOf(`${p}.transition.type`, (scene.transition as Obj).type, TRANSITIONS);
    }
    if (!Array.isArray(scene.characters)) return fail(`${p}.characters`, "ожидался массив");
    (scene.characters as unknown[]).forEach((sc, ci) => {
      const cp = `${p}.characters[${ci}]`;
      if (!isObj(sc)) return fail(cp, "ожидался объект");
      if (typeof sc.character !== "string" || !(sc.character in chars)) {
        fail(`${cp}.character`, `персонаж «${String(sc.character)}» не описан в characters`);
      }
      if (!Array.isArray(sc.timeline) || sc.timeline.length === 0) return fail(`${cp}.timeline`, "нужен хотя бы один ключевой кадр");
      (sc.timeline as unknown[]).forEach((k, ki) => {
        const kp = `${cp}.timeline[${ki}]`;
        if (!isObj(k)) return fail(kp, "ожидался объект");
        num(`${kp}.t`, k.t, 0, 600);
        if (k.x !== undefined) num(`${kp}.x`, k.x, -1, 2);
        if (k.y !== undefined) num(`${kp}.y`, k.y, 0, 1.5);
        if (k.scale !== undefined) num(`${kp}.scale`, k.scale, 0.1, 5);
        if (k.facing !== undefined) num(`${kp}.facing`, k.facing, -1, 1);
        if (k.pose !== undefined) oneOf(`${kp}.pose`, k.pose, POSES);
        if (k.face !== undefined) oneOf(`${kp}.face`, k.face, FACES);
        if (k.hold !== undefined && k.hold !== null) oneOf(`${kp}.hold`, k.hold, HELD);
        if (k.loop !== undefined) oneOf(`${kp}.loop`, k.loop, LOOPS);
        if (k.dur !== undefined) num(`${kp}.dur`, k.dur, 0, 30);
      });
    });
    if (!Array.isArray(scene.lines)) return fail(`${p}.lines`, "ожидался массив");
    (scene.lines as unknown[]).forEach((l, li) => {
      const lp = `${p}.lines[${li}]`;
      if (!isObj(l)) return fail(lp, "ожидался объект");
      if (l.speaker !== "narrator" && (typeof l.speaker !== "string" || !(l.speaker in chars))) {
        fail(`${lp}.speaker`, `«${String(l.speaker)}» — нужен ключ из characters или "narrator"`);
      }
      str(`${lp}.text`, l.text);
      if (l.at !== undefined) num(`${lp}.at`, l.at, 0, 600);
      if (l.dur !== undefined) num(`${lp}.dur`, l.dur, 0.3, 30);
      if (l.tone !== undefined) oneOf(`${lp}.tone`, l.tone, ["calm", "tense", "whisper", "punch", "climax"]);
      if (l.speed !== undefined) num(`${lp}.speed`, l.speed, 0.7, 1.2);
      if (l.mouth !== undefined && (typeof l.mouth !== "string" || !(l.mouth in chars))) fail(`${lp}.mouth`, `«${String(l.mouth)}» — нужен ключ из characters`);
      if (l.accent !== undefined && (!Array.isArray(l.accent) || l.accent.some((a) => typeof a !== "string"))) fail(`${lp}.accent`, "ожидался массив строк");
    });
    if (scene.camera !== undefined) {
      if (!Array.isArray(scene.camera)) fail(`${p}.camera`, "ожидался массив");
      (scene.camera as unknown[]).forEach((k, ki) => {
        if (!isObj(k)) return fail(`${p}.camera[${ki}]`, "ожидался объект");
        num(`${p}.camera[${ki}].t`, k.t, 0, 600);
        if (k.zoom !== undefined) num(`${p}.camera[${ki}].zoom`, k.zoom, 0.8, 4);
      });
    }
    if (scene.sfx !== undefined) {
      if (!Array.isArray(scene.sfx)) fail(`${p}.sfx`, "ожидался массив");
      (scene.sfx as unknown[]).forEach((e, ei) => {
        if (!isObj(e)) return fail(`${p}.sfx[${ei}]`, "ожидался объект");
        oneOf(`${p}.sfx[${ei}].name`, e.name, SFX);
        num(`${p}.sfx[${ei}].at`, e.at, 0, 600);
        if (e.volume !== undefined) num(`${p}.sfx[${ei}].volume`, e.volume, 0, 1);
      });
    }
    if (scene.ambience !== undefined) {
      if (!isObj(scene.ambience)) fail(`${p}.ambience`, "ожидался объект");
      else {
        oneOf(`${p}.ambience.name`, scene.ambience.name, AMB);
        if (scene.ambience.volume !== undefined) num(`${p}.ambience.volume`, scene.ambience.volume, 0, 1);
      }
    }
    if (scene.tension !== undefined) num(`${p}.tension`, scene.tension, 0, 1);
    if (scene.musicCut !== undefined) num(`${p}.musicCut`, scene.musicCut, 0, 600);
    if (scene.musicCutAfter !== undefined) {
      if (!isObj(scene.musicCutAfter)) fail(`${p}.musicCutAfter`, "ожидался объект");
      else {
        num(`${p}.musicCutAfter.line`, scene.musicCutAfter.line, 0, 99);
        num(`${p}.musicCutAfter.offset`, scene.musicCutAfter.offset, -5, 5);
      }
    }
    if (scene.musicHits !== undefined) {
      if (!Array.isArray(scene.musicHits)) fail(`${p}.musicHits`, "ожидался массив");
      else scene.musicHits.forEach((h: unknown, hi: number) => {
        if (!isObj(h)) return fail(`${p}.musicHits[${hi}]`, "ожидался объект");
        num(`${p}.musicHits[${hi}].at`, h.at, 0, 600);
        if (h.gain !== undefined) num(`${p}.musicHits[${hi}].gain`, h.gain, 0, 4);
      });
    }
    if (scene.musicRiser !== undefined) {
      if (!isObj(scene.musicRiser)) fail(`${p}.musicRiser`, "ожидался объект");
      else {
        num(`${p}.musicRiser.from`, scene.musicRiser.from, 0, 600);
        num(`${p}.musicRiser.to`, scene.musicRiser.to, 0, 600);
      }
    }
    if (scene.fx !== undefined) {
      if (!Array.isArray(scene.fx)) fail(`${p}.fx`, "ожидался массив");
      (scene.fx as unknown[]).forEach((f, fi) => oneOf(`${p}.fx[${fi}]`, f, FX));
    }
  });
  return raw as unknown as StoryData;
}

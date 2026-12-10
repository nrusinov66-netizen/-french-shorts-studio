import raw from "../story/story.json";
import { parseStory } from "./engine/validate";

/** История берётся из story/story.json. Файл проверяется при загрузке — ошибки покажут путь к полю. */
export const story = parseStory(raw);

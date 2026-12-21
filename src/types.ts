// Типы формата истории (story/story.json). Все поля, кроме обязательных, имеют значения по умолчанию.

export type HairStyle = "short" | "long" | "curly" | "bun" | "bald" | "spiky";
export type TopStyle = "plain" | "stripes" | "apron" | "coat" | "robe" | "uniform";
export type Accessory =
  | "glasses"
  | "mustache"
  | "beard"
  | "scarf"
  | "freckles"
  | "earrings"
  | "kepi"
  | "beanie"
  | "chef_hat"
  | "hood";

export type CharacterDef = {
  /** Имя, которое показывается рядом с репликой. */
  name: string;
  /** Тип персонажа: человек или кот. */
  kind?: "human" | "cat";
  /** ID голоса ElevenLabs для автоозвучки (npm run voice:generate). */
  voiceId?: string;
  /** Цвет подписи говорящего в субтитрах. */
  color: string;
  /** Подсказка для будущей AI-озвучки (используется скриптом scripts/export-script.mjs). */
  voice?: string;
  skin?: string;
  hair?: string;
  hairStyle?: HairStyle;
  eyeColor?: string;
  top?: string;
  topStyle?: TopStyle;
  /** Цвет рисунка на одежде (полосы, фартук, пуговицы). */
  topAccent?: string;
  longSleeves?: boolean;
  bottom?: string;
  shoes?: string;
  /** Прямые ноги: колени не сгибаются в покое и при ходьбе (позы crouch сохраняют сгиб). */
  straightLegs?: boolean;
  /** Масштаб роста персонажа, 1 = обычный. */
  height?: number;
  build?: "slim" | "normal" | "round";
  accessories?: Accessory[];
  /** Цвет шерсти (для кота). */
  fur?: string;
  furAccent?: string;
};

export type FaceName =
  | "neutral" | "happy" | "scared" | "surprised" | "shocked" | "angry"
  | "sad" | "worried" | "sly" | "sleep" | "determined" | "laugh" | "tired" | "grin";

export type PoseName =
  | "idle" | "scared" | "surprised" | "point" | "shrug" | "think" | "hold"
  | "cheer" | "crouch" | "sneak" | "knead" | "hips" | "run" | "freeze"
  | "phone" | "wave" | "sad" | "reach" | "sit_up"
  // позы кота
  | "sit" | "stand" | "arch" | "pounce";

export type HeldItem = "baguette" | "note" | "key" | "phone" | "flashlight" | "rolling_pin" | "handcuffs" | "hammer";

export type LoopName = "none" | "bounce" | "tremble" | "sway" | "wave" | "knead" | "gesture" | "pace";

export type Keyframe = {
  /** Время в секундах от начала сцены. */
  t: number;
  /** Положение по горизонтали (0..1 ширины кадра). */
  x?: number;
  /** Положение ног по вертикали (0..1 высоты кадра). */
  y?: number;
  scale?: number;
  /** -1 = смотрит влево, 0 = анфас, 1 = вправо (дробные = ракурс 3/4). */
  facing?: number;
  pose?: PoseName;
  face?: FaceName;
  /** Предмет в правой руке или null, чтобы убрать. */
  hold?: HeldItem | null;
  hood?: boolean;
  /** Видимость персонажа. */
  visible?: boolean;
  /** Длительность перехода к этому ключу, сек. */
  dur?: number;
  loop?: LoopName;
  /** Наклон всего персонажа в градусах. */
  rot?: number;
  /** Добавляет «прыжок» (px) в середине перехода. */
  hop?: number;
};

export type SceneCharacter = {
  /** Ключ из словаря characters. */
  character: string;
  /** Уникальное имя на сцене (по умолчанию = character). */
  id?: string;
  timeline: Keyframe[];
};

export type LineDef = {
  /** Точная пауза (сек.) после конца речи предыдущей реплики; при подстановке озвучки сохраняется. */
  gap?: number;
  /** Ключ персонажа или "narrator". */
  speaker: string;
  text: string;
  /** Начало внутри сцены, сек. Если не указано — сразу после предыдущей реплики. */
  at?: number;
  /** Длительность, сек. Если не указано — оценивается по числу слов. */
  dur?: number;
  /** Подпись говорящего вместо имени персонажа (например «???» до раскрытия). */
  label?: string;
  /** false — не озвучивать через TTS (например, «Miaou !»). */
  tts?: boolean;
  /** Слова (без учёта регистра), которые в субтитрах выделяются цветом-акцентом. */
  accent?: string[];
  /** Какой персонаж «говорит» ртом, пока диктор читает реплику (один голос на всё видео). */
  mouth?: string;
  /** Подача диктора: меняет настройки голоса ElevenLabs. */
  tone?: "calm" | "tense" | "whisper" | "punch" | "climax";
  /** Скорость речи (множитель, 0.7–1.2). Если не задана — берётся из подачи (tone). */
  speed?: number;
  /** Файл озвучки в public/ (например "audio/s1_l1.mp3"). Необязательно. */
  audio?: string;
};

export type CameraKey = {
  t: number;
  /** 1 = весь кадр, 2 = крупный план. */
  zoom?: number;
  /** Точка, на которую смотрит камера (0..1). */
  x?: number;
  y?: number;
  /** Поворот камеры в градусах («голландский угол»). */
  rot?: number;
  dur?: number;
  shake?: number;
};

export type FxName =
  | "vignette" | "rain" | "flour" | "fog" | "sirens" | "flicker" | "fireflies"
  | "viewB" | "viewC" | "viewD" | "evening" | "night" | "screens" | "speedlines" | "dust" | "glow_warm" | "peephole" | "slats"
  // флаги фонов (сами ничего не рисуют): building_night — lights_off; door_close — cracked, handle_off, handle_turn (ручка дважды нажимается на 1,3 с и 2,3 с сцены); phone_screen — call_ended
  | "lights_off" | "cracked" | "handle_off" | "call_ended" | "handle_turn"
  // лифт: floor_13, doors_open (elevator_cab); floor_13, passenger (elevator_panel); rule1, rule2, rule3 (plaque); msg_thanks (phone_msg)
  | "floor_13" | "doors_open" | "passenger" | "rule1" | "rule2" | "rule3" | "msg_thanks"
  // семья: living_room — day, dinner, tv, gifts, castle; drawing — star, cross; calendar — hours
  | "day" | "dinner" | "tv" | "gifts" | "castle" | "star" | "cross" | "hours";

export type PopupDef = {
  text: string;
  at: number;
  dur: number;
  /** Позиция по вертикали 0..1. */
  y?: number;
  color?: string;
  size?: number;
  rot?: number;
  style?: "pop" | "slam" | "shake";
};

export type TransitionDef = {
  type: "cut" | "fade" | "wipe" | "iris" | "zoom" | "flash" | "slide";
  dur?: number;
};

export type BackgroundName =
  | "bedroom_night" | "hallway" | "street_night" | "bakery_outside" | "bakery_inside"
  | "building_night" | "stairwell" | "door_close" | "phone_screen" | "bedroom_wide"
  | "elevator_cab" | "elevator_panel" | "plaque" | "phone_msg"
  | "living_room" | "drawing" | "calendar" | "gamer_room" | "salon_odette" | "palier_deco" | "hall_boites" | "boulangerie_jour"
  | "ecg_hook" | "funchal_ocean" | "quai_nuit" | "dortoir_vide" | "hopital_abstrait" | "vestiaire_vide" | "terrain_aube" | "tunnel_stade" | "stade_euro" | "tableau_900" | "entrainement_nuit" | "boucle_coeur";

export type SfxName =
  | "whoosh" | "impact" | "riser" | "pop" | "sting" | "heartbeat" | "creak" | "ding" | "steps" | "siren"
  | "door_open" | "door_close" | "thud" | "paper" | "tick" | "lowhit"
  | "boom" | "glitch" | "buzz" | "notify" | "breath" | "metal" | "stab";

/** Фоновые «атмосферы» (public/sfx/amb_*.wav): звучат всю сцену тихим слоем. */
export type AmbienceName = "amb_room" | "amb_street" | "amb_night" | "amb_bakery" | "amb_lift";

export type SfxEvent = {
  name: SfxName;
  /** Время внутри сцены, сек. */
  at: number;
  volume?: number;
  /** Привязка к паузе после реплики №N: при подстановке озвучки `at` = конец речи + offset. */
  afterLine?: number;
  offset?: number;
};

export type SceneDef = {
  id: string;
  background: BackgroundName;
  /** Цветовой фильтр поверх сцены. */
  tint?: { color: string; opacity: number };
  duration?: number;
  transition?: TransitionDef;
  camera?: CameraKey[];
  characters: SceneCharacter[];
  lines: LineDef[];
  fx?: FxName[];
  popups?: PopupDef[];
  /** Звуковые эффекты сцены (файлы public/sfx, создаются npm run sfx). */
  sfx?: SfxEvent[];
  /** Атмосфера сцены (комната, улица, ночь, пекарня). */
  ambience?: { name: AmbienceName; volume?: number };
  /** Подпись главы в углу экрана (HUD), например «ACTE 1 · TA CHAMBRE». */
  chapter?: string;
  /** Напряжение музыки 0..1 в конце сцены (между сценами плавно меняется). */
  tension?: number;
  /** Музыкальный нарастающий «подъём» (сек. внутри сцены): с `from` до `to`, на `to` — удар. */
  musicRiser?: { from: number; to: number };
  /** Музыкальные удары (аккорд + бас) в моменты сцены: at — сек. от начала сцены, gain — сила (по умолчанию 1). */
  musicHits?: Array<{ at: number; gain?: number }>;
  /** Время (сек. внутри сцены), когда музыка резко обрывается мощным аккордом. Только для финала. */
  musicCut?: number;
  /** Привязка обрыва к концу реплики: musicCut = конец речи + offset (пересчитывается при подстановке озвучки). */
  musicCutAfter?: { line: number; offset: number };
};

export type StoryMeta = {
  title: string;
  series?: string;
  /** Текст финальной плашки, например «À suivre… Partie 2». */
  endCard?: string;
  endCardDuration?: number;
  fps?: number;
  /** ID голоса рассказчика ElevenLabs. */
  narratorVoiceId?: string;
  /** false — отключить автоматические звуки переходов и титров. */
  autoSfx?: boolean;
  /** true — ВСЕ реплики читает один голос meta.narratorVoiceId (постоянный рассказчик). */
  singleVoice?: boolean;
  /** "punch" — субтитры по 1–3 слова с цветным акцентом; "classic" — прежний вид. */
  subtitleStyle?: "classic" | "punch";
  /** Визуальный стиль: classic (по умолчанию) или premium (свет, объём, параллакс, зерно, цветокоррекция). */
  style?: "classic" | "premium";
  /** "comedy-suspense" — игривая музыка, переходящая в триллер по мере роста напряжения. */
  musicStyle?: "thriller" | "comedy-suspense";
  /** true — ролик обязан использовать только новые фоны (scripts/verify-locations.mjs). */
  uniqueLocations?: boolean;
  /** Красные цифровые часы в углу, идущие вместе с видео («02:14:00» → …). */
  hud?: {
    clock: string;
    /** Обратный отсчёт (ускоренный): запускается с начала сцены startScene, обрывается на начале сцены stopScene. */
    countdown?: { from: number; startScene: string; stopScene?: string; rate?: number; label?: string; stopLabel?: string };
  };
};

export type StoryData = {
  meta: StoryMeta;
  characters: Record<string, CharacterDef>;
  scenes: SceneDef[];
  /** Фоновая музыка из public/ (необязательно) и громкость 0..1. */
  music?: { file: string; volume?: number };
};

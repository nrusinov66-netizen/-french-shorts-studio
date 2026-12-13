# French Shorts Studio

Студия 2D-мультфильмов для французского TikTok на [Remotion](https://www.remotion.dev/).
Вертикальное видео **1080×1920**, **60 FPS**, французские субтитры, персонажи рисуются кодом (SVG) — никаких платных API.

История целиком описана в одном файле: **`story/story.json`**. Код менять не нужно.

## Быстрый старт

```bash
npm install
npm run studio       # предпросмотр в браузере
npm run render       # → out/video.mp4
npm run typecheck    # проверка TypeScript
npm run voiceover    # → out/voiceover/ (script.txt, voiceover.json, subtitles.srt)
```

В GitHub: **Actions → Render French Short → Run workflow**. Готовый MP4 лежит в артефакте `french-short-video`,
текст для озвучки и SRT — в артефакте `french-short-script`.

## Структура story.json

```jsonc
{
  "meta": { "title": "...", "series": "PARTIE 1", "endCard": "À SUIVRE…", "fps": 60 },   // fps: 50 или 60
  "characters": { "camille": { "name": "Camille", "color": "#ff9ec0", "hairStyle": "curly", ... } },
  "scenes": [{
    "id": "reveil",
    "background": "bedroom_night",
    "transition": { "type": "wipe", "dur": 0.35 },
    "camera":   [{ "t": 0, "zoom": 2.7, "x": 0.13, "y": 0.45 }, { "t": 1.6, "zoom": 1.1, "x": 0.5, "y": 0.5, "dur": 1.4 }],
    "characters": [{ "character": "camille", "timeline": [
       { "t": 0,   "x": 0.5, "y": 0.71, "pose": "sit_up", "face": "sleep" },
       { "t": 1.5, "pose": "surprised", "face": "surprised", "hop": 30 } ] }],
    "lines":  [{ "speaker": "narrator", "text": "…", "at": 0.6 }, { "speaker": "camille", "text": "…" }],
    "popups": [{ "text": "3:07", "at": 0.3, "dur": 1.5, "style": "slam" }],
    "fx": ["vignette", "dust"]
  }]
}
```

* Время `t`, `at`, `dur` — в секундах от начала сцены. Пропущенные поля ключевого кадра наследуются от предыдущего.
* Если у реплики нет `at`, она идёт сразу после предыдущей; если нет `dur` — длительность оценивается по числу слов.
  Длина сцены = конец последней реплики + 0,55 с (или `duration`). Реплики не должны перекрываться.
* При ошибке в JSON сборка остановится с понятным сообщением вида `story.json → scenes[2].characters[0].timeline[1].pose: …`.

Допустимые значения:

| Поле | Значения |
|---|---|
| `background` | `bedroom_night`, `hallway`, `street_night`, `bakery_outside`, `bakery_inside` |
| `pose` (люди) | `idle scared surprised point shrug think hold cheer crouch sneak knead hips run freeze phone wave sad reach sit_up` |
| `pose` (кот) | `sit stand arch pounce` |
| `face` | `neutral happy scared surprised shocked angry sad worried sly sleep determined laugh tired` |
| `hold` | `baguette note key phone flashlight rolling_pin handcuffs` (или `null`) |
| `loop` | `bounce tremble sway wave knead gesture pace` |
| `fx` | `vignette rain flour fog sirens flicker fireflies speedlines dust glow_warm` |
| `transition.type` | `cut fade wipe iris zoom flash slide` |
| `hairStyle` | `short long curly bun bald spiky` |
| `topStyle` | `plain stripes apron coat robe uniform` |
| `accessories` | `glasses mustache beard scarf freckles earrings kepi beanie chef_hat hood` |

`facing`: −1 влево, 0 анфас, 1 вправо (дробные значения — ракурс 3/4). Если персонаж идёт, а `facing` не задан,
он поворачивается по направлению движения; ходьба/бег анимируются автоматически. Камера: `zoom`, `x`, `y`, `rot` (наклон), `shake`.

## Озвучка (AI или живая)

Движок уже готов к озвучке, но сам голос не синтезирует.

1. `npm run voiceover` — создаёт `out/voiceover/script.txt` (реплики с подсказкой голоса из поля `voice`), `voiceover.json` и `subtitles.srt`.
2. Озвучьте реплики любым TTS (бесплатные варианты: Piper, edge-tts, Coqui) и положите файлы в `public/audio/` под именами
   `<id-сцены>_<номер-реплики>.mp3`, например `reveil_0.mp3`.
3. `npm run voiceover:link` — впишет файлы в `story.json` (`audio`) и подгонит длительность реплик (нужен `ffprobe`).
4. Запустите рендер — звук воспроизводится в нужный момент, рот персонажа двигается во время реплики.

### Автоозвучка через ElevenLabs

В `story.json` прописаны голоса категории **premade** (Default voices) — только они доступны через API на бесплатном тарифе:
рассказчик — Brian (`meta.narratorVoiceId`), Camille — Jessica, Gaston — Charlie, Odette — Lily, Marchand — Eric.
Французский текст читает `eleven_multilingual_v2`. Голоса из Voice Library на free-плане дают ошибку 402.
Реплика с `"tts": false` не озвучивается.

1. GitHub → Settings → Secrets and variables → Actions → **New repository secret**: `ELEVENLABS_API_KEY` (ключ из ElevenLabs → Developers → API keys).
2. Actions → Render French Short → Run workflow → включите галочку **voice**.
3. Раннер сам сгенерирует mp3, подгонит тайминги реплик под длину аудио и запишет голос в видео.
   Уже существующие файлы в `public/audio/` повторно не генерируются (кредиты не тратятся).

Локально: `ELEVENLABS_API_KEY=... npm run voice:generate`. Модель по умолчанию `eleven_multilingual_v2` (меняется переменной `ELEVEN_MODEL`).

### Звуковые эффекты

`npm run sfx` создаёт WAV-файлы в `public/sfx` (whoosh, impact, riser, pop, sting, heartbeat, creak, ding, steps, siren) без внешних сервисов.
Автоматически звучат: переходы (`whoosh`, для `flash` — `impact`) и титры (`slam` → `impact`, остальные → `pop`); отключить: `meta.autoSfx: false`.
Свои звуки — массив `sfx` в сцене: `{ "name": "creak", "at": 7.7, "volume": 0.6 }`.

Фоновая музыка: `"music": { "file": "audio/music.mp3", "volume": 0.2 }` в корне `story.json`.

## Как устроен код

* `src/engine/` — тайминги, камера, субтитры, эффекты, проверка JSON.
* `src/characters/` — «риг» человека и кота (IK-ноги, автоматическая ходьба, мимика, моргание).
* `src/backgrounds/` — анимированные фоны (мерцание, огонь печи, звёзды).

## Саунд-дизайн (музыка, эффекты, атмосфера, микс)

Всё генерируется кодом — внешних файлов, API и сторонних лицензий нет.

| Что | Команда | Результат |
|---|---|---|
| Эффекты и атмосферы | `npm run sfx` | `public/sfx/*.wav` |
| Оригинальная музыка | `npm run music` | `public/music/detective.wav` (не в git, строится по `story.json`) |
| Проверка файлов | `npm run check:audio` | все ссылки из `story.json` указывают на существующие файлы |
| Проверка звука в готовом MP4 | `npm run voiceover && npm run verify:audio` | дорожка, голос, эффекты, музыка, обрыв, клиппинг, скачки |

`npm run render` сам запускает `sfx`, `music` и `check:audio` (скрипт `prerender`).

**Музыка.** Оригинальный синтез (D-минор, 92 BPM: дрон, бас-остинато, пиццикато-мотив, ритм). Лицензия: CC0 — автор проекта, свободное
коммерческое использование. Форма следует сюжету: в каждой сцене поле `tension` (0..1), `musicRiser` — подъём перед раскрытием, `musicCut` —
мощный аккорд и резкий обрыв в финале. Музыка строится *после* озвучки, когда тайминги реплик уже финальные.

**Эффекты** (поле `sfx` в сцене, время от начала сцены): `steps`, `creak`, `door_open`, `door_close`, `thud`, `paper`, `tick`,
`heartbeat`, `lowhit`, `riser`, `impact`, `sting`, `whoosh`, `pop`, `ding`, `siren`. Автоматически добавляются whoosh/impact на переходах
и pop/impact на титрах. **Атмосфера** (`ambience`): `amb_room`, `amb_street`, `amb_night`, `amb_bakery` — тихий слой на сцену с плавным входом/выходом.

**Микс.** Голос — главный (громкость 1). Под голосом эффекты и атмосфера тише вдвое, музыка почти втрое (плавный спад ~0,12 с).
В CI после рендера лимитер `alimiter` (−1 дБ) гарантирует отсутствие клиппинга, затем `verify-audio.mjs` проверяет итоговый MP4.

## Динамика кадра и проверка движения

- `Actor.tsx`: «живая» анимация поверх поз — микро-покачивания головы/плеч/корпуса, переносы веса, саккады глаз (взгляд сам скользит и реже при речи), кивки слушающего партнёра по сцене.
- `SceneView.tsx`: непрерывный медленный наезд на сцену, лёгкая «ручная» камера, крен, растущий с напряжением (`tension`).
- `story.json`: план камеры каждой сцены — резкие смены общий/средний/крупный план, вставки на предметы (ключ, записка, телефон, наручники), хук в первые 3 с (крупный план лица + «ÇA RECOMMENCE…»).
- `npm run verify:motion` (шаг CI после `verify:audio`) считает по готовому MP4 смены планов, статичные паузы и динамику начала; падает, если видео снова похоже на слайд-шоу.

## Анализ готового MP4 (отчёт + Earshot)

После рендера workflow `Render French Short` делает отчёт по звуку и картинке с таймкодами и кладёт его в артефакт **`av-analysis-report`**
(`report.md`, `report.json`, папка `earshot/`). Краткая версия также видна на странице запуска (Summary). Эти шаги не меняют видео
и не заменяют `verify-audio` / `verify-motion` — те проверки остались прежними и по-прежнему могут «уронить» сборку.

Что в отчёте: громкость (LUFS, LRA, true peak, участки громче/тише среднего), **оценка разборчивости речи** (запас голоса над фоном для
каждой реплики), уровень музыки и заметность эффектов, «мёртвый воздух» и длинные паузы, задержка первой реплики, темп речи,
сдвиг голоса относительно плана, расхождение длин дорожек, статичные кадры и смены плана без звукового акцента.

Earshot ([Leonxlnx/earshot](https://github.com/Leonxlnx/earshot), MIT) ставится на раннере GitHub Actions — ничего устанавливать на телефон не нужно.
Режимы поля **earshot** при запуске (Actions → Render French Short → Run workflow):

| Режим | Что ставится | Что делает | Примерно |
|---|---|---|---|
| `full` (по умолчанию) | torch (CPU) + `earshot[listen,measure,images]`, модели CLAP и AST (~1,1 ГБ скачать, ~2,2 ГБ на диске) | `doctor`, `measure`, `timeline` (со сверкой смен кадров), `describe` | +6–10 мин, первый запуск дольше (потом модели берутся из кэша Actions) |
| `measure` | только `earshot[measure]` без моделей | `doctor`, `measure` | +1–2 мин |
| `off` | ничего | остаётся только отчёт ffmpeg | 0 |

Замечания: MCP-сервер Earshot в CI не нужен (он для интерактивных агентов). Earshot по своей документации **не оценивает речь и разборчивость**
(это делает отчёт ffmpeg); он не требует ни ключей, ни платных API. Если установка или команда Earshot завершится ошибкой, сборка не падает —
коды выхода и выводы всё равно попадут в отчёт. Запуск вручную: `npm run analyze:av` (нужны Node и ffmpeg, файл `out/video.mp4`).

## Звук: один голос, громкость и приглушение

- `meta.singleVoice: true` + `meta.narratorVoiceId` — все реплики читает один и тот же голос (сейчас Martin Dupont — Thriller Narrator, `wyZnrAs18zdIj8UgFSV8`). Подача меняется полем `line.tone` (`calm`/`tense`/`whisper`/`punch`), голос не меняется. Подмены голоса нет: при 402 генерация останавливается с понятной ошибкой.
- `generate-voice.mjs` выравнивает каждую реплику до −17 LUFS (ffmpeg) до записи в кэш, поэтому запас голоса над фоном предсказуем.
- `Story.tsx`: под речью музыка приглушается на −22 дБ, обычные эффекты на −23 дБ, «важные» (`impact`, `sting`, `siren`) на −18 дБ, `lowhit` на −24 дБ, атмосфера на −15 дБ; вне речи звучат в полную силу.
- `scripts/master-audio.mjs` (шаг CI после рендера): компрессор → усиление → лимитер, итог −16 LUFS и true peak ≤ −1,2 dBTP, измеряется уже после кодирования в AAC.
- Проверки CI: `verify-audio` (громкость −17,5…−14,5 LUFS, true peak ≤ −1 dBTP, клиппинг, музыка, эффекты), `measure-sbr.mjs --strict` (точное измерение: голос и фон рендерятся отдельно, у каждой реплики запас ≥ 8 дБ; оценка по форме волны в `analyze-av` идёт только в отчёт — она занижала запас), `verify-motion`.

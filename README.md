### `README.md` (English)

```markdown
# Slopcoded-MoonLyrics

[English](#en) | [Русский](#ru)

<a id="en"></a>

> **Disclaimer:** This module was vibe-coded with **Google Gemini** and is unapologetically a piece of AI slop (*hence the name*). Despite that, it is tested in live sessions, works reliably across connected clients, and gets the job done. Use at your own risk — PRs and cleanup from actual humans are always welcome.

Audio-synced cinematic lyrics overlay for **Foundry VTT (v12 / v13)** inspired by boss-fight vocal tracks in *Project Moon* games (*Limbus Company*, *Library of Ruina*).

Instead of pushing timed commands over sockets (which drifts due to ping and audio buffering), each connected client reads its own local `PlaylistSound.sound.currentTime` via `requestAnimationFrame`. Players always see lyrics locked tightly to the exact audio playing in their headphones.

---

## Features

- **Zero-drift audio sync:** Lyrics, timings, and styles are saved directly to `PlaylistSound` flags and driven by each client's local playback clock. Pausing, looping, and joining mid-track work automatically.
- **Dual layers (`L1` / `L2`):** Run two independent text layers simultaneously for duets, echoes, backing vocals, or translations. Layer 2 has its own default position, color, size scale, and animation.
- **Tap-to-Sync editor & `.lrc` import:** Paste plain lyrics and tap `Space` as each line starts (`X` inserts a pause to clear the layer) while listening locally without disturbing players, or import/export `.lrc` files (supports `[L2]` prefixes).
- **Per-line style overrides:** Customize color, screen position, font, Google Font, size, animation, continuous effect, or backdrop for any individual line.
- **Google Fonts & system fonts:** Includes a curated cross-platform Google Fonts list, a free-text loader for any Google Font family, plus system and Foundry VTT fonts.
- **Animations, custom builder & themes:**
  - 14+ built-in entrance animations (left-to-right / right-to-left per-character reveals with independent letter tremble, impact slam, diagonal slash, scatter & gather, RGB glitch, etc.) + 4 continuous idle effects.
  - Built-in **Custom Animation Builder** and **Reusable Themes** saved to world settings.
  - 5 configurable text backdrops (none, soft horizontal gradient, solid box, full-width cinema band, framed box) with custom color and opacity.
- **Loop control:** Choose whether lyrics repeat when an audio track loops or play only on the first pass.
- **Macro API:** Broadcast standalone boss titles, phase transitions, or dramatic quotes to all players via socket — no active music track required.
- **Client controls & localization:** Players can toggle overlays or adjust text scale locally in Module Settings. Full English (`en`) and Russian (`ru`) UI support.

---

## Installation

1. In Foundry VTT Setup, go to **Add-on Modules → Install Module**.
2. Paste the Manifest URL:
   ```text
   [https://github.com/Coupe52/slopcoded-moonlyrics/releases/latest/download/module.json]
   (https://github.com/Coupe52/slopcoded-moonlyrics/releases/latest/download/module.json)

```

3. Launch your world and enable **Slopcoded-MoonLyrics** in **Module Management**.

---

## Quick Start

1. Open the **Playlists** sidebar — every track has a **`CC`** button next to its controls (GM only; turns cadmium red when lyrics are configured).
2. Click **`CC`** → switch to **03. Import / LRC** → paste an `.lrc` file or plain line-by-line lyrics and click **Load into table**.
* To place lines on Layer 2 in LRC format, add `[L2]` right after the timestamp:
```text
[00:14.20] Main vocal line
[00:15.10] [L2] Echoing backing vocal

```




3. On **01. Lyrics & Timings**, click **Tap Timings (Space)** and press `Space` when each line starts (`X` adds a blank pause to hide the current layer). Toggle **`L1`/`L2**` per row or click the sliders icon for per-line overrides.
4. Configure fonts, backdrop, Layer 2 defaults, themes, and animations on **02. Style, Layers & FX**, then click **Save for all players**.

---

## Macro API

The module exposes `MoonLyrics` globally (and via `game.modules.get("slopcoded-moonlyrics").api`). Broadcast calls require GM permissions; pass `local: true` to preview locally.

### Show a line to all players

```javascript
MoonLyrics.show("PHASE II — AWAKENING", {
  preset: "Crimson Fury", // built-in key ("crimsonFury") or saved theme name
  position: "center",     // "bottom" | "lower" | "center" | "upper" | "top"
  duration: 4.5,          // seconds (0 = stay on screen until MoonLyrics.hide())
  layer: 1                // 1 or 2
});

```

### Dual-layer boss title example

```javascript
MoonLyrics.show("THE SILENT ORCHESTRA", {
  preset: "cadmiumDrama",
  position: "center",
  size: 56,
  animation: "slam-shake",
  duration: 5,
  layer: 1
});

MoonLyrics.show("Movement I — Da Capo", {
  googleFont: "Cormorant Garamond",
  position: "lower",
  color: "#d4c3a3",
  size: 30,
  animation: "ltr-reveal",
  backdropType: "none",
  duration: 5,
  layer: 2
});

```

### Hide text & list available themes

```javascript
MoonLyrics.hide();   // hide both layers for all players
MoonLyrics.hide(2);  // hide only Layer 2
console.log(MoonLyrics.presets());

```

---

## License

MIT License.

```

---

<a id="ru"></a>


# Slopcoded-MoonLyrics

[English](README.md) | [Русский](README.ru.md)

> **Дисклеймер:** Этот модуль целиком написан с помощью **Google Gemini** и представляет собой отборный нейрослоп (*отсюда и название*). Тем не менее он проверен в реальных играх, стабильно синхронизируется между игроками и честно делает то, ради чего создавался. Используйте на свой страх и риск — PR и рефакторинг от живых людей приветствуются.

Модуль для **Foundry VTT (v12 / v13)**, который выводит текст песен всем игрокам ровно в тайминг музыки — в духе вокальных треков на боссах из игр *Project Moon* (*Limbus Company*, *Library of Ruina*).

Вместо отправки команд по таймеру мастера через сокеты (что почти всегда даёт рассинхрон из-за пинга и буферизации), клиент каждого игрока сам привязывает субтитры к локальному времени воспроизведения `PlaylistSound.sound.currentTime` через `requestAnimationFrame`. Текст появляется ровно в тот момент, когда строка звучит у игрока в наушниках.

---

## Возможности

- **Идеальная синхронизация без дрейфа:** Текст, тайминги и оформление хранятся во флагах `PlaylistSound`, а вывод идёт по локальным аудио-часам каждого клиента. Паузы, повторы и подключение игрока посреди песни обрабатываются автоматически.
- **Два независимых слоя (`L1` / `L2`):** Позволяет выводить две строки одновременно — для дуэтов, бэк-вокала, эха или параллельного перевода. У второго слоя есть свои настройки позиции, цвета, масштаба и анимации по умолчанию.
- **Удобная разметка (Tap-to-Sync) и импорт `.lrc`:** Вставьте текст песни, включите локальное предпрослушивание в редакторе (игроки его не слышат) и нажимайте `Пробел` в момент старта каждой строчки (`X` вставляет пустую паузу, чтобы убрать текст со слоя). Поддерживается импорт и экспорт `.lrc` с тегом `[L2]`.
- **Индивидуальные настройки для отдельных строк:** Для любой строчки можно переопределить цвет, позицию на экране, шрифт, Google Font, размер, анимацию, постоянный эффект и фон.
- **Google Fonts и системные шрифты:** Встроенная подборка кроссплатформенных шрифтов Google Fonts с поддержкой кириллицы, поле для загрузки любого шрифта из Google Fonts по названию, а также системные шрифты и шрифты Foundry VTT.
- **Анимации, конструктор и свои оформления:**
  - Более 14 встроенных анимаций появления (побуквенно слева направо и справа налево с независимой дрожью букв, удар с отдачей, диагональный разрез, сборка из хаоса, RGB-глитч и др.) + 4 постоянных эффекта.
  - Встроенный **конструктор пресетов анимаций** и сохранение **пользовательских оформлений** (тем) в настройки мира.
  - 5 режимов подложки за текстом (без фона, мягкий градиент, сплошной блок, кинополоса во всю ширину экрана, блок с рамкой) с выбором цвета и прозрачности.
- **Контроль повтора при лупе:** Можно выбрать, повторять ли текст на каждом круге зацикленной музыки или показать его только при первом проигрывании.
- **Macro API:** Вывод отдельных фраз, названий боссов и смен фаз всем игрокам через макросы без привязки к музыке.
- **Клиентские настройки и языки:** Каждый игрок может локально отключить субтитры или подстроить масштаб под свой монитор. Интерфейс полностью переведён на русский (`ru`) и английский (`en`).

---

## Установка

1. На экране Setup в Foundry VTT перейдите в **Add-on Modules → Install Module**.
2. Вставьте ссылку на манифест (Manifest URL):
   ```text
   [https://github.com/Coupe52/slopcoded-moonlyrics/releases/latest/download/module.json]
   (https://github.com/Coupe52/slopcoded-moonlyrics/releases/latest/download/module.json)

```

3. Запустите мир и включите **Slopcoded-MoonLyrics** в разделе **Управление модулями**.

---

## Быстрый старт

1. Откройте вкладку **«Музыка» (Playlists)** — рядом с управлением каждого трека появится иконка **`CC`** (видна только Мастеру; если текст настроен, подсвечивается кадмиевым красным).
2. Нажмите **`CC`** → перейдите во вкладку **03. Импорт / LRC** → вставьте готовый `.lrc` или обычный построчный текст и нажмите **«Загрузить в таблицу»**.
* Чтобы в `.lrc` сразу отнести строку ко второму слою, добавьте `[L2]` после таймкода:
```text
[00:14.20] Основная партия вокала
[00:15.10] [L2] Вторая партия / эхо

```




3. На вкладке **01. Текст и тайминги** нажмите **«Отбивать тайминги (Пробел)»** и жмите `Пробел` в текст при начале каждой строчки (`X` — пустая пауза, убирающая текст со слоя). Кнопка **`L1`/`L2**` переключает слой строки, а иконка ползунков открывает индивидуальные настройки строки.
4. На вкладке **02. Стиль, слои и эффекты** выберите оформление, шрифт, фон, анимацию и параметры второго слоя, затем нажмите **«Сохранить для всех игроков»**.

---

## Macro API (вывод текста макросами)

Модуль доступен глобально как `MoonLyrics` (а также через `game.modules.get("slopcoded-moonlyrics").api`). Рассылка всем игрокам доступна только Мастеру; для локального теста передайте `local: true`.

### Вывести фразу всем игрокам

```javascript
MoonLyrics.show("ФАЗА II — ПРОБУЖДЕНИЕ", {
  preset: "Кровавый накал", // ключ ("crimsonFury") или название встроенного/своего оформления
  position: "center",       // "bottom" | "lower" | "center" | "upper" | "top"
  duration: 4.5,            // длительность в секундах (0 = висит до вызова MoonLyrics.hide())
  layer: 1                  // 1 или 2
});

```

### Заголовок босса в два слоя

```javascript
MoonLyrics.show("БЕЗМОЛВНЫЙ ОРКЕСТР", {
  preset: "cadmiumDrama",
  position: "center",
  size: 56,
  animation: "slam-shake",
  duration: 5,
  layer: 1
});

MoonLyrics.show("Акт I — Da Capo", {
  googleFont: "Cormorant Garamond",
  position: "lower",
  color: "#d4c3a3",
  size: 30,
  animation: "ltr-reveal",
  backdropType: "none",
  duration: 5,
  layer: 2
});

```

### Скрыть текст и посмотреть список оформлений

```javascript
MoonLyrics.hide();   // скрыть оба слоя у всех игроков
MoonLyrics.hide(2);  // скрыть только 2-й слой
console.log(MoonLyrics.presets());

```

---

## Лицензия

MIT License.

```

```
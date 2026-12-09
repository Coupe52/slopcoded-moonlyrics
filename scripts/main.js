import {
  MODULE_ID,
  t,
  POSITIONS,
  DEFAULT_CONFIG,
  applyTextElement,
  getSavedTrackData,
  normalizeTrackStyle,
  normalizeLine,
  resolveLineStyle,
  resolvePresetStyle,
  preloadTrackFonts,
  getCustomStylePresets,
  STYLE_PRESETS
} from "./renderer.js";
import { LyricsEditorApp } from "./editor.js";

const SOCKET_NAME = `module.${MODULE_ID}`;

class LyricsOverlayManager {
  constructor() {
    this.overlay = null;
    this.zones = {};
    this.layerBoxes = { 1: null, 2: null };
    this.activeSoundDoc = null;
    this.activeConfig = null;
    this.linesByLayer = { 1: [], 2: [] };
    this.currentLineIndex = { 1: -2, 2: -2 };
    this.manualActive = { 1: false, 2: false };
    this.manualTimers = { 1: null, 2: null };
    this._lastTime = 0;
    this._loopFinished = false;
    this.rafId = null;
  }

  init() {
    this._createDOM();
    this.refreshActiveTrack();
  }

  _createDOM() {
    if (document.getElementById("ml-lyrics-overlay")) return;
    this.overlay = document.createElement("div");
    this.overlay.id = "ml-lyrics-overlay";

    for (const pos of POSITIONS) {
      const zone = document.createElement("div");
      zone.className = `ml-zone zone-${pos}`;
      this.zones[pos] = zone;
      this.overlay.appendChild(zone);
    }

    for (const layer of [1, 2]) {
      const box = document.createElement("div");
      box.className = "ml-lyrics-box is-hidden";
      box.dataset.layer = String(layer);
      box.style.opacity = "0";
      this.layerBoxes[layer] = box;
      this.zones.bottom.appendChild(box);
    }

    document.body.appendChild(this.overlay);
    this._applyClientSettings();
  }

  _applyClientSettings() {
    if (!this.overlay) return;
    const enabled = game.settings.get(MODULE_ID, "clientEnabled");
    const scale = game.settings.get(MODULE_ID, "clientScale");
    this.overlay.style.display = enabled ? "block" : "none";
    this.overlay.style.setProperty("--ml-client-scale", scale);
  }

  _placeAndRenderLayer(layer, text, style, lineColor = "") {
    const box = this.layerBoxes[layer];
    if (!box) return;
    const pos = POSITIONS.includes(style.position) ? style.position : "bottom";
    const targetZone = this.zones[pos] || this.zones.bottom;

    if (box.parentElement !== targetZone) {
      targetZone.appendChild(box);
    }
    box.classList.remove("is-hidden");
    box.style.opacity = "1";
    applyTextElement(box, text, style, lineColor);
  }

  _hideLayer(layer) {
    const box = this.layerBoxes[layer];
    if (!box) return;
    box.style.opacity = "0";
    box.classList.add("is-hidden");
    box.innerHTML = "";
  }

  // === Ручной вывод (Macro API / Socket) ===
  showManual(text, style, { layer = 1, duration = 0 } = {}) {
    const targetLayer = Number(layer) === 2 ? 2 : 1;
    if (this.manualTimers[targetLayer]) {
      clearTimeout(this.manualTimers[targetLayer]);
      this.manualTimers[targetLayer] = null;
    }

    const clean = String(text ?? "").trim();
    if (!clean) {
      this.hideManual(targetLayer);
      return;
    }

    this.manualActive[targetLayer] = true;
    this._placeAndRenderLayer(targetLayer, clean, style);

    const durSec = Number(duration);
    if (Number.isFinite(durSec) && durSec > 0) {
      this.manualTimers[targetLayer] = setTimeout(() => {
        this.hideManual(targetLayer);
      }, durSec * 1000);
    }
  }

  hideManual(layer = null) {
    const targets = layer === 1 || layer === 2 ? [layer] : [1, 2];
    for (const l of targets) {
      if (this.manualTimers[l]) {
        clearTimeout(this.manualTimers[l]);
        this.manualTimers[l] = null;
      }
      this.manualActive[l] = false;
      this.currentLineIndex[l] = -2;
      this._hideLayer(l);
    }
  }

  // === Синхронизация с плейлистами Foundry ===
  refreshActiveTrack() {
    let foundDoc = null;
    let foundConfig = null;

    for (const playlist of game.playlists) {
      if (!playlist.playing) continue;
      for (const sound of playlist.sounds) {
        if (!sound.playing) continue;
        const cfg = getSavedTrackData(sound);
        if (cfg?.enabled && Array.isArray(cfg.lines) && cfg.lines.length > 0) {
          foundDoc = sound;
          foundConfig = foundry.utils.mergeObject(
            foundry.utils.deepClone(DEFAULT_CONFIG),
            foundry.utils.deepClone(cfg)
          );
          foundConfig.loopLyrics = cfg.loopLyrics !== false;
          foundConfig.style = normalizeTrackStyle(cfg.style ?? foundConfig.style);
          foundConfig.lines = (foundConfig.lines ?? []).map(normalizeLine).sort((a, b) => a.time - b.time);
          break;
        }
      }
      if (foundDoc) break;
    }

    const sameSound = Boolean(foundDoc && this.activeSoundDoc && foundDoc.uuid === this.activeSoundDoc.uuid);
    this.activeSoundDoc = foundDoc;
    this.activeConfig = foundConfig;

    if (!foundDoc) {
      this._stopLoop();
      this._lastTime = 0;
      this._loopFinished = false;
      this.linesByLayer = { 1: [], 2: [] };
      this.currentLineIndex = { 1: -2, 2: -2 };
      if (!this.manualActive[1]) this._hideLayer(1);
      if (!this.manualActive[2]) this._hideLayer(2);
      return;
    }

    preloadTrackFonts(foundConfig);
    this.linesByLayer = {
      1: foundConfig.lines.filter(l => l.layer === 1),
      2: foundConfig.lines.filter(l => l.layer === 2)
    };
    this.currentLineIndex = { 1: -2, 2: -2 };

    if (!sameSound) {
      this._lastTime = 0;
      this._loopFinished = false;
    }

    this._startLoop();
  }

  _startLoop() {
    if (this.rafId) return;
    const tick = () => {
      this._updateFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _updateFrame() {
    if (!this.activeSoundDoc || !this.activeConfig) return;
    const soundInstance = this.activeSoundDoc.sound;

    if (!soundInstance || !soundInstance.playing) {
      for (const l of [1, 2]) {
        if (!this.manualActive[l] && this.currentLineIndex[l] !== -1) {
          this.currentLineIndex[l] = -1;
          this._hideLayer(l);
        }
      }
      this._lastTime = 0;
      this._loopFinished = false;
      return;
    }

    let rawTime = soundInstance.currentTime;
    if (!Number.isFinite(rawTime)) return;

    const duration = soundInstance.duration;
    if (soundInstance.loop && Number.isFinite(duration) && duration > 0) {
      rawTime = rawTime % duration;
    }

    // Детект перехода трека на новый круг (луп)
    if (rawTime + 0.5 < this._lastTime) {
      if (!this.activeConfig.loopLyrics) {
        this._loopFinished = true;
        for (const l of [1, 2]) {
          if (!this.manualActive[l]) {
            this.currentLineIndex[l] = -1;
            this._hideLayer(l);
          }
        }
      } else {
        this.currentLineIndex = { 1: -2, 2: -2 };
      }
    }
    this._lastTime = rawTime;

    if (this._loopFinished) return;

    const currentTime = rawTime + (this.activeConfig.offset || 0);

    for (const layer of [1, 2]) {
      if (this.manualActive[layer]) continue;

      const lines = this.linesByLayer[layer];
      if (!lines.length) {
        if (this.currentLineIndex[layer] !== -1) {
          this.currentLineIndex[layer] = -1;
          this._hideLayer(layer);
        }
        continue;
      }

      let activeIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].time <= currentTime) activeIdx = i;
        else break;
      }

      if (activeIdx === this.currentLineIndex[layer]) continue;
      this.currentLineIndex[layer] = activeIdx;

      if (activeIdx === -1) {
        this._hideLayer(layer);
        continue;
      }

      const line = lines[activeIdx];
      const text = (line.text ?? "").trim();
      if (!text) {
        this._hideLayer(layer);
        continue;
      }

      const resolvedStyle = resolveLineStyle(this.activeConfig.style, line);
      this._placeAndRenderLayer(layer, text, resolvedStyle);
    }
  }
}

const manager = new LyricsOverlayManager();

// =========================================================
// MACRO API (MoonLyrics.show / MoonLyrics.hide / MoonLyrics.presets)
// =========================================================
function buildApiStyle(options = {}) {
  const base = options.preset
    ? resolvePresetStyle(options.preset)
    : foundry.utils.deepClone(DEFAULT_CONFIG.style);

  const overrides = {};
  const directKeys = [
    "font", "googleFont", "size", "color", "strokeColor", "strokeWidth",
    "glowColor", "glowSize", "weight", "fontStyle", "transform", "spacing",
    "position", "positionOffset", "backdropType", "backdropColor", "backdropOpacity",
    "animation", "idleEffect", "animDuration", "customAnim"
  ];
  for (const key of directKeys) {
    if (options[key] !== undefined) overrides[key] = options[key];
  }
  if (options.offsetY !== undefined && overrides.positionOffset === undefined) {
    overrides.positionOffset = Number(options.offsetY) || 0;
  }

  return normalizeTrackStyle(foundry.utils.mergeObject(base, overrides));
}

const MoonLyricsAPI = {
  /**
   * Показать текст всем игрокам (или локально при options.local = true).
   * @param {string} text - Текст сообщения
   * @param {object} [options]
   * @param {string} [options.preset] - Имя или ключ оформления (встроенного или пользовательского)
   * @param {number} [options.duration=4] - Длительность в секундах (0 = не скрывать автоматически)
   * @param {number} [options.layer=1] - Слой (1 или 2)
   * @param {boolean} [options.local=false] - Показать только себе, без рассылки игрокам
   * @param {string} [options.position] - "bottom" | "lower" | "center" | "upper" | "top"
   * @param {string} [options.animation] - Ключ анимации (например "slam-shake", "ltr-reveal-shake")
   * @param {string} [options.idleEffect] - "none" | "tremble-mild" | "tremble-hard" | "float" | "pulse"
   * @param {string} [options.googleFont] - Любой шрифт из Google Fonts (например "Cinzel")
   * @param {string} [options.color] - HEX цвет текста
   * @param {number} [options.size] - Размер шрифта в px
   */
  show(text, options = {}) {
    const localOnly = Boolean(options.local);
    if (!localOnly && !game.user?.isGM) {
      ui.notifications.warn(t("MOONLYRICS.Notifications.GmOnlyMacro"));
      return;
    }

    const style = buildApiStyle(options);
    const layer = Number(options.layer) === 2 ? 2 : 1;
    const duration = options.duration !== undefined ? Number(options.duration) : 4;

    const payload = { action: "show", text: String(text ?? ""), style, layer, duration };
    manager.showManual(payload.text, payload.style, { layer, duration });

    if (!localOnly) {
      game.socket.emit(SOCKET_NAME, payload);
    }
  },

  /**
   * Скрыть текст, выведенный через макрос.
   * @param {number|null} [layer=null] - 1, 2 или null (скрыть оба слоя)
   * @param {object} [options]
   * @param {boolean} [options.local=false]
   */
  hide(layer = null, options = {}) {
    const localOnly = Boolean(options.local);
    if (!localOnly && !game.user?.isGM) {
      ui.notifications.warn(t("MOONLYRICS.Notifications.GmOnlyMacro"));
      return;
    }

    manager.hideManual(layer);
    if (!localOnly) {
      game.socket.emit(SOCKET_NAME, { action: "hide", layer });
    }
  },

  /**
   * Возвращает список доступных оформлений (встроенных и пользовательских).
   */
  presets() {
    const builtIn = Object.entries(STYLE_PRESETS).map(([key, p]) => ({
      id: key,
      name: t(p.labelKey),
      custom: false
    }));
    const custom = Object.entries(getCustomStylePresets()).map(([id, p]) => ({
      id,
      name: p.name || id,
      custom: true
    }));
    return [...builtIn, ...custom];
  }
};

function injectPlaylistButtons(root) {
  if (!game.user?.isGM || !root) return;

  root.querySelectorAll("li.sound").forEach(li => {
    if (li.querySelector(".ml-lyrics-dir-btn")) return;

    const soundId = li.dataset.soundId;
    const playlistId =
      li.dataset.playlistId ||
      li.closest("[data-document-id]")?.dataset.documentId ||
      li.closest("[data-entry-id]")?.dataset.entryId;

    const playlist = game.playlists.get(playlistId);
    const soundDoc = playlist?.sounds.get(soundId);
    if (!soundDoc) return;

    const cfg = getSavedTrackData(soundDoc);
    const hasLyrics = Boolean(cfg?.enabled && cfg?.lines?.length);

    const btn = document.createElement("a");
    btn.className = `ml-lyrics-dir-btn ${hasLyrics ? "is-configured" : ""}`;
    btn.title = t("MOONLYRICS.Directory.EditButtonTitle");
    btn.innerHTML = `<i class="fa-solid fa-closed-captioning"></i>`;
    btn.addEventListener("click", ev => {
      ev.preventDefault();
      ev.stopPropagation();
      new LyricsEditorApp(soundDoc).render({ force: true });
    });

    const controls = li.querySelector(".sound-controls");
    if (controls) controls.prepend(btn);
    else li.appendChild(btn);
  });
}

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, "clientEnabled", {
    name: "MOONLYRICS.Settings.ClientEnabledName",
    hint: "MOONLYRICS.Settings.ClientEnabledHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => manager._applyClientSettings()
  });

  game.settings.register(MODULE_ID, "clientScale", {
    name: "MOONLYRICS.Settings.ClientScaleName",
    hint: "MOONLYRICS.Settings.ClientScaleHint",
    scope: "client",
    config: true,
    type: Number,
    range: { min: 0.5, max: 2.0, step: 0.1 },
    default: 1.0,
    onChange: () => manager._applyClientSettings()
  });

  game.settings.register(MODULE_ID, "customAnimPresets", {
    scope: "world",
    config: false,
    type: Object,
    default: {}
  });

  game.settings.register(MODULE_ID, "customStylePresets", {
    scope: "world",
    config: false,
    type: Object,
    default: {}
  });
});

Hooks.once("ready", () => {
  manager.init();

  const mod = game.modules.get(MODULE_ID);
  if (mod) mod.api = MoonLyricsAPI;
  globalThis.MoonLyrics = MoonLyricsAPI;

  game.socket.on(SOCKET_NAME, payload => {
    if (!payload) return;
    if (payload.action === "show") {
      manager.showManual(payload.text, payload.style, {
        layer: payload.layer,
        duration: payload.duration
      });
    } else if (payload.action === "hide") {
      manager.hideManual(payload.layer ?? null);
    }
  });

  const dirEl = ui.playlists?.element;
  if (dirEl) injectPlaylistButtons(dirEl instanceof HTMLElement ? dirEl : dirEl[0]);
});

Hooks.on("updatePlaylistSound", () => manager.refreshActiveTrack());
Hooks.on("updatePlaylist", () => manager.refreshActiveTrack());
Hooks.on("deletePlaylistSound", () => manager.refreshActiveTrack());

Hooks.on("renderPlaylistDirectory", (app, html) => {
  const root = html instanceof HTMLElement ? html : html?.[0];
  injectPlaylistButtons(root);
});
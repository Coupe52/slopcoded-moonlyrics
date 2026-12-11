import {
  MODULE_ID,
  t,
  initModuleLanguage,
  applyModuleLanguage,
  invalidatePresetCaches,
  getPerformanceMode,
  POSITIONS,
  DEFAULT_CONFIG,
  applyTextElement,
  computeCoordsWithRandom,
  clampBoxToViewport,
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
const ZONE_Y_RATIOS = {
  top: 0.10,
  upper: 0.22,
  center: 0.50,
  lower: 0.78,
  bottom: 0.88
};

class LyricsOverlayManager {
  constructor() {
    this.overlay = null;
    this.zones = {};
    this.layerBoxes = { 1: null, 2: null };
    this.screenGuides = { 1: null, 2: null };

    this.canvasOverlay = null;
    this.canvasWorld = null;
    this.canvasLayerBoxes = { 1: null, 2: null };
    this.canvasGuides = { 1: null, 2: null };

    this.activeSoundDoc = null;
    this.activeConfig = null;
    this.linesByLayer = { 1: [], 2: [] };
    this.currentLineIndex = { 1: -2, 2: -2 };
    this.manualActive = { 1: false, 2: false };
    this.manualTimers = { 1: null, 2: null };
    this._lastTime = 0;
    this._lastPollMs = 0;
    this._loopFinished = false;
    this._renderSeq = 1;
    this.rafId = null;
  }

  init() {
    this._createDOM();
    this.syncCanvasTransform();
    this.refreshActiveTrack();
  }

  _createGuideEl(layer) {
    const guide = document.createElement("div");
    guide.className = `ml-random-guide layer-${layer} is-hidden`;
    const tag = document.createElement("span");
    tag.className = "ml-random-guide-tag";
    tag.textContent = `L${layer} RANDOM`;
    guide.appendChild(tag);
    return guide;
  }

  _createDOM() {
    if (!document.getElementById("ml-lyrics-overlay")) {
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

        const guide = this._createGuideEl(layer);
        this.screenGuides[layer] = guide;
        this.overlay.appendChild(guide);
      }

      document.body.appendChild(this.overlay);
    }

    if (!document.getElementById("ml-canvas-overlay")) {
      this.canvasOverlay = document.createElement("div");
      this.canvasOverlay.id = "ml-canvas-overlay";

      this.canvasWorld = document.createElement("div");
      this.canvasWorld.id = "ml-canvas-world";
      this.canvasOverlay.appendChild(this.canvasWorld);

      for (const layer of [1, 2]) {
        const box = document.createElement("div");
        box.className = "ml-lyrics-box is-hidden";
        box.dataset.layer = String(layer);
        box.style.opacity = "0";
        this.canvasLayerBoxes[layer] = box;
        this.canvasWorld.appendChild(box);

        const guide = this._createGuideEl(layer);
        this.canvasGuides[layer] = guide;
        this.canvasWorld.appendChild(guide);
      }

      document.body.appendChild(this.canvasOverlay);
    }

    this._applyClientSettings();
  }

  _applyClientSettings() {
    const enabled = game.settings.get(MODULE_ID, "clientEnabled");
    const scale = game.settings.get(MODULE_ID, "clientScale");
    const perf = getPerformanceMode();

    for (const root of [this.overlay, this.canvasOverlay]) {
      if (!root) continue;
      root.style.display = enabled ? "block" : "none";
      root.style.setProperty("--ml-client-scale", scale);
      root.classList.remove("ml-perf-full", "ml-perf-balanced", "ml-perf-lite");
      root.classList.add(`ml-perf-${perf}`);
    }
  }

  syncCanvasTransform() {
    if (!this.canvasWorld) return;
    const wt = canvas?.ready ? canvas.stage?.worldTransform : null;
    if (!wt) return;
    this.canvasWorld.style.transform = `matrix(${wt.a}, ${wt.b}, ${wt.c}, ${wt.d}, ${wt.tx}, ${wt.ty})`;
  }

  // Геометрия сцены Foundry для центрирования на игровом поле
  _getSceneBounds() {
    const sr = canvas?.dimensions?.sceneRect;
    if (sr && sr.width > 0 && sr.height > 0) {
      return {
        x: sr.x,
        y: sr.y,
        width: sr.width,
        height: sr.height,
        centerX: sr.x + sr.width * 0.5,
        centerY: sr.y + sr.height * 0.5
      };
    }
    const w = canvas?.dimensions?.width || window.innerWidth;
    const h = canvas?.dimensions?.height || window.innerHeight;
    return { x: 0, y: 0, width: w, height: h, centerX: w * 0.5, centerY: h * 0.5 };
  }

  // Визуальные индикаторы областей рандома (оранжевая и синяя рамки при открытом редакторе)
  updateEditorGuides(config) {
    this.clearEditorGuides();
    if (!config?.style) return;

    const style = normalizeTrackStyle(config.style);
    const bindToCanvas = Boolean(config.bindToCanvas) && Boolean(canvas?.ready);

    for (const layer of [1, 2]) {
      const isRandom = layer === 1 ? Boolean(style.randomPosition) : Boolean(style.layer2RandomPosition);
      if (!isRandom) continue;

      const pos = layer === 1 ? (style.position || "bottom") : (style.layer2Position || "upper");
      const baseRatio = ZONE_Y_RATIOS[pos] ?? 0.88;
      const offX = Number(layer === 1 ? style.positionOffsetX : style.layer2PositionOffsetX) || 0;
      const offY = Number(layer === 1 ? style.positionOffset : style.layer2PositionOffset) || 0;
      const spreadX = Math.max(0, Math.min(45, Number(layer === 1 ? (style.randomSpreadX ?? 18) : (style.layer2RandomSpreadX ?? 18))));
      const spreadY = Math.max(0, Math.min(40, Number(layer === 1 ? (style.randomSpreadY ?? 12) : (style.layer2RandomSpreadY ?? 12))));

      if (bindToCanvas) {
        const guide = this.canvasGuides[layer];
        if (!guide) continue;
        const sb = this._getSceneBounds();
        const cx = sb.centerX + (offX / 100) * sb.width;
        const cy = sb.centerY + ((baseRatio - 0.5) - offY / 100) * sb.height;
        const w = Math.max(180, (spreadX * 2 / 100) * sb.width);
        const h = Math.max(54, (spreadY * 2 / 100) * sb.height);

        guide.style.left = `${cx.toFixed(1)}px`;
        guide.style.top = `${cy.toFixed(1)}px`;
        guide.style.width = `${w.toFixed(1)}px`;
        guide.style.height = `${h.toFixed(1)}px`;
        guide.classList.remove("is-hidden");
        this.syncCanvasTransform();
      } else {
        const guide = this.screenGuides[layer];
        if (!guide) continue;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const cx = vw * 0.5 + (offX / 100) * vw;
        const cy = vh * baseRatio - (offY / 100) * vh;
        const w = Math.max(160, (spreadX * 2 / 100) * vw);
        const h = Math.max(46, (spreadY * 2 / 100) * vh);

        const clampedCx = Math.min(vw - w * 0.5 - 12, Math.max(w * 0.5 + 12, cx));
        const clampedCy = Math.min(vh - h * 0.5 - 12, Math.max(h * 0.5 + 12, cy));

        guide.style.left = `${clampedCx.toFixed(1)}px`;
        guide.style.top = `${clampedCy.toFixed(1)}px`;
        guide.style.width = `${w.toFixed(1)}px`;
        guide.style.height = `${h.toFixed(1)}px`;
        guide.classList.remove("is-hidden");
      }
    }
  }

  clearEditorGuides() {
    for (const layer of [1, 2]) {
      this.screenGuides[layer]?.classList.add("is-hidden");
      this.canvasGuides[layer]?.classList.add("is-hidden");
    }
  }

  _hideScreenLayer(layer) {
    const box = this.layerBoxes[layer];
    if (!box) return;
    box.style.opacity = "0";
    box.classList.add("is-hidden");
    box.innerHTML = "";
  }

  _hideCanvasLayer(layer) {
    const box = this.canvasLayerBoxes[layer];
    if (!box) return;
    box.style.opacity = "0";
    box.classList.add("is-hidden");
    box.innerHTML = "";
  }

  _hideLayer(layer) {
    this._hideScreenLayer(layer);
    this._hideCanvasLayer(layer);
  }

  _placeAndRenderLayer(layer, text, style, lineColor = "", bindToCanvas = false) {
    this._renderSeq += 13;
    const seed = this._renderSeq;

    // Режим привязки к игровому полю (центрирован по самой сцене Foundry)
    if (bindToCanvas && canvas?.ready && canvas?.stage?.worldTransform && this.canvasLayerBoxes[layer]) {
      this._hideScreenLayer(layer);
      const box = this.canvasLayerBoxes[layer];
      box.classList.remove("is-hidden");
      box.style.opacity = "1";

      applyTextElement(box, text, style, lineColor, seed, { skipScreenOffsets: true });

      const { offX, offY } = computeCoordsWithRandom(style, seed);
      const sb = this._getSceneBounds();
      const pos = POSITIONS.includes(style.position) ? style.position : "bottom";
      const baseRatio = ZONE_Y_RATIOS[pos] ?? 0.88;

      let worldX = sb.centerX + (offX / 100) * sb.width;
      let worldY = sb.centerY + ((baseRatio - 0.5) - offY / 100) * sb.height;

      const halfW = (box.offsetWidth || 240) * 0.5;
      const halfH = (box.offsetHeight || 50) * 0.5;
      const rawSlopeExtra = Number(box.dataset.mlSlopeExtraY) || 0;
      const maxSlopeExtra = Math.max(0, sb.height * 0.44 - halfH);
      const slopeExtra = Math.min(maxSlopeExtra, rawSlopeExtra);

      const minX = sb.x + Math.max(24, sb.width * 0.02) + halfW;
      const maxX = sb.x + sb.width - Math.max(24, sb.width * 0.02) - halfW;
      const minY = sb.y + Math.max(24, sb.height * 0.02) + halfH + slopeExtra;
      const maxY = sb.y + sb.height - Math.max(24, sb.height * 0.02) - halfH - slopeExtra;

      worldX = minX <= maxX ? Math.min(maxX, Math.max(minX, worldX)) : sb.centerX;
      worldY = minY <= maxY ? Math.min(maxY, Math.max(minY, worldY)) : sb.centerY;

      box.style.left = `${worldX.toFixed(1)}px`;
      box.style.top = `${worldY.toFixed(1)}px`;
      this.syncCanvasTransform();
      return;
    }

    // Стандартный режим экранного оверлея (HUD)
    this._hideCanvasLayer(layer);
    const box = this.layerBoxes[layer];
    if (!box) return;
    const pos = POSITIONS.includes(style.position) ? style.position : "bottom";
    const targetZone = this.zones[pos] || this.zones.bottom;

    if (box.parentElement !== targetZone) {
      targetZone.appendChild(box);
    }
    box.classList.remove("is-hidden");
    box.style.opacity = "1";
    applyTextElement(box, text, style, lineColor, seed);

    if (style.backdropType !== "full-band") {
      requestAnimationFrame(() => clampBoxToViewport(box));
    }
  }

  // === Ручной вывод (Macro API / Socket) ===
  showManual(text, style, { layer = 1, duration = 0, bindToCanvas = false } = {}) {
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
    this._placeAndRenderLayer(targetLayer, clean, style, "", Boolean(bindToCanvas));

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

  forceRerenderActive() {
    this.currentLineIndex = { 1: -2, 2: -2 };
    this._lastPollMs = 0;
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
          foundConfig.bindToCanvas = Boolean(cfg.bindToCanvas);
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
    this._lastPollMs = 0;

    if (!sameSound) {
      this._lastTime = 0;
      this._loopFinished = false;
    }

    this._startLoop();
  }

  _startLoop() {
    if (this.rafId) return;
    const tick = now => {
      this._updateFrame(now);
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

  _updateFrame(now = performance.now()) {
    if (now - this._lastPollMs < 32) return;
    this._lastPollMs = now;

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
    const bindToCanvas = Boolean(this.activeConfig.bindToCanvas);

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
      this._placeAndRenderLayer(layer, text, resolvedStyle, "", bindToCanvas);
    }
  }
}

const manager = new LyricsOverlayManager();

function buildApiStyle(options = {}) {
  const base = options.preset
    ? resolvePresetStyle(options.preset)
    : foundry.utils.deepClone(DEFAULT_CONFIG.style);

  const overrides = {};
  const directKeys = [
    "font", "googleFont", "size", "color", "strokeColor", "strokeWidth",
    "glowColor", "glowSize", "weight", "fontStyle", "transform", "spacing",
    "position", "positionOffset", "positionOffsetX",
    "randomPosition", "randomSpreadX", "randomSpreadY",
    "backdropType", "backdropColor", "backdropOpacity",
    "animation", "idleEffect", "trembleIntensity", "trembleAmplitude", "trembleTiming",
    "angledBaseline", "angledBaselineMode", "angledBaselineAngle",
    "angledBaselineRangeMin", "angledBaselineRangeMax",
    "animDuration", "customAnim"
  ];
  for (const key of directKeys) {
    if (options[key] !== undefined) overrides[key] = options[key];
  }
  if (options.offsetY !== undefined && overrides.positionOffset === undefined) {
    overrides.positionOffset = Number(options.offsetY) || 0;
  }
  if (options.offsetX !== undefined && overrides.positionOffsetX === undefined) {
    overrides.positionOffsetX = Number(options.offsetX) || 0;
  }

  return normalizeTrackStyle(foundry.utils.mergeObject(base, overrides));
}

const MoonLyricsAPI = {
  show(text, options = {}) {
    const localOnly = Boolean(options.local);
    if (!localOnly && !game.user?.isGM) {
      ui.notifications.warn(t("MOONLYRICS.Notifications.GmOnlyMacro"));
      return;
    }

    const style = buildApiStyle(options);
    const layer = Number(options.layer) === 2 ? 2 : 1;
    const duration = options.duration !== undefined ? Number(options.duration) : 4;
    const bindToCanvas = Boolean(options.bindToCanvas);

    const payload = { action: "show", text: String(text ?? ""), style, layer, duration, bindToCanvas };
    manager.showManual(payload.text, payload.style, { layer, duration, bindToCanvas });

    if (!localOnly) {
      game.socket.emit(SOCKET_NAME, payload);
    }
  },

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
  },

  _updateGuides(config) {
    manager.updateEditorGuides(config);
  },

  _clearGuides() {
    manager.clearEditorGuides();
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
  game.settings.register(MODULE_ID, "language", {
    name: "MOONLYRICS.Settings.LanguageName",
    hint: "MOONLYRICS.Settings.LanguageHint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      auto: "MOONLYRICS.Settings.LanguageAuto",
      ru: "Русский",
      en: "English"
    },
    default: "auto",
    onChange: value => applyModuleLanguage(value)
  });

  game.settings.register(MODULE_ID, "performanceMode", {
    name: "MOONLYRICS.Settings.PerformanceName",
    hint: "MOONLYRICS.Settings.PerformanceHint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      full: "MOONLYRICS.Settings.PerfFull",
      balanced: "MOONLYRICS.Settings.PerfBalanced",
      lite: "MOONLYRICS.Settings.PerfLite"
    },
    default: "full",
    onChange: () => {
      manager._applyClientSettings();
      manager.forceRerenderActive();
    }
  });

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
    default: {},
    onChange: () => invalidatePresetCaches()
  });

  game.settings.register(MODULE_ID, "customStylePresets", {
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: () => invalidatePresetCaches()
  });
});

Hooks.once("i18nInit", async () => {
  await initModuleLanguage();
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
        duration: payload.duration,
        bindToCanvas: payload.bindToCanvas
      });
    } else if (payload.action === "hide") {
      manager.hideManual(payload.layer ?? null);
    }
  });

  const dirEl = ui.playlists?.element;
  if (dirEl) injectPlaylistButtons(dirEl instanceof HTMLElement ? dirEl : dirEl[0]);
});

Hooks.on("canvasPan", () => manager.syncCanvasTransform());
Hooks.on("canvasReady", () => manager.syncCanvasTransform());

Hooks.on("updatePlaylistSound", () => manager.refreshActiveTrack());
Hooks.on("updatePlaylist", () => manager.refreshActiveTrack());
Hooks.on("deletePlaylistSound", () => manager.refreshActiveTrack());

Hooks.on("renderPlaylistDirectory", (app, html) => {
  const root = html instanceof HTMLElement ? html : html?.[0];
  injectPlaylistButtons(root);
});
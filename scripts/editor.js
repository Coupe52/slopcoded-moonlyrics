import {
  MODULE_ID,
  t,
  POSITIONS,
  DEFAULT_CONFIG,
  DEFAULT_CUSTOM_ANIM,
  FONT_GROUPS,
  ANIMATION_KEYS,
  IDLE_EFFECT_KEYS,
  BACKDROP_KEYS,
  EASING_OPTIONS,
  STYLE_PRESETS,
  escapeAttr,
  invalidatePresetCaches,
  getCustomAnimPresets,
  getCustomStylePresets,
  formatTime,
  parseTime,
  parseLRC,
  exportLRC,
  getSavedTrackData,
  normalizeTrackStyle,
  normalizeLine,
  hasLineOverrides,
  resolveLineStyle,
  preloadTrackFonts,
  applyTextElement
} from "./renderer.js";

function formatUnit(val, unit) {
  const num = Number(val) || 0;
  return `${num > 0 ? "+" : ""}${num}${unit}`;
}

async function confirmAction(title, message) {
  const content = `<p style="margin:0 0 8px;">${escapeAttr(message)}</p>`;
  if (foundry.applications?.api?.DialogV2?.confirm) {
    return Boolean(await foundry.applications.api.DialogV2.confirm({
      window: { title },
      content,
      modal: true
    }));
  }
  return Boolean(await Dialog.confirm({ title, content }));
}

const BaseApp = foundry.applications.api.ApplicationV2;

export class LyricsEditorApp extends BaseApp {
  static DEFAULT_OPTIONS = {
    id: "ml-lyrics-editor",
    classes: ["ml-lyrics-app"],
    window: {
      title: "Slopcoded-MoonLyrics",
      resizable: true
    },
    position: {
      width: 960,
      height: 800
    }
  };

  constructor(soundDoc, options = {}) {
    super(options);
    this.soundDoc = soundDoc;
    const saved = getSavedTrackData(soundDoc) ?? {};
    this.data = foundry.utils.mergeObject(
      foundry.utils.deepClone(DEFAULT_CONFIG),
      foundry.utils.deepClone(saved)
    );
    this.data.loopLyrics = saved.loopLyrics !== false;
    this.data.bindToCanvas = Boolean(saved.bindToCanvas);
    this.data.style = normalizeTrackStyle(saved.style ?? this.data.style);
    this.data.lines = (this.data.lines ?? []).map(normalizeLine);

    this.activeTab = "timings";
    this.previewMode = "both";
    this.isRecording = false;
    this.recordIndex = 0;
    this._previewSeed = 1;
    this._expandedLineIndex = null;
    this._builderOpen = false;
    this._editingPresetId = null;
    this._audio = null;
    this._onKeyDown = this._handleKeyDown.bind(this);

    preloadTrackFonts(this.data);
  }

  get title() {
    return t("MOONLYRICS.Editor.WindowTitle", { name: this.soundDoc.name });
  }

  _buildFontOptionsHTML(currentFont, includeInherit = false) {
    const foundryFonts = Object.keys(CONFIG.fontDefinitions ?? {}).filter(Boolean);
    const allKnown = [];
    let html = "";

    if (includeInherit) {
      html += `<option value="" ${!currentFont ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.InheritDefault"))}</option>`;
    }

    for (const group of FONT_GROUPS) {
      html += `<optgroup label="${escapeAttr(t(group.labelKey))}">`;
      for (const f of group.fonts) {
        allKnown.push(f.value);
        const sel = currentFont === f.value ? "selected" : "";
        html += `<option value="${escapeAttr(f.value)}" style="font-family:${escapeAttr(f.value)};" ${sel}>${escapeAttr(f.label)}</option>`;
      }
      html += `</optgroup>`;
    }

    if (foundryFonts.length > 0) {
      html += `<optgroup label="${escapeAttr(t("MOONLYRICS.FontGroups.Foundry"))}">`;
      for (const ff of foundryFonts) {
        allKnown.push(ff);
        const sel = currentFont === ff ? "selected" : "";
        html += `<option value="${escapeAttr(ff)}" style="font-family:${escapeAttr(ff)};" ${sel}>${escapeAttr(ff)}</option>`;
      }
      html += `</optgroup>`;
    }

    const isCustom = Boolean(currentFont) && !allKnown.includes(currentFont);
    if (!includeInherit) {
      html += `<option value="__custom__" ${isCustom ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.FontGroups.Custom"))}</option>`;
    }
    return { html, isCustom };
  }

  _buildAnimationOptionsHTML(currentAnim, includeInherit = false) {
    const customPresets = getCustomAnimPresets();
    const customEntries = Object.entries(customPresets);
    const curStr = String(currentAnim || "");
    const hasCurrentInCustom = curStr.startsWith("custom:") && Boolean(customPresets[curStr.slice("custom:".length)]);
    let html = "";

    if (includeInherit) {
      html += `<option value="" ${!curStr ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.InheritDefault"))}</option>`;
    }

    if (customEntries.length > 0 || (curStr.startsWith("custom:") && this.data.style.customAnim)) {
      html += `<optgroup label="${escapeAttr(t("MOONLYRICS.AnimGroups.Custom"))}">`;
      for (const [id, p] of customEntries) {
        const val = `custom:${id}`;
        const sel = curStr === val ? "selected" : "";
        html += `<option value="${escapeAttr(val)}" ${sel}>${escapeAttr(p.name || id)}</option>`;
      }
      if (curStr.startsWith("custom:") && !hasCurrentInCustom && this.data.style.customAnim) {
        html += `<option value="${escapeAttr(curStr)}" selected>${escapeAttr(this.data.style.customAnim.name || t("MOONLYRICS.AnimGroups.EmbeddedPreset"))}</option>`;
      }
      html += `</optgroup>`;
    }

    html += `<optgroup label="${escapeAttr(t("MOONLYRICS.AnimGroups.BuiltIn"))}">`;
    for (const key of ANIMATION_KEYS) {
      const sel = curStr === key ? "selected" : "";
      html += `<option value="${escapeAttr(key)}" ${sel}>${escapeAttr(t(`MOONLYRICS.Animations.${key}`))}</option>`;
    }
    html += `</optgroup>`;

    return html;
  }

  _buildPositionOptionsHTML(selected, includeInherit = false) {
    let html = includeInherit
      ? `<option value="" ${!selected ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.InheritDefault"))}</option>`
      : "";
    for (const pos of POSITIONS) {
      html += `<option value="${pos}" ${selected === pos ? "selected" : ""}>${escapeAttr(t(`MOONLYRICS.Positions.${pos}`))}</option>`;
    }
    return html;
  }

  _buildIdleOptionsHTML(selected, includeInherit = false) {
    let html = includeInherit
      ? `<option value="" ${!selected ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.InheritDefault"))}</option>`
      : "";
    for (const key of IDLE_EFFECT_KEYS) {
      html += `<option value="${key}" ${selected === key ? "selected" : ""}>${escapeAttr(t(`MOONLYRICS.IdleEffects.${key}`))}</option>`;
    }
    return html;
  }

  _buildBackdropOptionsHTML(selected, includeInherit = false) {
    let html = includeInherit
      ? `<option value="" ${!selected ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.InheritDefault"))}</option>`
      : "";
    for (const key of BACKDROP_KEYS) {
      html += `<option value="${key}" ${selected === key ? "selected" : ""}>${escapeAttr(t(`MOONLYRICS.Backdrops.${key}`))}</option>`;
    }
    return html;
  }

  _buildSlantModeOptionsHTML(selected, includeInherit = false) {
    const cur = String(selected || (includeInherit ? "" : "off"));
    let html = includeInherit
      ? `<option value="" ${!cur ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.InheritDefault"))}</option>`
      : "";
    html += `
      <option value="off" ${cur === "off" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.AngledModeOff"))}</option>
      <option value="small-random" ${cur === "small-random" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.AngledModeSmallRandom"))}</option>
      <option value="range-random" ${cur === "range-random" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.AngledModeRangeRandom"))}</option>
      <option value="up" ${cur === "up" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.AngledModeUp"))}</option>
      <option value="down" ${cur === "down" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.AngledModeDown"))}</option>
    `;
    return html;
  }

  _syncSlantSubControls(root, prefix = "") {
    const modeKey = prefix ? `${prefix}AngledBaselineMode` : "angledBaselineMode";
    const angleKey = prefix ? `${prefix}AngledBaselineAngle` : "angledBaselineAngle";
    const mode = this.data.style[modeKey] || (prefix ? "" : "off");

    const singleRow = root.querySelector(`[data-slant-ui="${prefix || "l1"}-single"]`);
    const rangeRow = root.querySelector(`[data-slant-ui="${prefix || "l1"}-range"]`);
    const singleLabel = root.querySelector(`[data-slant-ui="${prefix || "l1"}-single-label"]`);
    const slider = root.querySelector(`input[type="range"][data-style="${angleKey}"]`);
    const numInput = root.querySelector(`input[type="number"][data-style="${angleKey}"]`);

    const showSingle = mode === "small-random" || mode === "up" || mode === "down";
    const showRange = mode === "range-random";

    if (singleRow) singleRow.classList.toggle("is-hidden", !showSingle);
    if (rangeRow) rangeRow.classList.toggle("is-hidden", !showRange);

    if (showSingle) {
      const isSmall = mode === "small-random";
      const maxVal = isSmall ? 25 : 90;
      if (singleLabel) {
        singleLabel.textContent = isSmall
          ? t("MOONLYRICS.Editor.AngledSmallMaxLabel")
          : t("MOONLYRICS.Editor.AngledFixedLabel");
      }
      if (slider) slider.max = String(maxVal);
      if (numInput) numInput.max = String(maxVal);

      const curAngle = Number(this.data.style[angleKey] ?? 5);
      if (curAngle > maxVal) {
        this.data.style[angleKey] = maxVal;
        if (slider) slider.value = String(maxVal);
        if (numInput) numInput.value = String(maxVal);
      }
    }
  }

  _syncGuides() {
    globalThis.MoonLyrics?._updateGuides?.(this.data);
  }

  async _renderHTML() {
    const s = this.data.style;
    const { html: fontOptionsHtml, isCustom } = this._buildFontOptionsHTML(s.font);
    const { html: l2FontOptionsHtml } = this._buildFontOptionsHTML(s.layer2Font || "", true);
    const animOptionsHtml = this._buildAnimationOptionsHTML(s.animation);
    const layer2AnimOptionsHtml = this._buildAnimationOptionsHTML(s.layer2Animation || "", true);
    const isCustomAnimSelected = String(s.animation || "").startsWith("custom:");
    const opacityPct = Math.round((s.backdropOpacity ?? 0.78) * 100);
    const layer2ScalePct = Math.round((s.layer2SizeScale ?? 0.85) * 100);

    const posOffset = Number(s.positionOffset) || 0;
    const posOffsetX = Number(s.positionOffsetX) || 0;
    const l2PosOffset = Number(s.layer2PositionOffset) || 0;
    const l2PosOffsetX = Number(s.layer2PositionOffsetX) || 0;

    const trInt = Number(s.trembleIntensity ?? 100);
    const trAmp = Number(s.trembleAmplitude ?? 2.0);
    const trTim = Number(s.trembleTiming ?? 160);

    const angMode = s.angledBaselineMode || "off";
    const angDeg = Number(s.angledBaselineAngle ?? 5);
    const angMin = Number(s.angledBaselineRangeMin ?? -15);
    const angMax = Number(s.angledBaselineRangeMax ?? 15);

    const l2AngMode = s.layer2AngledBaselineMode || "";
    const l2AngDeg = Number(s.layer2AngledBaselineAngle ?? 5);
    const l2AngMin = Number(s.layer2AngledBaselineRangeMin ?? -15);
    const l2AngMax = Number(s.layer2AngledBaselineRangeMax ?? 15);

    const rndX = Number(s.randomSpreadX ?? 18);
    const rndY = Number(s.randomSpreadY ?? 12);
    const l2RndX = Number(s.layer2RandomSpreadX ?? 18);
    const l2RndY = Number(s.layer2RandomSpreadY ?? 12);

    const root = document.createElement("div");
    root.className = "ml-editor-root";
    root.innerHTML = `
      <div class="ml-editor-header">
        <div class="ml-editor-tabs">
          <button type="button" class="ml-tab-btn ${this.activeTab === "timings" ? "active" : ""}" data-tab="timings">${escapeAttr(t("MOONLYRICS.Editor.TabTimings"))}</button>
          <button type="button" class="ml-tab-btn ${this.activeTab === "style" ? "active" : ""}" data-tab="style">${escapeAttr(t("MOONLYRICS.Editor.TabStyle"))}</button>
          <button type="button" class="ml-tab-btn ${this.activeTab === "import" ? "active" : ""}" data-tab="import">${escapeAttr(t("MOONLYRICS.Editor.TabImport"))}</button>
        </div>
        <div class="ml-header-toggles">
          <label class="ml-toggle-label" title="${escapeAttr(t("MOONLYRICS.Editor.BindToCanvasHint"))}">
            <input type="checkbox" data-bind="bindToCanvas" ${this.data.bindToCanvas ? "checked" : ""}/>
            <span>${escapeAttr(t("MOONLYRICS.Editor.BindToCanvas"))}</span>
          </label>
          <label class="ml-toggle-label" title="${escapeAttr(t("MOONLYRICS.Editor.LoopLyricsHint"))}">
            <input type="checkbox" data-bind="loopLyrics" ${this.data.loopLyrics ? "checked" : ""}/>
            <span>${escapeAttr(t("MOONLYRICS.Editor.LoopLyrics"))}</span>
          </label>
          <label class="ml-toggle-label">
            <input type="checkbox" data-bind="enabled" ${this.data.enabled ? "checked" : ""}/>
            <span>${escapeAttr(t("MOONLYRICS.Editor.EnabledForTrack"))}</span>
          </label>
        </div>
      </div>

      <!-- TAB 1: TIMINGS -->
      <div class="ml-tab-panel ${this.activeTab === "timings" ? "active" : ""}" data-panel="timings">
        <div class="ml-player-bar">
          <audio controls preload="metadata" src="${escapeAttr(this.soundDoc.path)}"></audio>
          <button type="button" class="ml-btn" data-action="toggle-record" title="${escapeAttr(t("MOONLYRICS.Editor.RecordStartTitle"))}">
            <i class="fa-solid fa-circle"></i> ${escapeAttr(t("MOONLYRICS.Editor.RecordStart"))}
          </button>
          <button type="button" class="ml-btn" data-action="rewind-step" title="${escapeAttr(t("MOONLYRICS.Editor.RewindStepTitle"))}">
            <i class="fa-solid fa-rotate-left"></i> ${escapeAttr(t("MOONLYRICS.Editor.RewindStep"))}
          </button>
          <button type="button" class="ml-btn" data-action="add-pause" title="${escapeAttr(t("MOONLYRICS.Editor.AddPauseTitle"))}">
            ${escapeAttr(t("MOONLYRICS.Editor.AddPause"))}
          </button>
        </div>

        <div class="ml-toolbar-note">
          <span>${t("MOONLYRICS.Editor.TimingsHint")}</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="ml-btn" data-action="sort-lines">${escapeAttr(t("MOONLYRICS.Editor.Sort"))}</button>
            <button type="button" class="ml-btn" data-action="add-line">${escapeAttr(t("MOONLYRICS.Editor.AddLine"))}</button>
          </div>
        </div>

        <div class="ml-lines-table-wrap">
          <table class="ml-lines-table">
            <thead>
              <tr>
                <th style="width:30px;">${escapeAttr(t("MOONLYRICS.Editor.ColNum"))}</th>
                <th style="width:38px;" title="${escapeAttr(t("MOONLYRICS.Editor.ColLayerTitle"))}">${escapeAttr(t("MOONLYRICS.Editor.ColLayer"))}</th>
                <th style="width:88px;">${escapeAttr(t("MOONLYRICS.Editor.ColTime"))}</th>
                <th>${escapeAttr(t("MOONLYRICS.Editor.ColText"))}</th>
                <th style="width:58px;" title="${escapeAttr(t("MOONLYRICS.Editor.ColColorTitle"))}">${escapeAttr(t("MOONLYRICS.Editor.ColColor"))}</th>
                <th style="width:128px;">${escapeAttr(t("MOONLYRICS.Editor.ColActions"))}</th>
              </tr>
            </thead>
            <tbody data-role="lines-body"></tbody>
          </table>
        </div>
      </div>

      <!-- TAB 2: STYLE, LAYERS & FX -->
      <div class="ml-tab-panel ${this.activeTab === "style" ? "active" : ""}" data-panel="style">
        <div class="ml-preview-stage" data-role="preview-stage">
          <div class="ml-lyrics-box is-hidden" data-role="preview-box-2"></div>
          <div class="ml-lyrics-box" data-role="preview-box-1"></div>
        </div>
        <div class="ml-preview-controls">
          <input type="text" class="ml-preview-input" data-role="preview-input" placeholder="${escapeAttr(t("MOONLYRICS.Editor.PreviewPlaceholder"))}"/>
          <button type="button" class="ml-btn ${this.previewMode === "1" ? "is-active" : ""}" data-preview-mode="1">${escapeAttr(t("MOONLYRICS.Editor.PreviewLayer1"))}</button>
          <button type="button" class="ml-btn ${this.previewMode === "2" ? "is-active" : ""}" data-preview-mode="2">${escapeAttr(t("MOONLYRICS.Editor.PreviewLayer2"))}</button>
          <button type="button" class="ml-btn ${this.previewMode === "both" ? "is-active" : ""}" data-preview-mode="both">${escapeAttr(t("MOONLYRICS.Editor.PreviewBoth"))}</button>
          <button type="button" class="ml-btn" data-action="test-on-screen" title="${escapeAttr(t("MOONLYRICS.Editor.TestOnScreenTitle"))}">
            <i class="fa-solid fa-desktop"></i> ${escapeAttr(t("MOONLYRICS.Editor.TestOnScreen"))}
          </button>
          <button type="button" class="ml-btn primary" data-action="replay-preview">
            <i class="fa-solid fa-play"></i> ${escapeAttr(t("MOONLYRICS.Editor.ReplayPreview"))}
          </button>
        </div>

        <!-- THEMES BAR -->
        <div class="ml-presets-bar" data-role="presets-bar"></div>
        <div class="ml-preset-save-row" data-role="preset-save-row">
          <input type="text" class="ml-preview-input" data-role="style-preset-name" placeholder="${escapeAttr(t("MOONLYRICS.Editor.ThemeNamePlaceholder"))}"/>
          <button type="button" class="ml-btn primary" data-action="confirm-style-preset-save">
            <i class="fa-solid fa-check"></i> ${escapeAttr(t("MOONLYRICS.Editor.Save"))}
          </button>
          <button type="button" class="ml-btn" data-action="cancel-style-preset-save">${escapeAttr(t("MOONLYRICS.Editor.Cancel"))}</button>
        </div>

        <!-- CUSTOM ANIMATION BUILDER -->
        <div class="ml-anim-builder ${this._builderOpen ? "is-open" : ""}" data-role="anim-builder">
          <div class="ml-anim-builder-head">
            <strong>${escapeAttr(t("MOONLYRICS.Editor.AnimBuilderTitle"))}</strong>
            <button type="button" class="ml-btn" data-action="close-anim-builder">${escapeAttr(t("MOONLYRICS.Editor.Close"))}</button>
          </div>
          <div class="ml-anim-builder-grid">
            <div class="ml-field">
              <label>${escapeAttr(t("MOONLYRICS.Editor.AnimPresetName"))}</label>
              <input type="text" data-cb="name" value="${escapeAttr(t("MOONLYRICS.Editor.AnimPresetDefaultName"))}"/>
            </div>
            <div class="ml-field">
              <label>${escapeAttr(t("MOONLYRICS.Editor.AnimMode"))}</label>
              <select data-cb="mode">
                <option value="ltr">${escapeAttr(t("MOONLYRICS.Editor.AnimModeLtr"))}</option>
                <option value="rtl">${escapeAttr(t("MOONLYRICS.Editor.AnimModeRtl"))}</option>
                <option value="random">${escapeAttr(t("MOONLYRICS.Editor.AnimModeRandom"))}</option>
                <option value="line">${escapeAttr(t("MOONLYRICS.Editor.AnimModeLine"))}</option>
              </select>
            </div>
            <div class="ml-field">
              <label>${escapeAttr(t("MOONLYRICS.Editor.AnimEasing"))}</label>
              <select data-cb="easing">
                ${EASING_OPTIONS.map(o => `<option value="${escapeAttr(o.value)}">${escapeAttr(t(o.labelKey))}</option>`).join("")}
              </select>
            </div>

            <div class="ml-field">
              <label>${escapeAttr(t("MOONLYRICS.Editor.AnimOffsetXY"))}</label>
              <div style="display:flex;gap:6px;">
                <input type="number" data-cb="fromX" min="-300" max="300" step="2" value="-24" style="flex:1;"/>
                <input type="number" data-cb="fromY" min="-300" max="300" step="2" value="8" style="flex:1;"/>
              </div>
            </div>
            <div class="ml-field">
              <label>${escapeAttr(t("MOONLYRICS.Editor.AnimScaleRot"))}</label>
              <div style="display:flex;gap:6px;">
                <input type="number" data-cb="fromScale" min="0.1" max="3" step="0.05" value="1.15" style="flex:1;"/>
                <input type="number" data-cb="fromRotate" min="-90" max="90" step="1" value="0" style="flex:1;"/>
              </div>
            </div>
            <div class="ml-field">
              <label>${escapeAttr(t("MOONLYRICS.Editor.AnimBlurOpacity"))}</label>
              <div style="display:flex;gap:6px;">
                <input type="number" data-cb="fromBlur" min="0" max="24" step="1" value="4" style="flex:1;"/>
                <input type="number" data-cb="fromOpacity" min="0" max="1" step="0.1" value="0" style="flex:1;"/>
              </div>
            </div>

            <div class="ml-field">
              <label>${escapeAttr(t("MOONLYRICS.Editor.AnimDurDelay"))}</label>
              <div style="display:flex;gap:6px;">
                <input type="number" data-cb="duration" min="0.05" max="3" step="0.05" value="0.35" style="flex:1;"/>
                <input type="number" data-cb="charDelay" min="0" max="200" step="2" value="28" style="flex:1;"/>
              </div>
            </div>
            <div class="ml-field">
              <label>${escapeAttr(t("MOONLYRICS.Editor.FieldIdleEffect"))}</label>
              <select data-cb="idleEffect">${this._buildIdleOptionsHTML("none")}</select>
            </div>
            <div class="ml-field" style="justify-content:flex-end;">
              <button type="button" class="ml-btn primary" data-action="save-anim-preset">
                <i class="fa-solid fa-plus"></i> ${escapeAttr(t("MOONLYRICS.Editor.AnimSavePreset"))}
              </button>
            </div>
          </div>
        </div>

        <div class="ml-style-grid">
          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldFont"))}</label>
            <select data-role="font-select">${fontOptionsHtml}</select>
            <input type="text" data-role="font-custom" value="${escapeAttr(s.font)}" placeholder="CSS font-family" style="margin-top:4px;display:${isCustom ? "block" : "none"};"/>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldGoogleFont"))}</label>
            <input type="text" data-style="googleFont" value="${escapeAttr(s.googleFont || "")}" placeholder="${escapeAttr(t("MOONLYRICS.Editor.FieldGoogleFontPlaceholder"))}"/>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldAnimation"))}</label>
            <div style="display:flex;gap:6px;">
              <select data-style="animation" data-role="anim-select" style="flex:1;">${animOptionsHtml}</select>
              <button type="button" class="ml-btn" data-action="open-anim-builder" title="${escapeAttr(t("MOONLYRICS.Editor.BtnCustomAnimTitle"))}">${escapeAttr(t("MOONLYRICS.Editor.BtnCustomAnim"))}</button>
              <button type="button" class="ml-btn" data-action="delete-anim-preset" title="${escapeAttr(t("MOONLYRICS.Editor.BtnDeleteCustomAnimTitle"))}" style="display:${isCustomAnimSelected ? "inline-flex" : "none"};"><i class="fa-solid fa-trash"></i></button>
            </div>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldIdleEffect"))}</label>
            <select data-style="idleEffect">${this._buildIdleOptionsHTML(s.idleEffect || "none")}</select>
          </div>

          <!-- TREMBLE FINE-TUNING -->
          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldTrembleControls"))}</label>
            <div style="display:flex;gap:6px;">
              <input type="number" min="0" max="250" step="10" data-style="trembleIntensity" value="${trInt}" title="Интенсивность (%)" style="flex:1;"/>
              <input type="number" min="0" max="15" step="0.5" data-style="trembleAmplitude" value="${trAmp}" title="Амплитуда (px)" style="flex:1;"/>
              <input type="number" min="40" max="600" step="10" data-style="trembleTiming" value="${trTim}" title="Тайминг цикла (мс)" style="flex:1;"/>
            </div>
          </div>

          <!-- ANGLED BASELINE (LAYER 1) WITH DYNAMIC UX -->
          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldAngledBaseline"))}</label>
            <select data-style="angledBaselineMode">${this._buildSlantModeOptionsHTML(angMode, false)}</select>
            <div class="ml-inline-subrow" data-slant-ui="l1-single">
              <span class="ml-mini-label" data-slant-ui="l1-single-label">${escapeAttr(t("MOONLYRICS.Editor.AngledSmallMaxLabel"))}</span>
              <input type="range" min="1" max="90" step="0.5" data-style="angledBaselineAngle" value="${angDeg}" style="flex:1;"/>
              <input type="number" min="1" max="90" step="0.5" data-style="angledBaselineAngle" value="${angDeg}" style="width:62px;"/>
            </div>
            <div class="ml-inline-subrow is-hidden" data-slant-ui="l1-range">
              <span class="ml-mini-label">${escapeAttr(t("MOONLYRICS.Editor.AngledFromLabel"))}</span>
              <input type="number" min="-90" max="90" step="1" data-style="angledBaselineRangeMin" value="${angMin}" style="flex:1;"/>
              <span class="ml-mini-label">${escapeAttr(t("MOONLYRICS.Editor.AngledToLabel"))}</span>
              <input type="number" min="-90" max="90" step="1" data-style="angledBaselineRangeMax" value="${angMax}" style="flex:1;"/>
            </div>
          </div>

          <!-- POSITION & OFFSETS (LAYER 1) -->
          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldPosition"))}</label>
            <select data-style="position">${this._buildPositionOptionsHTML(s.position || "bottom")}</select>
          </div>

          <div class="ml-field" title="${escapeAttr(t("MOONLYRICS.Editor.FieldRandomPosHint"))}">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
              <input type="checkbox" data-style="randomPosition" ${s.randomPosition ? "checked" : ""}/>
              <span style="color:#ff9e44;">■</span>
              <span>${escapeAttr(t("MOONLYRICS.Editor.FieldRandomPos"))}</span>
            </label>
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="ml-mini-label">±X (vw):</span>
              <input type="number" min="0" max="45" step="1" data-style="randomSpreadX" value="${rndX}" style="flex:1;"/>
              <span class="ml-mini-label">±Y (vh):</span>
              <input type="number" min="0" max="40" step="1" data-style="randomSpreadY" value="${rndY}" style="flex:1;"/>
            </div>
          </div>

          <div class="ml-field" title="${escapeAttr(t("MOONLYRICS.Editor.FieldPositionOffsetHint"))}">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldPositionOffset"))} <span data-val="positionOffsetLabel">${formatUnit(posOffset, "vh")}</span></label>
            <div style="display:flex;align-items:center;gap:6px;">
              <input type="range" min="-45" max="45" step="1" data-style="positionOffset" value="${posOffset}" style="flex:1;"/>
              <button type="button" class="ml-btn" data-reset-offset="positionOffset" style="padding:3px 7px;">0</button>
            </div>
          </div>

          <div class="ml-field" title="${escapeAttr(t("MOONLYRICS.Editor.FieldPositionOffsetHint"))}">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldPositionOffsetX"))} <span data-val="positionOffsetXLabel">${formatUnit(posOffsetX, "vw")}</span></label>
            <div style="display:flex;align-items:center;gap:6px;">
              <input type="range" min="-45" max="45" step="1" data-style="positionOffsetX" value="${posOffsetX}" style="flex:1;"/>
              <button type="button" class="ml-btn" data-reset-offset="positionOffsetX" style="padding:3px 7px;">0</button>
            </div>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldBackdropType"))}</label>
            <select data-style="backdropType">${this._buildBackdropOptionsHTML(s.backdropType || "gradient")}</select>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldBackdropColorOpacity"))} <span data-val="backdropOpacityPct">${opacityPct}%</span></label>
            <div style="display:flex;align-items:center;gap:8px;">
              <input type="color" data-style="backdropColor" value="${s.backdropColor || "#000000"}" style="width:48px;"/>
              <input type="range" min="0" max="1" step="0.05" data-style="backdropOpacity" value="${s.backdropOpacity ?? 0.78}" style="flex:1;"/>
            </div>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldFontSize"))} <span data-val="size">${s.size}</span></label>
            <input type="range" min="16" max="88" step="1" data-style="size" value="${s.size}"/>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldTextColor"))}</label>
            <input type="color" data-style="color" value="${s.color}"/>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldStroke"))}</label>
            <div style="display:flex;gap:6px;">
              <input type="color" data-style="strokeColor" value="${s.strokeColor}" style="width:48px;"/>
              <input type="number" min="0" max="8" step="0.5" data-style="strokeWidth" value="${s.strokeWidth}" style="flex:1;"/>
            </div>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldGlow"))}</label>
            <div style="display:flex;gap:6px;">
              <input type="color" data-style="glowColor" value="${s.glowColor}" style="width:48px;"/>
              <input type="number" min="0" max="44" step="1" data-style="glowSize" value="${s.glowSize}" style="flex:1;"/>
            </div>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldSpeedOffset"))}</label>
            <div style="display:flex;gap:6px;">
              <input type="number" min="0.05" max="3" step="0.05" data-style="animDuration" value="${s.animDuration}" style="flex:1;"/>
              <input type="number" min="-5" max="5" step="0.05" data-bind="offset" value="${this.data.offset}" style="flex:1;"/>
            </div>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldTypography"))}</label>
            <div style="display:flex;gap:6px;">
              <select data-style="weight" style="flex:1;">
                <option value="400" ${String(s.weight) === "400" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.WeightNormal"))}</option>
                <option value="700" ${String(s.weight) === "700" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.WeightBold"))}</option>
              </select>
              <select data-style="fontStyle" style="flex:1;">
                <option value="normal" ${s.fontStyle === "normal" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.StyleNormal"))}</option>
                <option value="italic" ${s.fontStyle === "italic" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.StyleItalic"))}</option>
              </select>
              <select data-style="transform" style="flex:1;">
                <option value="none" ${s.transform === "none" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.TransformNone"))}</option>
                <option value="uppercase" ${s.transform === "uppercase" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.TransformUpper"))}</option>
              </select>
            </div>
          </div>

          <!-- LAYER 2 FULL SETTINGS -->
          <div class="ml-section-divider">${escapeAttr(t("MOONLYRICS.Editor.Layer2Header"))}</div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2Pos"))}</label>
            <select data-style="layer2Position">${this._buildPositionOptionsHTML(s.layer2Position || "upper")}</select>
          </div>

          <div class="ml-field" title="${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2RandomPosHint"))}">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
              <input type="checkbox" data-style="layer2RandomPosition" ${s.layer2RandomPosition ? "checked" : ""}/>
              <span style="color:#40a9ff;">■</span>
              <span>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2RandomPos"))}</span>
            </label>
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="ml-mini-label">±X (vw):</span>
              <input type="number" min="0" max="45" step="1" data-style="layer2RandomSpreadX" value="${l2RndX}" style="flex:1;"/>
              <span class="ml-mini-label">±Y (vh):</span>
              <input type="number" min="0" max="40" step="1" data-style="layer2RandomSpreadY" value="${l2RndY}" style="flex:1;"/>
            </div>
          </div>

          <div class="ml-field" title="${escapeAttr(t("MOONLYRICS.Editor.FieldPositionOffsetHint"))}">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2PosOffset"))} <span data-val="layer2PositionOffsetLabel">${formatUnit(l2PosOffset, "vh")}</span></label>
            <div style="display:flex;align-items:center;gap:6px;">
              <input type="range" min="-45" max="45" step="1" data-style="layer2PositionOffset" value="${l2PosOffset}" style="flex:1;"/>
              <button type="button" class="ml-btn" data-reset-offset="layer2PositionOffset" style="padding:3px 7px;">0</button>
            </div>
          </div>

          <div class="ml-field" title="${escapeAttr(t("MOONLYRICS.Editor.FieldPositionOffsetHint"))}">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2PosOffsetX"))} <span data-val="layer2PositionOffsetXLabel">${formatUnit(l2PosOffsetX, "vw")}</span></label>
            <div style="display:flex;align-items:center;gap:6px;">
              <input type="range" min="-45" max="45" step="1" data-style="layer2PositionOffsetX" value="${l2PosOffsetX}" style="flex:1;"/>
              <button type="button" class="ml-btn" data-reset-offset="layer2PositionOffsetX" style="padding:3px 7px;">0</button>
            </div>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2Font"))}</label>
            <select data-style="layer2Font">${l2FontOptionsHtml}</select>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2GoogleFont"))}</label>
            <input type="text" data-style="layer2GoogleFont" value="${escapeAttr(s.layer2GoogleFont || "")}" placeholder="${escapeAttr(t("MOONLYRICS.Editor.FieldGoogleFontPlaceholder"))}"/>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2AngledBaseline"))}</label>
            <select data-style="layer2AngledBaselineMode">${this._buildSlantModeOptionsHTML(l2AngMode, true)}</select>
            <div class="ml-inline-subrow is-hidden" data-slant-ui="layer2-single">
              <span class="ml-mini-label" data-slant-ui="layer2-single-label">${escapeAttr(t("MOONLYRICS.Editor.AngledSmallMaxLabel"))}</span>
              <input type="range" min="1" max="90" step="0.5" data-style="layer2AngledBaselineAngle" value="${l2AngDeg}" style="flex:1;"/>
              <input type="number" min="1" max="90" step="0.5" data-style="layer2AngledBaselineAngle" value="${l2AngDeg}" style="width:62px;"/>
            </div>
            <div class="ml-inline-subrow is-hidden" data-slant-ui="layer2-range">
              <span class="ml-mini-label">${escapeAttr(t("MOONLYRICS.Editor.AngledFromLabel"))}</span>
              <input type="number" min="-90" max="90" step="1" data-style="layer2AngledBaselineRangeMin" value="${l2AngMin}" style="flex:1;"/>
              <span class="ml-mini-label">${escapeAttr(t("MOONLYRICS.Editor.AngledToLabel"))}</span>
              <input type="number" min="-90" max="90" step="1" data-style="layer2AngledBaselineRangeMax" value="${l2AngMax}" style="flex:1;"/>
            </div>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2Anim"))}</label>
            <select data-style="layer2Animation" data-role="layer2-anim-select">${layer2AnimOptionsHtml}</select>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2Color"))}</label>
            <input type="color" data-style="layer2Color" value="${s.layer2Color || "#9fd3ff"}"/>
          </div>

          <div class="ml-field">
            <label>${escapeAttr(t("MOONLYRICS.Editor.FieldLayer2Scale"))} <span data-val="layer2SizeScalePct">${layer2ScalePct}%</span></label>
            <input type="range" min="0.5" max="1.5" step="0.05" data-style="layer2SizeScale" value="${s.layer2SizeScale ?? 0.85}"/>
          </div>
        </div>
      </div>

      <!-- TAB 3: IMPORT / LRC -->
      <div class="ml-tab-panel ${this.activeTab === "import" ? "active" : ""}" data-panel="import">
        <p style="margin:0;color:#a6a6ab;font-size:12px;">${t("MOONLYRICS.Editor.ImportHint")}</p>
        <textarea class="ml-lrc-area" data-role="lrc-area">${exportLRC(this.data.lines)}</textarea>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="ml-btn" data-action="export-lrc">${escapeAttr(t("MOONLYRICS.Editor.ExportFromTable"))}</button>
          <button type="button" class="ml-btn primary" data-action="import-lrc">${escapeAttr(t("MOONLYRICS.Editor.ImportToTable"))}</button>
        </div>
      </div>

      <div class="ml-editor-footer">
        <span style="color:#8a8a8e;font-size:12px;">${escapeAttr(t("MOONLYRICS.Editor.LineCount"))} <b style="color:#eae6df;" data-role="line-count">${this.data.lines.length}</b></span>
        <div style="display:flex;gap:8px;">
          <button type="button" class="ml-btn" data-action="clear-all">${escapeAttr(t("MOONLYRICS.Editor.ClearAll"))}</button>
          <button type="button" class="ml-btn" data-action="reset-style">${escapeAttr(t("MOONLYRICS.Editor.ResetStyle"))}</button>
          <button type="button" class="ml-btn primary" data-action="save">
            <i class="fa-solid fa-floppy-disk"></i> ${escapeAttr(t("MOONLYRICS.Editor.SaveForAll"))}
          </button>
        </div>
      </div>
    `;
    return root;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
    this._audio = content.querySelector("audio");
    const previewInput = content.querySelector('[data-role="preview-input"]');
    if (previewInput && !previewInput.value) {
      previewInput.value =
        this.data.lines.find(l => l.layer === 1 && l.text?.trim())?.text ||
        this.data.lines.find(l => l.text?.trim())?.text ||
        t("MOONLYRICS.Editor.PreviewDefaultSample");
    }
    this._renderPresetsBar(content);
    this._syncSlantSubControls(content, "");
    this._syncSlantSubControls(content, "layer2");
    this._bindEvents(content);
    this._renderLinesTable(content);
    this._updatePreview(content);
    this._syncGuides();
    window.removeEventListener("keydown", this._onKeyDown);
    window.addEventListener("keydown", this._onKeyDown);
  }

  async close(options) {
    window.removeEventListener("keydown", this._onKeyDown);
    globalThis.MoonLyrics?._clearGuides?.();
    if (this._audio) {
      this._audio.pause();
      this._audio = null;
    }
    return super.close(options);
  }

  _getPreviewSamples(root) {
    const inputVal = root.querySelector('[data-role="preview-input"]')?.value?.trim();
    const sample1 =
      inputVal ||
      this.data.lines.find(l => l.layer === 1 && l.text?.trim())?.text ||
      t("MOONLYRICS.Editor.PreviewDefaultSample");
    const sample2 =
      this.data.lines.find(l => l.layer === 2 && l.text?.trim())?.text ||
      t("MOONLYRICS.Editor.PreviewLayer2Sample");
    return { sample1, sample2 };
  }

  _renderPresetsBar(root) {
    const bar = root.querySelector('[data-role="presets-bar"]');
    if (!bar) return;

    const customPresets = getCustomStylePresets();
    const builtInHtml = Object.entries(STYLE_PRESETS)
      .map(([key, p]) => `<button type="button" class="ml-preset-btn" data-preset="${key}">${escapeAttr(t(p.labelKey))}</button>`)
      .join("");

    const customHtml = Object.entries(customPresets)
      .map(([id, p]) => `
        <div class="ml-preset-custom-wrap">
          <button type="button" class="ml-preset-btn is-custom" data-custom-preset="${escapeAttr(id)}">${escapeAttr(p.name || id)}</button>
          <button type="button" class="ml-preset-del-btn" data-delete-style-preset="${escapeAttr(id)}" title="${escapeAttr(t("MOONLYRICS.Editor.DeleteTheme"))}">×</button>
        </div>
      `)
      .join("");

    bar.innerHTML = `
      <span>${escapeAttr(t("MOONLYRICS.Editor.ThemesLabel"))}</span>
      ${builtInHtml}
      ${customHtml}
      <button type="button" class="ml-btn ml-preset-add-btn" data-action="toggle-style-preset-save" title="${escapeAttr(t("MOONLYRICS.Editor.SaveCurrentThemeTitle"))}">
        <i class="fa-solid fa-plus"></i> ${escapeAttr(t("MOONLYRICS.Editor.SaveCurrentTheme"))}
      </button>
    `;

    bar.querySelectorAll("[data-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const preset = STYLE_PRESETS[btn.dataset.preset];
        if (!preset) return;
        this.data.style = foundry.utils.mergeObject(this.data.style, foundry.utils.deepClone(preset.style));
        this._syncStyleInputs(root);
        this._updatePreview(root);
        this._syncGuides();
      });
    });

    bar.querySelectorAll("[data-custom-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const preset = getCustomStylePresets()[btn.dataset.customPreset];
        if (!preset?.style) return;
        this.data.style = normalizeTrackStyle(foundry.utils.deepClone(preset.style));
        this._syncStyleInputs(root);
        this._updatePreview(root);
        this._syncGuides();
      });
    });

    bar.querySelectorAll("[data-delete-style-preset]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.deleteStylePreset;
        const presets = getCustomStylePresets();
        const name = presets[id]?.name || id;
        delete presets[id];
        await game.settings.set(MODULE_ID, "customStylePresets", presets);
        invalidatePresetCaches();
        this._renderPresetsBar(root);
        ui.notifications.info(t("MOONLYRICS.Notifications.DeletedTheme", { name }));
      });
    });

    bar.querySelector('[data-action="toggle-style-preset-save"]')?.addEventListener("click", () => {
      const saveRow = root.querySelector('[data-role="preset-save-row"]');
      const nameInput = root.querySelector('[data-role="style-preset-name"]');
      if (!saveRow) return;
      const isOpening = !saveRow.classList.contains("is-open");
      saveRow.classList.toggle("is-open", isOpening);
      if (isOpening && nameInput) {
        nameInput.value = "";
        nameInput.focus();
      }
    });
  }

  async _saveCurrentStylePreset(root) {
    const saveRow = root.querySelector('[data-role="preset-save-row"]');
    const nameInput = root.querySelector('[data-role="style-preset-name"]');
    const presets = getCustomStylePresets();
    const rawName = (nameInput?.value ?? "").trim();
    const name = rawName || `Theme ${Object.keys(presets).length + 1}`;

    const existingEntry = Object.entries(presets).find(
      ([, p]) => (p.name || "").toLowerCase() === name.toLowerCase()
    );
    const id = existingEntry ? existingEntry[0] : `s_${Date.now().toString(36)}`;

    presets[id] = {
      name,
      style: foundry.utils.deepClone(this.data.style)
    };

    await game.settings.set(MODULE_ID, "customStylePresets", presets);
    invalidatePresetCaches();
    if (saveRow) saveRow.classList.remove("is-open");
    if (nameInput) nameInput.value = "";
    this._renderPresetsBar(root);
    ui.notifications.info(t("MOONLYRICS.Notifications.SavedTheme", { name }));
  }

  _readBuilderValues(root) {
    const get = k => root.querySelector(`[data-cb="${k}"]`)?.value;
    return {
      name: (get("name") || t("MOONLYRICS.Editor.AnimPresetDefaultName")).trim(),
      mode: get("mode") || "ltr",
      easing: get("easing") || "ease-out",
      fromX: parseFloat(get("fromX")) || 0,
      fromY: parseFloat(get("fromY")) || 0,
      fromScale: parseFloat(get("fromScale")) || 1,
      fromRotate: parseFloat(get("fromRotate")) || 0,
      fromBlur: Math.max(0, parseFloat(get("fromBlur")) || 0),
      fromOpacity: Math.max(0, Math.min(1, parseFloat(get("fromOpacity")) || 0)),
      duration: Math.max(0.05, parseFloat(get("duration")) || 0.35),
      charDelay: Math.max(0, parseFloat(get("charDelay")) || 26),
      idleEffect: get("idleEffect") || "none"
    };
  }

  _populateBuilder(root, cfg) {
    const merged = foundry.utils.mergeObject(foundry.utils.deepClone(DEFAULT_CUSTOM_ANIM), cfg ?? {});
    for (const [k, v] of Object.entries(merged)) {
      const el = root.querySelector(`[data-cb="${k}"]`);
      if (el) el.value = v;
    }
  }

  _refreshAnimSelects(root) {
    const select = root.querySelector('[data-role="anim-select"]');
    const l2Select = root.querySelector('[data-role="layer2-anim-select"]');
    const delBtn = root.querySelector('[data-action="delete-anim-preset"]');
    if (select) {
      select.innerHTML = this._buildAnimationOptionsHTML(this.data.style.animation);
      select.value = this.data.style.animation;
    }
    if (l2Select) {
      l2Select.innerHTML = this._buildAnimationOptionsHTML(this.data.style.layer2Animation || "", true);
      l2Select.value = this.data.style.layer2Animation || "";
    }
    if (delBtn) {
      delBtn.style.display = String(this.data.style.animation || "").startsWith("custom:") ? "inline-flex" : "none";
    }
  }

  _syncStyleInputs(root) {
    const s = this.data.style;
    const fontSelect = root.querySelector('[data-role="font-select"]');
    const fontCustom = root.querySelector('[data-role="font-custom"]');
    const hasOpt = [...fontSelect.options].some(o => o.value === s.font);
    if (hasOpt) {
      fontSelect.value = s.font;
      fontCustom.style.display = "none";
    } else {
      fontSelect.value = "__custom__";
      fontCustom.style.display = "block";
    }
    fontCustom.value = s.font;

    this._refreshAnimSelects(root);

    root.querySelectorAll("[data-style]").forEach(el => {
      const key = el.dataset.style;
      if (el.type === "checkbox") el.checked = Boolean(s[key]);
      else el.value = s[key] ?? "";
    });

    this._syncSlantSubControls(root, "");
    this._syncSlantSubControls(root, "layer2");

    const sizeBadge = root.querySelector('[data-val="size"]');
    if (sizeBadge) sizeBadge.textContent = s.size;
    const opBadge = root.querySelector('[data-val="backdropOpacityPct"]');
    if (opBadge) opBadge.textContent = `${Math.round((s.backdropOpacity ?? 0.78) * 100)}%`;
    const l2Badge = root.querySelector('[data-val="layer2SizeScalePct"]');
    if (l2Badge) l2Badge.textContent = `${Math.round((s.layer2SizeScale ?? 0.85) * 100)}%`;
    const posOffBadge = root.querySelector('[data-val="positionOffsetLabel"]');
    if (posOffBadge) posOffBadge.textContent = formatUnit(s.positionOffset, "vh");
    const posOffXBadge = root.querySelector('[data-val="positionOffsetXLabel"]');
    if (posOffXBadge) posOffXBadge.textContent = formatUnit(s.positionOffsetX, "vw");
    const l2OffBadge = root.querySelector('[data-val="layer2PositionOffsetLabel"]');
    if (l2OffBadge) l2OffBadge.textContent = formatUnit(s.layer2PositionOffset, "vh");
    const l2OffXBadge = root.querySelector('[data-val="layer2PositionOffsetXLabel"]');
    if (l2OffXBadge) l2OffXBadge.textContent = formatUnit(s.layer2PositionOffsetX, "vw");
  }

  _bindEvents(root) {
    root.querySelectorAll(".ml-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.activeTab = btn.dataset.tab;
        root.querySelectorAll(".ml-tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === this.activeTab));
        root.querySelectorAll(".ml-tab-panel").forEach(p => p.classList.toggle("active", p.dataset.panel === this.activeTab));
        if (this.activeTab === "style") this._updatePreview(root);
        if (this.activeTab === "import") {
          root.querySelector('[data-role="lrc-area"]').value = exportLRC(this.data.lines);
        }
      });
    });

    root.querySelector('[data-bind="enabled"]').addEventListener("change", e => {
      this.data.enabled = e.target.checked;
    });
    root.querySelector('[data-bind="loopLyrics"]').addEventListener("change", e => {
      this.data.loopLyrics = e.target.checked;
    });
    root.querySelector('[data-bind="bindToCanvas"]').addEventListener("change", e => {
      this.data.bindToCanvas = e.target.checked;
      this._syncGuides();
    });
    root.querySelector('[data-bind="offset"]').addEventListener("input", e => {
      this.data.offset = parseFloat(e.target.value) || 0;
    });

    root.querySelectorAll("[data-preview-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.previewMode = btn.dataset.previewMode;
        root.querySelectorAll("[data-preview-mode]").forEach(b =>
          b.classList.toggle("is-active", b.dataset.previewMode === this.previewMode)
        );
        this._updatePreview(root);
      });
    });

    root.querySelector('[data-action="test-on-screen"]').addEventListener("click", () => {
      const api = globalThis.MoonLyrics;
      if (!api) return;
      const { sample1, sample2 } = this._getPreviewSamples(root);
      const show1 = this.previewMode === "1" || this.previewMode === "both";
      const show2 = this.previewMode === "2" || this.previewMode === "both";
      const bindToCanvas = Boolean(this.data.bindToCanvas);

      if (show1) {
        api.show(sample1, {
          ...resolveLineStyle(this.data.style, { layer: 1 }),
          layer: 1,
          duration: 3,
          bindToCanvas,
          local: true
        });
      } else {
        api.hide(1, { local: true });
      }
      if (show2) {
        api.show(sample2, {
          ...resolveLineStyle(this.data.style, { layer: 2 }),
          layer: 2,
          duration: 3,
          bindToCanvas,
          local: true
        });
      } else {
        api.hide(2, { local: true });
      }
    });

    root.querySelectorAll("[data-reset-offset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.resetOffset;
        this.data.style[key] = 0;
        this._syncStyleInputs(root);
        this._updatePreview(root);
        this._syncGuides();
      });
    });

    root.querySelector('[data-action="confirm-style-preset-save"]').addEventListener("click", () => {
      this._saveCurrentStylePreset(root);
    });
    root.querySelector('[data-action="cancel-style-preset-save"]').addEventListener("click", () => {
      root.querySelector('[data-role="preset-save-row"]')?.classList.remove("is-open");
    });
    root.querySelector('[data-role="style-preset-name"]').addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        this._saveCurrentStylePreset(root);
      } else if (e.key === "Escape") {
        root.querySelector('[data-role="preset-save-row"]')?.classList.remove("is-open");
      }
    });

    const fontSelect = root.querySelector('[data-role="font-select"]');
    const fontCustom = root.querySelector('[data-role="font-custom"]');
    fontSelect.addEventListener("change", () => {
      if (fontSelect.value === "__custom__") {
        fontCustom.style.display = "block";
        fontCustom.focus();
      } else {
        fontCustom.style.display = "none";
        this.data.style.font = fontSelect.value;
        fontCustom.value = fontSelect.value;
        this._updatePreview(root);
      }
    });
    fontCustom.addEventListener("input", () => {
      this.data.style.font = fontCustom.value.trim() || DEFAULT_CONFIG.style.font;
      this._updatePreview(root);
    });

    const builderEl = root.querySelector('[data-role="anim-builder"]');

    root.querySelector('[data-action="open-anim-builder"]').addEventListener("click", () => {
      this._builderOpen = !this._builderOpen;
      builderEl.classList.toggle("is-open", this._builderOpen);
      if (this._builderOpen) {
        if (String(this.data.style.animation || "").startsWith("custom:")) {
          const id = this.data.style.animation.slice("custom:".length);
          this._editingPresetId = id;
          const preset = getCustomAnimPresets()[id] ?? this.data.style.customAnim;
          this._populateBuilder(root, preset);
        } else {
          this._editingPresetId = null;
          this._populateBuilder(root, {
            ...DEFAULT_CUSTOM_ANIM,
            name: `${t("MOONLYRICS.Editor.AnimPresetDefaultName")} ${Object.keys(getCustomAnimPresets()).length + 1}`
          });
        }
      }
    });

    root.querySelector('[data-action="close-anim-builder"]').addEventListener("click", () => {
      this._builderOpen = false;
      builderEl.classList.remove("is-open");
    });

    builderEl.querySelectorAll("[data-cb]").forEach(el => {
      const ev = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(ev, () => {
        const cfg = this._readBuilderValues(root);
        const tempStyle = {
          ...this.data.style,
          animation: "custom:__preview__",
          animDuration: cfg.duration,
          idleEffect: cfg.idleEffect,
          customAnim: cfg
        };
        this._updatePreview(root, tempStyle);
      });
    });

    root.querySelector('[data-action="save-anim-preset"]').addEventListener("click", async () => {
      const cfg = this._readBuilderValues(root);
      const presets = getCustomAnimPresets();
      const id = this._editingPresetId && presets[this._editingPresetId]?.name === cfg.name
        ? this._editingPresetId
        : `p_${Date.now().toString(36)}`;

      presets[id] = cfg;
      await game.settings.set(MODULE_ID, "customAnimPresets", presets);
      invalidatePresetCaches();

      this.data.style.animation = `custom:${id}`;
      this.data.style.customAnim = cfg;
      this.data.style.animDuration = cfg.duration;
      this.data.style.idleEffect = cfg.idleEffect;

      this._editingPresetId = id;
      this._builderOpen = false;
      builderEl.classList.remove("is-open");

      this._syncStyleInputs(root);
      this._updatePreview(root);
      ui.notifications.info(t("MOONLYRICS.Notifications.SavedAnim", { name: cfg.name }));
    });

    root.querySelector('[data-action="delete-anim-preset"]').addEventListener("click", async () => {
      const cur = String(this.data.style.animation || "");
      if (!cur.startsWith("custom:")) return;
      const id = cur.slice("custom:".length);
      const presets = getCustomAnimPresets();
      const name = presets[id]?.name || id;
      delete presets[id];
      await game.settings.set(MODULE_ID, "customAnimPresets", presets);
      invalidatePresetCaches();

      this.data.style.animation = "ltr-reveal-shake";
      this.data.style.customAnim = null;
      this._editingPresetId = null;
      this._syncStyleInputs(root);
      this._updatePreview(root);
      ui.notifications.info(t("MOONLYRICS.Notifications.DeletedAnim", { name }));
    });

    const NUMERIC_STYLE_KEYS = new Set([
      "size", "strokeWidth", "glowSize", "animDuration", "spacing",
      "backdropOpacity", "layer2SizeScale",
      "positionOffset", "positionOffsetX", "layer2PositionOffset", "layer2PositionOffsetX",
      "randomSpreadX", "randomSpreadY", "layer2RandomSpreadX", "layer2RandomSpreadY",
      "trembleIntensity", "trembleAmplitude", "trembleTiming",
      "angledBaselineAngle", "angledBaselineRangeMin", "angledBaselineRangeMax",
      "layer2AngledBaselineAngle", "layer2AngledBaselineRangeMin", "layer2AngledBaselineRangeMax"
    ]);

    root.querySelectorAll("[data-style]").forEach(input => {
      const ev = input.type === "checkbox" || input.tagName === "SELECT" ? "change" : "input";
      input.addEventListener(ev, e => {
        const key = e.target.dataset.style;
        let val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
        if (NUMERIC_STYLE_KEYS.has(key)) {
          val = parseFloat(val);
          if (!Number.isFinite(val)) val = 0;
        }
        this.data.style[key] = val;

        // Синхронизируем парные ползунок + числовое поле для одного ключа
        root.querySelectorAll(`[data-style="${key}"]`).forEach(peer => {
          if (peer !== e.target && peer.type !== "checkbox") peer.value = val;
        });

        if (key === "angledBaselineMode") {
          this.data.style.angledBaseline = val !== "off";
          this._syncSlantSubControls(root, "");
        } else if (key === "layer2AngledBaselineMode") {
          this._syncSlantSubControls(root, "layer2");
        }

        if (key === "animation") {
          const delBtn = root.querySelector('[data-action="delete-anim-preset"]');
          if (String(val).startsWith("custom:")) {
            const id = String(val).slice("custom:".length);
            const preset = getCustomAnimPresets()[id];
            if (preset) {
              this.data.style.customAnim = foundry.utils.deepClone(preset);
              this.data.style.animDuration = preset.duration;
              this.data.style.idleEffect = preset.idleEffect;
              this._syncStyleInputs(root);
            }
            if (delBtn) delBtn.style.display = "inline-flex";
          } else {
            this.data.style.customAnim = null;
            if (delBtn) delBtn.style.display = "none";
          }
        }

        const valBadge = root.querySelector(`[data-val="${key}"]`);
        if (valBadge) valBadge.textContent = val;
        if (key === "backdropOpacity") {
          const opBadge = root.querySelector('[data-val="backdropOpacityPct"]');
          if (opBadge) opBadge.textContent = `${Math.round(val * 100)}%`;
        }
        if (key === "layer2SizeScale") {
          const l2Badge = root.querySelector('[data-val="layer2SizeScalePct"]');
          if (l2Badge) l2Badge.textContent = `${Math.round(val * 100)}%`;
        }
        if (key === "positionOffset") {
          const badge = root.querySelector('[data-val="positionOffsetLabel"]');
          if (badge) badge.textContent = formatUnit(val, "vh");
        }
        if (key === "positionOffsetX") {
          const badge = root.querySelector('[data-val="positionOffsetXLabel"]');
          if (badge) badge.textContent = formatUnit(val, "vw");
        }
        if (key === "layer2PositionOffset") {
          const badge = root.querySelector('[data-val="layer2PositionOffsetLabel"]');
          if (badge) badge.textContent = formatUnit(val, "vh");
        }
        if (key === "layer2PositionOffsetX") {
          const badge = root.querySelector('[data-val="layer2PositionOffsetXLabel"]');
          if (badge) badge.textContent = formatUnit(val, "vw");
        }

        this._updatePreview(root);
        this._syncGuides();
      });
    });

    root.querySelector('[data-role="preview-input"]').addEventListener("input", () => this._updatePreview(root));
    root.querySelector('[data-action="replay-preview"]').addEventListener("click", () => this._updatePreview(root));

    root.querySelector('[data-action="add-line"]').addEventListener("click", () => {
      const time = this._audio ? Number(this._audio.currentTime.toFixed(2)) : 0;
      this.data.lines.push(normalizeLine({ time, text: "", layer: 1 }));
      this._renderLinesTable(root);
    });

    root.querySelector('[data-action="add-pause"]').addEventListener("click", () => {
      const time = this._audio ? Number(this._audio.currentTime.toFixed(2)) : 0;
      this.data.lines.push(normalizeLine({ time, text: "", layer: 1 }));
      this.data.lines.sort((a, b) => a.time - b.time);
      this._renderLinesTable(root);
    });

    root.querySelector('[data-action="sort-lines"]').addEventListener("click", () => {
      this._expandedLineIndex = null;
      this.data.lines.sort((a, b) => a.time - b.time);
      this._renderLinesTable(root);
    });

    root.querySelector('[data-action="toggle-record"]').addEventListener("click", e => {
      this.isRecording = !this.isRecording;
      e.currentTarget.classList.toggle("recording", this.isRecording);
      e.currentTarget.innerHTML = this.isRecording
        ? `<i class="fa-solid fa-stop"></i> ${escapeAttr(t("MOONLYRICS.Editor.RecordStop"))}`
        : `<i class="fa-solid fa-circle"></i> ${escapeAttr(t("MOONLYRICS.Editor.RecordStart"))}`;
      if (this.isRecording && this._audio) {
        if (this.recordIndex >= this.data.lines.length) this.recordIndex = 0;
        this._audio.play().catch(() => {});
      }
      this._highlightRecordRow(root);
    });

    root.querySelector('[data-action="rewind-step"]').addEventListener("click", () => {
      if (this._audio) this._audio.currentTime = Math.max(0, this._audio.currentTime - 3);
      if (this.recordIndex > 0) this.recordIndex--;
      this._highlightRecordRow(root);
    });

    root.querySelector('[data-action="import-lrc"]').addEventListener("click", () => {
      const raw = root.querySelector('[data-role="lrc-area"]').value;
      this.data.lines = parseLRC(raw);
      this.recordIndex = 0;
      this._expandedLineIndex = null;
      this._renderLinesTable(root);
      ui.notifications.info(t("MOONLYRICS.Notifications.LoadedLines", { count: this.data.lines.length }));
      root.querySelector('[data-tab="timings"]').click();
    });

    root.querySelector('[data-action="export-lrc"]').addEventListener("click", () => {
      root.querySelector('[data-role="lrc-area"]').value = exportLRC(this.data.lines);
    });

    root.querySelector('[data-action="clear-all"]').addEventListener("click", async () => {
      if (!this.data.lines.length) return;
      const confirmed = await confirmAction(
        t("MOONLYRICS.Editor.ClearTimingsTitle"),
        t("MOONLYRICS.Editor.ClearTimingsConfirm")
      );
      if (!confirmed) return;
      this.data.lines = [];
      this.recordIndex = 0;
      this._expandedLineIndex = null;
      this._renderLinesTable(root);
    });

    root.querySelector('[data-action="reset-style"]').addEventListener("click", async () => {
      const confirmed = await confirmAction(
        t("MOONLYRICS.Editor.ResetStyleTitle"),
        t("MOONLYRICS.Editor.ResetStyleConfirm")
      );
      if (!confirmed) return;
      this.data.style = foundry.utils.deepClone(DEFAULT_CONFIG.style);
      this.data.offset = 0;
      const offsetInput = root.querySelector('[data-bind="offset"]');
      if (offsetInput) offsetInput.value = 0;
      this._syncStyleInputs(root);
      this._updatePreview(root);
      this._syncGuides();
      ui.notifications.info(t("MOONLYRICS.Notifications.StyleReset"));
    });

    root.querySelector('[data-action="save"]').addEventListener("click", async () => {
      this.data.lines.sort((a, b) => a.time - b.time);
      this._expandedLineIndex = null;
      await this.soundDoc.setFlag(MODULE_ID, "data", foundry.utils.deepClone(this.data));
      ui.notifications.info(t("MOONLYRICS.Notifications.SavedTrack", { name: this.soundDoc.name }));
      this._renderLinesTable(root);
      ui.playlists?.render();
    });
  }

  _handleKeyDown(e) {
    if (!this.isRecording || this.activeTab !== "timings") return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.code === "Space") {
      e.preventDefault();
      if (!this._audio) return;
      const now = Number(this._audio.currentTime.toFixed(2));
      if (!this.data.lines[this.recordIndex]) {
        this.data.lines.push(normalizeLine({ time: now, text: "", layer: 1 }));
      } else {
        this.data.lines[this.recordIndex].time = now;
      }
      this.recordIndex++;
      this._renderLinesTable(this.element);
    } else if (e.code === "KeyX") {
      e.preventDefault();
      if (!this._audio) return;
      const now = Number(this._audio.currentTime.toFixed(2));
      const prevLayer = this.data.lines[this.recordIndex - 1]?.layer ?? 1;
      this.data.lines.splice(this.recordIndex, 0, normalizeLine({ time: now, text: "", layer: prevLayer }));
      this.recordIndex++;
      this._renderLinesTable(this.element);
    }
  }

  _renderLinesTable(root) {
    const tbody = root.querySelector('[data-role="lines-body"]');
    const countEl = root.querySelector('[data-role="line-count"]');
    if (countEl) countEl.textContent = this.data.lines.length;
    tbody.innerHTML = "";

    this.data.lines.forEach((line, idx) => {
      const tr = document.createElement("tr");
      tr.dataset.index = idx;
      if (this.isRecording && idx === this.recordIndex) tr.classList.add("is-record-target");

      const layer = Number(line.layer) === 2 ? 2 : 1;
      const defaultLayerColor = layer === 2 ? (this.data.style.layer2Color || "#9fd3ff") : this.data.style.color;
      const hasOv = hasLineOverrides(line);
      const isExpanded = this._expandedLineIndex === idx;

      tr.innerHTML = `
        <td style="color:#8a8a8e;cursor:pointer;font-family:Consolas,monospace;" title="${escapeAttr(t("MOONLYRICS.Editor.ColNumTitle"))}">${idx + 1}</td>
        <td>
          <button type="button" class="ml-btn ml-layer-pill ${layer === 2 ? "layer-2" : ""}" data-row="toggle-layer" title="${escapeAttr(t("MOONLYRICS.Editor.ColLayerTitle"))}">L${layer}</button>
        </td>
        <td><input type="text" data-field="time" value="${formatTime(line.time)}"/></td>
        <td><input type="text" data-field="text" value="${escapeAttr(line.text ?? "")}" placeholder="${escapeAttr(t("MOONLYRICS.Editor.TextPlaceholder"))}"/></td>
        <td>
          <div style="display:flex;align-items:center;gap:2px;">
            <input type="color" data-field="color" value="${line.color || defaultLayerColor}" style="width:28px;height:24px;padding:0;border:1px solid #35353a;background:none;cursor:pointer;" title="${escapeAttr(t("MOONLYRICS.Editor.ColColorTitle"))}"/>
            ${line.color ? `<button type="button" class="ml-btn" data-row="reset-color" style="padding:1px 5px;font-size:11px;" title="${escapeAttr(t("MOONLYRICS.Editor.ResetColor"))}">×</button>` : ""}
          </div>
        </td>
        <td>
          <div style="display:flex;gap:3px;">
            <button type="button" class="ml-btn" data-row="jump" title="${escapeAttr(t("MOONLYRICS.Editor.JumpToLine"))}"><i class="fa-solid fa-play"></i></button>
            <button type="button" class="ml-btn" data-row="stamp" title="${escapeAttr(t("MOONLYRICS.Editor.StampTime"))}"><i class="fa-solid fa-clock"></i></button>
            <button type="button" class="ml-btn ${hasOv || isExpanded ? "is-active" : ""}" data-row="overrides" title="${escapeAttr(t("MOONLYRICS.Editor.LineSettings"))}"><i class="fa-solid fa-sliders"></i></button>
            <button type="button" class="ml-btn" data-row="delete" title="${escapeAttr(t("MOONLYRICS.Editor.DeleteLine"))}"><i class="fa-solid fa-trash"></i></button>
          </div>
        </td>
      `;

      tr.firstElementChild.addEventListener("click", () => {
        this.recordIndex = idx;
        this._highlightRecordRow(root);
      });

      tr.querySelector('[data-row="toggle-layer"]').addEventListener("click", () => {
        line.layer = layer === 1 ? 2 : 1;
        this._renderLinesTable(root);
      });

      tr.querySelector('[data-field="time"]').addEventListener("change", e => {
        line.time = parseTime(e.target.value);
        e.target.value = formatTime(line.time);
      });

      tr.querySelector('[data-field="text"]').addEventListener("input", e => {
        line.text = e.target.value;
      });

      tr.querySelector('[data-field="color"]').addEventListener("change", e => {
        line.color = e.target.value;
        this._renderLinesTable(root);
      });

      tr.querySelector('[data-row="reset-color"]')?.addEventListener("click", () => {
        line.color = "";
        this._renderLinesTable(root);
      });

      tr.querySelector('[data-row="jump"]').addEventListener("click", () => {
        if (!this._audio) return;
        this._audio.currentTime = line.time;
        this._audio.play().catch(() => {});
      });

      tr.querySelector('[data-row="stamp"]').addEventListener("click", () => {
        if (!this._audio) return;
        line.time = Number(this._audio.currentTime.toFixed(2));
        this._renderLinesTable(root);
      });

      tr.querySelector('[data-row="overrides"]').addEventListener("click", () => {
        this._expandedLineIndex = this._expandedLineIndex === idx ? null : idx;
        this._renderLinesTable(root);
      });

      tr.querySelector('[data-row="delete"]').addEventListener("click", () => {
        this.data.lines.splice(idx, 1);
        if (this._expandedLineIndex === idx) this._expandedLineIndex = null;
        else if (this._expandedLineIndex > idx) this._expandedLineIndex--;
        this._renderLinesTable(root);
      });

      tbody.appendChild(tr);

      if (isExpanded) {
        const ov = line.overrides ?? (line.overrides = {});
        const ovTr = document.createElement("tr");
        ovTr.className = "ml-override-row";
        const { html: ovFontHtml } = this._buildFontOptionsHTML(ov.font || "", true);
        const ovPosOffsetVal =
          ov.positionOffset !== undefined && ov.positionOffset !== null && ov.positionOffset !== ""
            ? escapeAttr(ov.positionOffset)
            : "";
        const ovPosOffsetXVal =
          ov.positionOffsetX !== undefined && ov.positionOffsetX !== null && ov.positionOffsetX !== ""
            ? escapeAttr(ov.positionOffsetX)
            : "";
        const ovAngleVal =
          ov.angledBaselineAngle !== undefined && ov.angledBaselineAngle !== null && ov.angledBaselineAngle !== ""
            ? escapeAttr(ov.angledBaselineAngle)
            : "";
        const ovRMinVal =
          ov.angledBaselineRangeMin !== undefined && ov.angledBaselineRangeMin !== null && ov.angledBaselineRangeMin !== ""
            ? escapeAttr(ov.angledBaselineRangeMin)
            : "";
        const ovRMaxVal =
          ov.angledBaselineRangeMax !== undefined && ov.angledBaselineRangeMax !== null && ov.angledBaselineRangeMax !== ""
            ? escapeAttr(ov.angledBaselineRangeMax)
            : "";
        const slantVal = ov.angledBaseline === "on" ? "small-random" : (ov.angledBaseline || "inherit");

        ovTr.innerHTML = `
          <td colspan="6">
            <div class="ml-override-head">
              <span>${escapeAttr(t("MOONLYRICS.Editor.LineOverridesTitle", { num: idx + 1 }))}</span>
              <button type="button" class="ml-btn" data-ov-action="reset">${escapeAttr(t("MOONLYRICS.Editor.ResetOverrides"))}</button>
            </div>
            <div class="ml-override-grid">
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.FieldPosition"))}</label>
                <select data-ov="position">${this._buildPositionOptionsHTML(ov.position || "", true)}</select>
              </div>
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.OverridePosOffset"))}</label>
                <input type="number" min="-45" max="45" step="1" data-ov="positionOffset" value="${ovPosOffsetVal}" placeholder="${escapeAttr(t("MOONLYRICS.Editor.OverrideSizePlaceholder"))}"/>
              </div>
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.OverridePosOffsetX"))}</label>
                <input type="number" min="-45" max="45" step="1" data-ov="positionOffsetX" value="${ovPosOffsetXVal}" placeholder="${escapeAttr(t("MOONLYRICS.Editor.OverrideSizePlaceholder"))}"/>
              </div>
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.FieldFontSize"))}</label>
                <input type="number" min="14" max="120" step="1" data-ov="size" value="${ov.size ? escapeAttr(ov.size) : ""}" placeholder="${escapeAttr(t("MOONLYRICS.Editor.OverrideSizePlaceholder"))}"/>
              </div>

              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantLabel"))}</label>
                <select data-ov="angledBaseline">
                  <option value="inherit" ${slantVal === "inherit" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.InheritDefault"))}</option>
                  <option value="small-random" ${slantVal === "small-random" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantSmallRandom"))}</option>
                  <option value="range-random" ${slantVal === "range-random" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantRangeRandom"))}</option>
                  <option value="up" ${slantVal === "up" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantUp"))}</option>
                  <option value="down" ${slantVal === "down" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantDown"))}</option>
                  <option value="custom" ${slantVal === "custom" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantCustom"))}</option>
                  <option value="off" ${slantVal === "off" ? "selected" : ""}>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantOff"))}</option>
                </select>
              </div>
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantAngle"))}</label>
                <input type="number" min="-90" max="90" step="0.5" data-ov="angledBaselineAngle" value="${ovAngleVal}" placeholder="${escapeAttr(t("MOONLYRICS.Editor.OverrideSizePlaceholder"))}"/>
              </div>
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantRangeMin"))}</label>
                <input type="number" min="-90" max="90" step="1" data-ov="angledBaselineRangeMin" value="${ovRMinVal}" placeholder="-15"/>
              </div>
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.OverrideSlantRangeMax"))}</label>
                <input type="number" min="-90" max="90" step="1" data-ov="angledBaselineRangeMax" value="${ovRMaxVal}" placeholder="+15"/>
              </div>

              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.FieldAnimation"))}</label>
                <select data-ov="animation">${this._buildAnimationOptionsHTML(ov.animation || "", true)}</select>
              </div>
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.FieldIdleEffect"))}</label>
                <select data-ov="idleEffect">${this._buildIdleOptionsHTML(ov.idleEffect || "", true)}</select>
              </div>
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.FieldFont"))}</label>
                <select data-ov="font">${ovFontHtml}</select>
              </div>
              <div class="ml-field">
                <label>${escapeAttr(t("MOONLYRICS.Editor.FieldGoogleFont"))}</label>
                <input type="text" data-ov="googleFont" value="${escapeAttr(ov.googleFont || "")}" placeholder="${escapeAttr(t("MOONLYRICS.Editor.OverrideGoogleFontPlaceholder"))}"/>
              </div>

              <div class="ml-field" style="grid-column: span 4;">
                <label>${escapeAttr(t("MOONLYRICS.Editor.FieldBackdropType"))}</label>
                <select data-ov="backdropType">${this._buildBackdropOptionsHTML(ov.backdropType || "", true)}</select>
              </div>
            </div>
          </td>
        `;

        const OV_NUM_KEYS = new Set([
          "positionOffset", "positionOffsetX",
          "angledBaselineAngle", "angledBaselineRangeMin", "angledBaselineRangeMax"
        ]);

        ovTr.querySelectorAll("[data-ov]").forEach(el => {
          const ev = el.tagName === "SELECT" ? "change" : "input";
          el.addEventListener(ev, e => {
            const key = e.target.dataset.ov;
            const raw = e.target.value;
            if (key === "size") {
              const num = parseFloat(raw);
              line.overrides.size = Number.isFinite(num) && num > 0 ? num : null;
            } else if (OV_NUM_KEYS.has(key)) {
              if (raw === "") {
                line.overrides[key] = null;
              } else {
                const num = parseFloat(raw);
                line.overrides[key] = Number.isFinite(num) ? num : null;
              }
            } else if (key === "angledBaseline") {
              line.overrides.angledBaseline = raw === "inherit" ? "" : raw;
            } else {
              line.overrides[key] = raw;
            }
          });
        });

        ovTr.querySelector('[data-ov-action="reset"]').addEventListener("click", () => {
          line.overrides = {};
          this._renderLinesTable(root);
        });

        tbody.appendChild(ovTr);
      }
    });

    this._highlightRecordRow(root);
  }

  _highlightRecordRow(root) {
    const rows = root.querySelectorAll('[data-role="lines-body"] tr[data-index]');
    rows.forEach(tr => {
      const i = Number(tr.dataset.index);
      const isTarget = this.isRecording && i === this.recordIndex;
      tr.classList.toggle("is-record-target", isTarget);
      if (isTarget) tr.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  _updatePreview(root, overrideStyle = null) {
    const box1 = root.querySelector('[data-role="preview-box-1"]');
    const box2 = root.querySelector('[data-role="preview-box-2"]');
    if (!box1 || !box2) return;

    this._previewSeed += 17;
    const { sample1, sample2 } = this._getPreviewSamples(root);
    const baseStyle = overrideStyle ?? this.data.style;
    const show1 = this.previewMode === "1" || this.previewMode === "both";
    const show2 = this.previewMode === "2" || this.previewMode === "both";
    const previewOpts = { forceFullQuality: true, skipScreenOffsets: true };

    box1.classList.toggle("is-hidden", !show1);
    box2.classList.toggle("is-hidden", !show2);

    if (show1) {
      applyTextElement(box1, sample1, resolveLineStyle(baseStyle, { layer: 1 }), "", this._previewSeed, previewOpts);
    } else {
      box1.innerHTML = "";
    }

    if (show2) {
      applyTextElement(box2, sample2, resolveLineStyle(baseStyle, { layer: 2 }), "", this._previewSeed + 50, previewOpts);
    } else {
      box2.innerHTML = "";
    }
  }
}
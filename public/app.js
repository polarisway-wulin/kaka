import { stepOverlayMarkup, clickEffectMarkup } from './overlay-template.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const STORAGE_KEY = 'multikee-tutorial-studio-project-v1';
const PROJECT_INDEX_KEY = 'multikee-tutorial-studio-project-index-v1';
const ACTIVE_PROJECT_KEY = 'multikee-tutorial-studio-active-project-v1';
const LOCAL_EDITOR_SESSION_KEY = 'multikee-tutorial-studio-editor-active-v1';
const PROJECT_LIBRARY_VIEW_KEY = 'multikee-tutorial-studio-project-library-view-v1';
const PROJECT_LIBRARY_TIME_KEY = 'multikee-tutorial-studio-project-library-time-v1';
const EXPORT_HISTORY_KEY = 'multikee-tutorial-studio-export-history-v1';
const EXPORT_DIRECTORY_KEY = 'multikee-tutorial-studio-export-directory-v1';
const PROJECT_SNAPSHOT_PREFIX = 'multikee-tutorial-studio-project-v1:';
const TYPOGRAPHY_KEY = 'multikee-tutorial-studio-typography-v1';
const MASK_RADIUS_DEFAULT_KEY = 'multikee-tutorial-studio-mask-radius-default-v1';
const CARD_WIDTH_DEFAULT_KEY = 'multikee-tutorial-studio-card-width-default-v1';
const INTRO_TEXT_SIZE_DEFAULT_KEY = 'multikee-tutorial-studio-intro-text-size-default-v1';
const INTRO_TEXT_STYLE_DEFAULT_KEY = 'multikee-tutorial-studio-intro-text-style-default-v1';
const INSPECTOR_TAB_ORDER_KEY = 'multikee-tutorial-studio-inspector-tab-order-v1';
const MASK_OPACITY_DEFAULT_KEY = 'multikee-tutorial-studio-mask-opacity-default-v1';
const ACCESS_TOKEN_KEY = 'kaka-access-token-v1';
const VIDEO_CACHE_DB_NAME = 'multikee-tutorial-video-cache-v1';
const STILL_IMAGE_DB_NAME = 'multikee-tutorial-still-image-cache-v1';
const VOICE_ASSET_DB_NAME = 'multikee-tutorial-voice-asset-cache-v1';
const VIDEO_CACHE_STORE = 'clips';
const STILL_IMAGE_CACHE_STORE = 'still-images';
const STILL_IMAGE_STORE = 'images';
const VOICE_ASSET_STORE = 'voice-assets';
const PROJECT_STORE = 'projects';
const PROJECT_ASSET_STORE = 'project-assets';
const VIDEO_TEXT_STYLE_DEFAULT_KEY = 'multikee-tutorial-studio-video-text-style-default-v1';
const STILL_IMAGE_DEFAULTS_KEY = 'multikee-tutorial-still-image-defaults-v1';
const PROJECT_STATUS_OPTIONS = [['completed', '已完成'], ['editing', '剪辑中'], ['pending', '待剪辑']];
const EXPORT_STATUS_OPTIONS = { success: '成功', failure: '失败', cancelled: '已取消' };
const API_BASE_URL = String(window.APP_CONFIG?.apiBaseUrl || '').replace(/\/+$/, '');
const DEFAULT_TYPOGRAPHY = { fontFamily: 'PingFang SC', titleSize: 23, descriptionSize: 16 };
const LIGHTER_BACKGROUND_PRESETS = new Map([
  ['#f1f2f5', '#fafafa'], ['#e8f4ff', '#f5faff'], ['#eaf5ef', '#f5fbf7'], ['#f0edff', '#faf8ff'],
]);
const FONT_CHOICES = new Map([['PingFang SC', '苹方'], ['Heiti SC', '黑体'], ['Songti SC', '宋体'], ['Microsoft YaHei', '微软雅黑'], ['Arial', 'Arial']]);
const INTRO_FONT_CHOICES = [
  ['PingFang SC, Microsoft YaHei, sans-serif', '苹方'],
  ['Songti SC, SimSun, serif', '宋体'],
  ['Heiti SC, SimHei, sans-serif', '黑体'],
  ['Microsoft YaHei, sans-serif', '微软雅黑'],
  ['KaiTi, STKaiti, serif', '楷体'],
  ['FangSong, STFangsong, serif', '仿宋'],
  ['Arial, sans-serif', 'Arial'],
];
const DEFAULT_INTRO_FONT = INTRO_FONT_CHOICES[0][0];
const DEFAULT_INTRO_CONTENT_FONT = INTRO_FONT_CHOICES[1][0];
const INTRO_CONTENT_FONT_VERSION = 1;
const DEFAULT_INTRO_DURATION_SEC = 3.3;

function readIntroTextSizeDefault() {
  try { return clamp(localStorage.getItem(INTRO_TEXT_SIZE_DEFAULT_KEY) ?? 72, 12, 160); }
  catch { return 72; }
}

function normalizeIntroFontFamily(value) {
  return INTRO_FONT_CHOICES.some(([family]) => family === value) ? value : DEFAULT_INTRO_FONT;
}

function normalizeIntroContentFont(value, version) {
  const family = normalizeIntroFontFamily(value ?? DEFAULT_INTRO_CONTENT_FONT);
  return Number(version) >= INTRO_CONTENT_FONT_VERSION || family !== DEFAULT_INTRO_FONT ? family : DEFAULT_INTRO_CONTENT_FONT;
}

function normalizeIntroTitleColorRanges(raw, text) {
  const length = String(text || '').length;
  return (Array.isArray(raw) ? raw : []).map(range => ({
    start: clamp(Math.floor(Number(range.start) || 0), 0, length),
    end: clamp(Math.floor(Number(range.end) || 0), 0, length),
    color: /^#[0-9a-fA-F]{6}$/.test(range.color || '') ? range.color : '',
  })).filter(range => range.end > range.start && range.color).sort((a, b) => a.start - b.start)
    .reduce((merged, range) => {
      const previous = merged.at(-1);
      if (previous && range.start < previous.end) range.start = previous.end;
      if (range.end <= range.start) return merged;
      if (previous && range.start === previous.end && range.color === previous.color) previous.end = range.end;
      else merged.push(range);
      return merged;
    }, []);
}

function updateIntroTitleColorRangesAfterEdit(oldText, newText, ranges) {
  let prefix = 0;
  while (prefix < oldText.length && prefix < newText.length && oldText[prefix] === newText[prefix]) prefix += 1;
  let suffix = 0;
  while (suffix < oldText.length - prefix && suffix < newText.length - prefix && oldText[oldText.length - 1 - suffix] === newText[newText.length - 1 - suffix]) suffix += 1;
  const oldChangeEnd = oldText.length - suffix, newChangeEnd = newText.length - suffix, delta = newText.length - oldText.length;
  const mapStart = position => position <= prefix ? position : position >= oldChangeEnd ? position + delta : prefix;
  const mapEnd = position => position <= prefix ? position : position >= oldChangeEnd ? position + delta : newChangeEnd;
  return normalizeIntroTitleColorRanges(ranges.map(range => ({ ...range, start: mapStart(range.start), end: mapEnd(range.end) })), newText);
}

function applyIntroTitleColorRange(ranges, start, end, color, text) {
  const next = [];
  for (const range of normalizeIntroTitleColorRanges(ranges, text)) {
    if (range.end <= start || range.start >= end) next.push(range);
    else {
      if (range.start < start) next.push({ ...range, end: start });
      if (range.end > end) next.push({ ...range, start: end });
    }
  }
  next.push({ start, end, color });
  return normalizeIntroTitleColorRanges(next, text);
}

function introTitleMarkup(text, ranges, baseColor) {
  const value = String(text || ''), colors = normalizeIntroTitleColorRanges(ranges, value);
  if (!colors.length) return esc(value);
  const boundaries = [...new Set([0, value.length, ...colors.flatMap(range => [range.start, range.end])])].sort((a, b) => a - b);
  return boundaries.slice(0, -1).map((start, index) => {
    const end = boundaries[index + 1], color = colors.find(range => start >= range.start && start < range.end)?.color;
    const part = esc(value.slice(start, end));
    return color ? `<span style="color:${esc(color)}">${part}</span>` : `<span style="color:${esc(baseColor)}">${part}</span>`;
  }).join('');
}

function introTitleColorRuns(text, ranges, baseColor) {
  const value = String(text || ''), colors = normalizeIntroTitleColorRanges(ranges, value);
  if (!value) return [];
  const boundaries = [...new Set([0, value.length, ...colors.flatMap(range => [range.start, range.end])])].sort((a, b) => a - b);
  return boundaries.slice(0, -1).map((start, index) => ({
    text: value.slice(start, boundaries[index + 1]),
    color: colors.find(range => start >= range.start && start < range.end)?.color || baseColor,
  })).filter(run => run.text);
}

function normalizeIntroCardLayout(raw, fallback) {
  const x = clamp(raw?.x ?? fallback.x, 0, 95);
  const y = clamp(raw?.y ?? fallback.y, 0, 95);
  return {
    x, y,
    width: clamp(raw?.width ?? fallback.width, 5, Math.max(5, 100 - x)),
    height: clamp(raw?.height ?? fallback.height, 3, Math.max(3, 100 - y)),
  };
}

function normalizeIntroCardStyle(raw, defaults = state.introTextStyleDefault) {
  return {
    fontSize: clamp(raw?.fontSize ?? defaults.pointsTextSize ?? 28, 12, 80),
    color: /^#[0-9a-fA-F]{6}$/.test(raw?.color || '') ? raw.color : (defaults.pointsColor || '#555b6c'),
    fontFamily: normalizeIntroFontFamily(raw?.fontFamily ?? defaults.pointsFontFamily ?? DEFAULT_INTRO_CONTENT_FONT),
  };
}

function nextIntroCardY() {
  const bottoms = state.intro.sections.flatMap(section => section.type === 'flow'
    ? section.steps.map(step => Number(step.layout?.y || 0) + Number(step.layout?.height || 0))
    : section.layout ? [Number(section.layout.y || 0) + Number(section.layout.height || 0)] : []);
  return clamp(Math.max(46, state.intro.textY + 8, ...bottoms.map(bottom => bottom + 1)), 0, 94);
}

function createIntroSection(type) {
  const y = nextIntroCardY();
  const styleDefaults = { pointsTextSize: state.intro.pointsTextSize, pointsColor: state.intro.pointsColor, pointsFontFamily: state.intro.pointsFontFamily };
  const cardTemplate = state.introTextStyleDefault[`${type}CardTemplate`] || null;
  const savedTypeStyle = ['scene', 'reminder'].includes(type) ? state.introTextStyleDefault[`${type}CardStyle`] : null;
  const reminderFields = type === 'reminder' ? state.introTextStyleDefault.reminderCardFieldDefaults : null;
  const flowDefaults = cardTemplate?.fieldDefaults || {};
  const flowLayoutSettings = type === 'flow' ? {
    x: flowDefaults.x ?? cardTemplate?.layoutSettings?.x ?? 22,
    firstY: flowDefaults.firstY ?? cardTemplate?.layoutSettings?.firstY ?? 36,
    cardGap: flowDefaults.cardGap ?? cardTemplate?.layoutSettings?.cardGap ?? 9,
    width: flowDefaults.width ?? cardTemplate?.layoutSettings?.width ?? 50,
    height: flowDefaults.height ?? cardTemplate?.layoutSettings?.height ?? 5,
  } : null;
  const section = {
    id: uid(), type, heading: type === 'scene' ? '功能场景' : type === 'reminder' ? '关键提醒' : '', showHeading: type === 'reminder' ? reminderFields.showHeading : false, showBackground: type === 'reminder' ? reminderFields.showBackground : true, showDivider: type === 'reminder' ? reminderFields.showDivider : false, indentStart: type === 'scene', body: '', steps: [], textGap: type === 'flow' ? flowDefaults.textGap ?? cardTemplate?.textGap ?? 12 : 12, textAlign: type === 'flow' ? flowDefaults.textAlign || cardTemplate?.textAlign || 'left' : 'left', flowLayoutSettings, flowStyleVersion: type === 'flow' ? 1 : undefined,
    layout: normalizeIntroCardLayout(cardTemplate?.layout, { x: 10, y, width: 80, height: type === 'scene' ? 9 : 8 }),
    style: normalizeIntroCardStyle(cardTemplate?.style || savedTypeStyle || null, styleDefaults),
  };
  if (type === 'scene') {
    const fields = state.introTextStyleDefault.sceneCardFieldDefaults;
    const legacyLayout = cardTemplate?.layout || {};
    const legacyStyle = cardTemplate?.style || savedTypeStyle || {};
    section.layout = normalizeIntroCardLayout({
      x: fields.x ?? legacyLayout.x ?? 10, y: fields.y ?? legacyLayout.y ?? 25,
      width: fields.width ?? legacyLayout.width ?? 79, height: fields.height ?? legacyLayout.height ?? 7,
    }, { x: 10, y, width: 79, height: 7 });
    section.style = normalizeIntroCardStyle({
      fontSize: fields.fontSize ?? legacyStyle.fontSize ?? 51,
      fontFamily: fields.fontFamily ?? legacyStyle.fontFamily ?? DEFAULT_INTRO_CONTENT_FONT,
      color: fields.color ?? legacyStyle.color ?? '#000000',
    }, styleDefaults);
  }
  if (type === 'reminder') {
    const oldLayout = cardTemplate?.layout || {};
    const oldStyle = cardTemplate?.style || savedTypeStyle || {};
    section.layout = normalizeIntroCardLayout({
      x: reminderFields.x ?? oldLayout.x ?? 10, y: reminderFields.y ?? oldLayout.y ?? 86,
      width: reminderFields.width ?? oldLayout.width ?? 80, height: reminderFields.height ?? oldLayout.height ?? 8,
    }, { x: 10, y, width: 80, height: 8 });
    section.style = normalizeIntroCardStyle({
      fontSize: reminderFields.fontSize ?? oldStyle.fontSize ?? 28,
      fontFamily: reminderFields.fontFamily ?? oldStyle.fontFamily ?? DEFAULT_INTRO_CONTENT_FONT,
      color: reminderFields.color ?? oldStyle.color ?? '#555b6c',
    }, styleDefaults);
  }
  if (type === 'flow') {
    delete section.layout;
    const stepCount = clamp(cardTemplate?.stepCount ?? cardTemplate?.stepLayouts?.length ?? 1, 1, 8);
    section.steps = Array.from({ length: stepCount }, (_, index) => ({
      id: uid(), title: '', detail: '', textGap: cardTemplate?.stepTextGaps?.[index] ?? null,
      layout: normalizeIntroCardLayout(null, { x: flowLayoutSettings.x, y: flowLayoutSettings.firstY + index * (flowLayoutSettings.height + flowLayoutSettings.cardGap), width: flowLayoutSettings.width, height: flowLayoutSettings.height }),
      style: normalizeIntroCardStyle({ ...cardTemplate?.style, fontSize: flowDefaults.fontSize ?? cardTemplate?.style?.fontSize, fontFamily: flowDefaults.fontFamily ?? cardTemplate?.style?.fontFamily, color: flowDefaults.color ?? cardTemplate?.style?.color }, styleDefaults),
    }));
  }
  return section;
}

function normalizeIntroSections(raw, legacyText = '', startY = 47, defaults = DEFAULT_INTRO_TEXT_STYLE) {
  let cursor = clamp(startY, 0, 94);
  const defaultStyle = { pointsTextSize: defaults.pointsTextSize ?? 28, pointsColor: defaults.pointsColor || '#555b6c', pointsFontFamily: defaults.pointsFontFamily || DEFAULT_INTRO_CONTENT_FONT };
  if (!Array.isArray(raw)) {
    const text = String(legacyText || '').slice(0, 1200);
    return text.trim() ? [{ ...createIntroSection('legacy'), heading: '操作要点', showHeading: true, body: text, layout: normalizeIntroCardLayout(null, { x: 10, y: cursor, width: 80, height: 12 }), style: normalizeIntroCardStyle(null, defaultStyle) }] : [];
  }
  return raw.slice(0, 12).filter(section => section && typeof section === 'object').map(section => {
    const type = ['scene', 'flow', 'reminder', 'legacy'].includes(section?.type) ? section.type : 'scene';
    if (type === 'flow') {
      const steps = (Array.isArray(section.steps) ? section.steps : []).slice(0, 8).filter(step => step && typeof step === 'object').map(step => {
        const fallback = { x: 17, y: cursor, width: 73, height: 6.5 };
        const normalized = { id: String(step.id || uid()), title: String(step.title || '').slice(0, 80), detail: String(step.detail || '').slice(0, 240), textGap: step.textGap == null ? null : clamp(step.textGap, 0, 200), layout: normalizeIntroCardLayout(step.layout, fallback), style: normalizeIntroCardStyle(step.style, defaultStyle) };
        cursor = Math.max(cursor, normalized.layout.y + normalized.layout.height + .8);
        return normalized;
      });
      const oldStepStyle = section.steps?.find(step => step && typeof step === 'object')?.style;
      const style = normalizeIntroCardStyle(section.flowStyleVersion === 1 ? section.style : oldStepStyle || section.style, defaultStyle);
      const firstLayout = steps[0]?.layout || { x: 22, y: 36, width: 50, height: 5 };
      const inferredGap = steps.length > 1 ? steps[1].layout.y - firstLayout.y - firstLayout.height : 9;
      const rawFlowLayout = section.flowLayoutSettings || {};
      return {
        id: String(section.id || uid()), type, heading: '', body: '', steps, style, showBackground: section.showBackground !== false,
        textGap: clamp(section.textGap ?? 12, 0, 200), textAlign: section.textAlign === 'center' ? 'center' : 'left',
        flowLayoutSettings: {
          x: clamp(rawFlowLayout.x ?? firstLayout.x ?? 22, 0, 95),
          firstY: clamp(rawFlowLayout.firstY ?? firstLayout.y ?? 36, 0, 95),
          cardGap: clamp(rawFlowLayout.cardGap ?? inferredGap, 0, 50),
          width: clamp(rawFlowLayout.width ?? firstLayout.width ?? 50, 5, 100),
          height: clamp(rawFlowLayout.height ?? firstLayout.height ?? 5, 3, 100),
        },
        flowStyleVersion: 1,
      };
    }
    const defaultHeight = type === 'scene' ? 9 : type === 'reminder' ? 8 : 10;
    const layout = normalizeIntroCardLayout(section.layout, { x: 10, y: cursor, width: 80, height: defaultHeight });
    cursor = Math.max(cursor, layout.y + layout.height + 1);
    const typeDefaultStyle = defaults[`${type}CardStyle`];
    const typeStyleFallback = typeDefaultStyle ? { pointsTextSize: typeDefaultStyle.fontSize, pointsColor: typeDefaultStyle.color, pointsFontFamily: typeDefaultStyle.fontFamily } : defaultStyle;
    return {
      id: String(section.id || uid()), type,
      heading: String(section.heading ?? (type === 'scene' ? '功能场景' : type === 'reminder' ? '关键提醒' : type === 'legacy' ? '操作要点' : '')).slice(0, 24),
      showHeading: section.showHeading === true || (section.showHeading == null && type === 'legacy'),
      showBackground: section.showBackground !== false,
      showDivider: type === 'reminder' && section.showDivider !== false,
      indentStart: type === 'scene' && section.indentStart !== false,
      body: String(section.body || '').slice(0, 1600),
      steps: [], layout, style: normalizeIntroCardStyle(section.style || typeDefaultStyle, typeStyleFallback),
    };
  });
}

function introSectionHasContent(section) {
  return section.type === 'flow'
    ? section.steps.some(step => step.title.trim() || step.detail.trim())
    : Boolean(section.body.trim());
}

function readIntroTextStyleDefault() {
  const defaultCardStyle = (fontSize = 28, color = '#555b6c') => ({ fontSize, fontFamily: DEFAULT_INTRO_CONTENT_FONT, color });
  const defaults = { textSize: readIntroTextSizeDefault(), textFontFamily: DEFAULT_INTRO_FONT, textItalic: true, textBold: true, textColor: '#5b4bb7', textX: 50, textY: 39, pointsTextSize: 28, pointsFontFamily: DEFAULT_INTRO_CONTENT_FONT, pointsFontVersion: INTRO_CONTENT_FONT_VERSION, pointsColor: '#555b6c', pointsX: 50, pointsY: 62, sceneCardStyle: defaultCardStyle(51, '#000000'), reminderCardStyle: defaultCardStyle(), sceneCardFieldDefaults: { x: 10, y: 25, width: 79, height: 7, fontSize: 51, fontFamily: DEFAULT_INTRO_CONTENT_FONT, color: '#000000' }, reminderCardFieldDefaults: { x: 10, y: 86, width: 80, height: 8, fontSize: 28, fontFamily: DEFAULT_INTRO_CONTENT_FONT, color: '#555b6c', showBackground: true, showHeading: false, showDivider: true }, sceneCardTemplate: null, reminderCardTemplate: null, flowCardTemplate: null };
  try {
    const saved = JSON.parse(localStorage.getItem(INTRO_TEXT_STYLE_DEFAULT_KEY) || '{}');
    const storedContentFont = normalizeIntroFontFamily(saved.pointsFontFamily ?? defaults.pointsFontFamily);
    const normalizeTypeStyle = type => {
      const style = saved[`${type}CardStyle`] || {};
      const fallback = defaults[`${type}CardStyle`] || defaultCardStyle();
      return {
        fontSize: clamp(style.fontSize ?? fallback.fontSize, 12, 80),
        fontFamily: normalizeIntroFontFamily(style.fontFamily ?? fallback.fontFamily),
        color: /^#[0-9a-fA-F]{6}$/.test(style.color || '') ? style.color : fallback.color,
      };
    };
    const oldSceneStyle = saved.sceneCardTemplate?.style || saved.sceneCardStyle || {};
    const sceneFieldDefaults = saved.sceneCardFieldDefaults || {};
    const oldReminderLayout = saved.reminderCardTemplate?.layout || {};
    const oldReminderStyle = saved.reminderCardTemplate?.style || saved.reminderCardStyle || {};
    const reminderFieldDefaults = saved.reminderCardFieldDefaults || {};
    const normalizeTemplateLayout = (layout, fallback) => layout && typeof layout === 'object' ? normalizeIntroCardLayout(layout, fallback) : null;
    const normalizeTypeTemplate = type => {
      const template = saved[`${type}CardTemplate`];
      if (!template || typeof template !== 'object') return null;
      const baseStyle = normalizeTypeStyle(type);
      const rawStyle = template.style || {};
      const style = {
        fontSize: clamp(rawStyle.fontSize ?? baseStyle.fontSize, 12, 80),
        fontFamily: normalizeIntroFontFamily(rawStyle.fontFamily ?? baseStyle.fontFamily),
        color: /^#[0-9a-fA-F]{6}$/.test(rawStyle.color || '') ? rawStyle.color : baseStyle.color,
      };
      if (type !== 'flow') return { layout: normalizeTemplateLayout(template.layout, { x: 10, y: 50, width: 80, height: type === 'scene' ? 9 : 8 }), style };
      const firstLayout = template.stepLayouts?.[0] || { x: 22, y: 36, width: 50, height: 5 };
      const secondLayout = template.stepLayouts?.[1];
      const rawLayoutSettings = template.layoutSettings || { x: 22, firstY: 36, cardGap: 9, width: 50, height: 5 };
      return {
        style,
        textGap: clamp(template.textGap ?? 12, 0, 200),
        textAlign: template.textAlign === 'center' ? 'center' : 'left',
        fieldDefaults: {
          fontSize: clamp(template.fieldDefaults?.fontSize ?? rawStyle.fontSize ?? baseStyle.fontSize, 12, 80),
          fontFamily: normalizeIntroFontFamily(template.fieldDefaults?.fontFamily ?? rawStyle.fontFamily ?? baseStyle.fontFamily),
          color: /^#[0-9a-fA-F]{6}$/.test(template.fieldDefaults?.color || rawStyle.color || '') ? (template.fieldDefaults?.color || rawStyle.color) : baseStyle.color,
          x: clamp(template.fieldDefaults?.x ?? rawLayoutSettings.x ?? firstLayout.x ?? 22, 0, 95),
          firstY: clamp(template.fieldDefaults?.firstY ?? rawLayoutSettings.firstY ?? firstLayout.y ?? 36, 0, 95),
          cardGap: clamp(template.fieldDefaults?.cardGap ?? rawLayoutSettings.cardGap ?? (secondLayout ? secondLayout.y - firstLayout.y - firstLayout.height : 9), 0, 50),
          width: clamp(template.fieldDefaults?.width ?? rawLayoutSettings.width ?? firstLayout.width ?? 50, 5, 100),
          height: clamp(template.fieldDefaults?.height ?? rawLayoutSettings.height ?? firstLayout.height ?? 5, 3, 100),
          textGap: clamp(template.fieldDefaults?.textGap ?? template.textGap ?? 12, 0, 200),
          textAlign: (template.fieldDefaults?.textAlign ?? template.textAlign) === 'center' ? 'center' : 'left',
        },
        layoutSettings: {
          x: clamp(rawLayoutSettings.x ?? firstLayout.x ?? 22, 0, 95),
          firstY: clamp(rawLayoutSettings.firstY ?? firstLayout.y ?? 36, 0, 95),
          cardGap: clamp(rawLayoutSettings.cardGap ?? (secondLayout ? secondLayout.y - firstLayout.y - firstLayout.height : 9), 0, 50),
          width: clamp(rawLayoutSettings.width ?? firstLayout.width ?? 50, 5, 100),
          height: clamp(rawLayoutSettings.height ?? firstLayout.height ?? 5, 3, 100),
        },
        stepCount: clamp(template.stepCount ?? template.stepLayouts?.length ?? 1, 1, 8),
        stepLayouts: Array.isArray(template.stepLayouts) ? template.stepLayouts.slice(0, 8).map((layout, index) => normalizeTemplateLayout(layout, { x: 17, y: 58 + index * 7.3, width: 73, height: 6.5 })) : [],
        stepTextGaps: Array.isArray(template.stepTextGaps) ? template.stepTextGaps.slice(0, 8).map(gap => gap == null ? null : clamp(gap, 0, 200)) : [],
      };
    };
    return {
      textSize: clamp(saved.textSize ?? defaults.textSize, 12, 160),
      textFontFamily: normalizeIntroFontFamily(saved.textFontFamily ?? defaults.textFontFamily),
      textItalic: saved.textItalic !== false,
      textBold: saved.textBold !== false,
      textColor: /^#[0-9a-fA-F]{6}$/.test(saved.textColor || '') ? saved.textColor : defaults.textColor,
      textX: clamp(saved.textX ?? defaults.textX, 10, 90),
      textY: clamp(saved.textY ?? defaults.textY, 8, 92),
      pointsTextSize: clamp(saved.pointsTextSize ?? defaults.pointsTextSize, 14, 80),
      pointsFontFamily: Number(saved.pointsFontVersion) >= INTRO_CONTENT_FONT_VERSION
        ? storedContentFont
        : storedContentFont === DEFAULT_INTRO_FONT ? DEFAULT_INTRO_CONTENT_FONT : storedContentFont,
      pointsFontVersion: INTRO_CONTENT_FONT_VERSION,
      pointsColor: /^#[0-9a-fA-F]{6}$/.test(saved.pointsColor || '') ? saved.pointsColor : defaults.pointsColor,
      pointsX: clamp(saved.pointsX ?? defaults.pointsX, 10, 90),
      pointsY: clamp(saved.pointsY ?? defaults.pointsY, 42, 88),
      sceneCardStyle: normalizeTypeStyle('scene'),
      reminderCardStyle: normalizeTypeStyle('reminder'),
      sceneCardFieldDefaults: {
        x: clamp(sceneFieldDefaults.x ?? defaults.sceneCardFieldDefaults.x, 0, 95),
        y: clamp(sceneFieldDefaults.y ?? defaults.sceneCardFieldDefaults.y, 0, 95),
        width: clamp(sceneFieldDefaults.width ?? defaults.sceneCardFieldDefaults.width, 5, 100),
        height: clamp(sceneFieldDefaults.height ?? defaults.sceneCardFieldDefaults.height, 3, 100),
        fontSize: clamp(sceneFieldDefaults.fontSize ?? defaults.sceneCardFieldDefaults.fontSize, 12, 80),
        fontFamily: normalizeIntroFontFamily(sceneFieldDefaults.fontFamily ?? oldSceneStyle.fontFamily ?? defaults.sceneCardFieldDefaults.fontFamily),
        color: /^#[0-9a-fA-F]{6}$/.test(sceneFieldDefaults.color || oldSceneStyle.color || '') ? (sceneFieldDefaults.color || oldSceneStyle.color) : defaults.sceneCardFieldDefaults.color,
      },
      reminderCardFieldDefaults: {
        x: clamp(reminderFieldDefaults.x ?? oldReminderLayout.x ?? defaults.reminderCardFieldDefaults.x, 0, 95),
        y: clamp(reminderFieldDefaults.y ?? oldReminderLayout.y ?? defaults.reminderCardFieldDefaults.y, 0, 95),
        width: clamp(reminderFieldDefaults.width ?? oldReminderLayout.width ?? defaults.reminderCardFieldDefaults.width, 5, 100),
        height: clamp(reminderFieldDefaults.height ?? oldReminderLayout.height ?? defaults.reminderCardFieldDefaults.height, 3, 100),
        fontSize: clamp(reminderFieldDefaults.fontSize ?? oldReminderStyle.fontSize ?? defaults.reminderCardFieldDefaults.fontSize, 12, 80),
        fontFamily: normalizeIntroFontFamily(reminderFieldDefaults.fontFamily ?? oldReminderStyle.fontFamily ?? defaults.reminderCardFieldDefaults.fontFamily),
        color: /^#[0-9a-fA-F]{6}$/.test(reminderFieldDefaults.color || oldReminderStyle.color || '') ? (reminderFieldDefaults.color || oldReminderStyle.color) : defaults.reminderCardFieldDefaults.color,
        showBackground: reminderFieldDefaults.showBackground ?? defaults.reminderCardFieldDefaults.showBackground,
        showHeading: reminderFieldDefaults.showHeading ?? defaults.reminderCardFieldDefaults.showHeading,
        showDivider: reminderFieldDefaults.showDivider ?? defaults.reminderCardFieldDefaults.showDivider,
      },
      sceneCardTemplate: normalizeTypeTemplate('scene'),
      reminderCardTemplate: normalizeTypeTemplate('reminder'),
      flowCardTemplate: normalizeTypeTemplate('flow'),
    };
  } catch { return defaults; }
}

const DEFAULT_INTRO_TEXT_STYLE = readIntroTextStyleDefault();

function readTypographyDefaults() {
  try {
    const saved = JSON.parse(localStorage.getItem(TYPOGRAPHY_KEY) || '{}');
    const fontFamily = String(saved.fontFamily || DEFAULT_TYPOGRAPHY.fontFamily).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 80);
    return { fontFamily: fontFamily || DEFAULT_TYPOGRAPHY.fontFamily, titleSize: clamp(saved.titleSize ?? DEFAULT_TYPOGRAPHY.titleSize, 14, 40), descriptionSize: clamp(saved.descriptionSize ?? DEFAULT_TYPOGRAPHY.descriptionSize, 10, 28) };
  } catch { return { ...DEFAULT_TYPOGRAPHY }; }
}

function readMaskRadiusDefault() {
  try { return clamp(localStorage.getItem(MASK_RADIUS_DEFAULT_KEY) ?? 18, 0, 50); }
  catch { return 18; }
}

function readMaskOpacityDefault() {
  try { return clamp(localStorage.getItem(MASK_OPACITY_DEFAULT_KEY) ?? 43, 10, 80); }
  catch { return 43; }
}

function readCardWidthDefault() {
  try { return clamp(localStorage.getItem(CARD_WIDTH_DEFAULT_KEY) ?? 96, 50, 100); }
  catch { return 96; }
}

function readStillImageApplyDefaults() {
  try {
    const saved = JSON.parse(localStorage.getItem(STILL_IMAGE_DEFAULTS_KEY) || '{}');
    return { intro: saved.intro !== false, outro: saved.outro !== false };
  } catch { return { intro: true, outro: true }; }
}

const state = {
  projectId: '', projectSwitchRevision: 0, projectSaveQueue: Promise.resolve(),
  title: '未命名教程', titleManuallyEdited: false, videoFile: null, videoUrl: '', videoName: '', duration: 0, trimStartSec: 0, trimEndSec: 0, trimRanges: [], selectedTrimRangeId: '', width: 0, height: 0,
  videoClips: [], clipReorderId: '', videoRestoreRevision: 0, trimUndoStack: [], clipTimelineThumbnails: [], clipThumbnailRevision: 0, clipTimelineDrag: null,
  introTextStyleDefault: { ...DEFAULT_INTRO_TEXT_STYLE }, introCardDrag: null, introTitleDrag: null,
  intro: { file: null, url: '', name: '', durationSec: DEFAULT_INTRO_DURATION_SEC, text: '', textColorRanges: [], pointsText: '', sections: [], ...DEFAULT_INTRO_TEXT_STYLE, defaultImageApplied: false }, outro: { file: null, url: '', name: '', durationSec: 3, defaultImageApplied: false },
  stillImageDefaults: readStillImageApplyDefaults(), defaultStillImages: { intro: null, outro: null }, stillImagesExplicitlyApplied: false, previewTime: 0, previewMode: 'main', outputPlaying: false, stillTimer: null, stillPlaybackRevision: 0,
  manualGuide: '', transcript: '', visualSteps: [], visualStepsSource: '', reviewNotes: [], frames: [], steps: [], activeStepId: '', currentTime: 0, videoClickPoints: [], videoTextNotes: [], selectedVideoTextId: '', videoTextDrag: null,
  videoTextStyleDefault: { fontFamily: 'PingFang SC', fontSize: 40, bold: true, italic: false, color: '#ffffff', backgroundColor: '#252936', backgroundOpacity: 82 },
  cardStyle: 'card', cardPosition: 'bottom', cardWidth: readCardWidthDefault(), cardWidthDefault: readCardWidthDefault(), cardOpacity: 100, cardAccent: '#6254d8', cardBackgroundColor: '#ffffff', highlightsEnabled: true,
  typographyDefaults: readTypographyDefaults(), timelineDrag: null, cardDrag: null, clickPointDrag: null, maskDrawing: null, maskDrawMode: false, maskDrawTargetId: '', effectThreePendingAddId: '', suppressStageClick: false, clickRecordingPausedForMask: false, selectedClickPointId: '', clickPointPreviewId: '', clickRecording: false, exportDirectory: readSavedExportDirectory(), exportXhr: null, exportJobId: '', exportCancelRequested: false,
  speedSegments: [], freezeFrames: [], freezeTimer: null, activeFreezePlayback: null, previewFreezeSeek: null, playedFreezeIds: new Set(), lastPlaybackSourceTime: 0, clickListPlaybackKey: '', effectOne: { enabled: false, handScale: 1.5, rippleColor: '#87c7f0', rippleOpacity: 78 }, effectTwo: { enabled: false, handScale: 2.25 }, persistentHand: { enabled: false }, maskRadiusDefault: readMaskRadiusDefault(), maskOpacityDefault: readMaskOpacityDefault(), effectThree: { enabled: false, maskOpacity: readMaskOpacityDefault(), shape: 'rectangle', maskRadius: readMaskRadiusDefault() }, effectPointMode: false, clickEffectRenderTime: 0,
  keepSourceAudio: true, sessionApiKey: false, aiProvider: 'qwen', aiModel: 'qwen3-vl-plus', workspaceId: '',
  stepAudioFiles: new Map(), stepAudioNames: new Map(), globalAudioFile: null, globalAudioName: '', selectedAnnotationId: '', targetDrag: null,
  voiceSegments: [], voiceSegmentFiles: new Map(), voiceSegmentPreviewUrls: new Map(), voiceVoices: [], voiceEngine: 'macos', voiceId: '', selectedVoiceSegmentId: '', voiceTimelineOpen: false, voiceTrackDrag: null, voicePreviewPlayers: new Map(), voiceSampleUrl: '', voiceGenerating: false, voiceGenerationRevision: 0,
};

const el = {
  projectTitle: $('#project-title'), aiStatus: $('#ai-status'), videoFile: $('#video-file'),
  fileDrop: $('#file-drop'), chooseVideo: $('#choose-video'), emptyChooseVideo: $('#empty-choose-video'), videoMeta: $('#video-meta'),
  videoClipSection: $('#video-clips-section'), videoClipList: $('#video-clip-list'),
  videoTrim: $('#video-trim'), trimStart: $('#trim-start'), trimEnd: $('#trim-end'), trimSummary: $('#trim-summary'), trimTrack: $('#trim-track'), trimRangeList: $('#trim-range-list'),
  stillPreview: $('#still-preview'), stillPreviewImage: $('#still-preview-image'), stillPreviewText: $('#still-preview-text'), stillPreviewSections: $('#still-preview-sections'), stillPreviewMissing: $('#still-preview-missing'),
  previewResolution: $('#preview-resolution'), videoPlayer: $('#video-player'), videoEmpty: $('#video-empty'), stage: $('#video-stage'), videoTextLayer: $('#video-text-layer'),
  stepOverlay: $('#step-overlay'), annotationLayer: $('#annotation-layer'), annotationShapes: $('#annotation-shapes'), stageLoading: $('#stage-loading'),
  processingProgress: $('#processing-progress'), processingPercent: $('#processing-percent'), processingDetail: $('#processing-detail'),
  clickEffectPreview: $('#click-effect-preview'), clickMaskPreview: $('#click-mask-preview'),
  playToggle: $('#play-toggle'), timeReadout: $('#time-readout'), seekBar: $('#seek-bar'), timeline: $('#timeline'), timelineBlock: $('.timeline-block'),
  clipTimeline: $('#video-edit-timeline'), clipTimelineScroll: $('#video-edit-timeline-scroll'), clipTimelineContent: $('#video-edit-timeline-content'), clipTimelineRuler: $('#video-edit-ruler'), clipTimelineTrack: $('#video-edit-track'), clipTimelineSegments: $('#video-edit-segments'), clipTimelinePlayhead: $('#video-edit-playhead'),
  voiceTimeline: $('#voice-timeline'), voiceTimelineScroll: $('#voice-timeline-scroll'), voiceTimelineContent: $('#voice-timeline-content'), voiceTimelineRuler: $('#voice-timeline-ruler'), voiceTextTrack: $('#voice-text-track'), voiceAudioTrack: $('#voice-audio-track'),
  fullscreenPlayToggle: $('#fullscreen-play-toggle'), fullscreenTime: $('#fullscreen-time'), fullscreenSeek: $('#fullscreen-seek'),
  timelineDuration: $('#timeline-duration'), timelineMid: $('#timeline-mid'), timelineEnd: $('#timeline-end'), frameStrip: $('#frame-strip'),
  stepList: $('#step-list'), stepCount: $('#step-count'), manualGuide: $('#manual-guide'), guideCount: $('#guide-count'),
  stepTitle: $('#step-title'), stepSummary: $('#step-summary'), stepStart: $('#step-start'), stepEnd: $('#step-end'),
  stepFont: $('#step-font'), customFontWrap: $('#custom-font-wrap'), customFont: $('#step-custom-font'),
  titleSizeRange: $('#step-title-size-range'), titleSize: $('#step-title-size'), descriptionSizeRange: $('#step-description-size-range'), descriptionSize: $('#step-description-size'),
  stepEmpty: $('#step-empty'), stepFields: $('#step-fields'), annotationCount: $('#annotation-count'), annotationList: $('#annotation-list'), annotationEditor: $('#annotation-editor'),
  annotationEditorTitle: $('#annotation-editor-title'), annotationLabel: $('#annotation-label'), annotationColor: $('#annotation-color'),
  annotationStroke: $('#annotation-stroke'), annotationX: $('#annotation-x'), annotationY: $('#annotation-y'), annotationW: $('#annotation-w'),
  annotationH: $('#annotation-h'), annotationEndX: $('#annotation-end-x'), annotationEndY: $('#annotation-end-y'),
  annotationEndXWrap: $('#annotation-end-x-wrap'), annotationEndYWrap: $('#annotation-end-y-wrap'), annotationConfidence: $('#annotation-confidence'),
  suggestions: $('#visual-suggestions'), suggestionList: $('#suggestion-list'), suggestionCount: $('#suggestion-count'),
  analysisStatus: $('#analysis-status'), renderStatus: $('#render-status'),
  parsedGuideOutput: $('#parsed-guide-output'),
  effectTwoApply: $('#effect-two-apply'), persistentEffectApply: $('#persistent-effect-apply'), effectThreeApply: $('#effect-three-apply'), markClickPoint: $('#mark-click-point'), clearClickPoint: $('#clear-click-point'),
  effectOneCount: $('#persistent-effect-status'), clickPointCount: $('#click-point-count'), clickPointCoordinates: $('#click-point-coordinates'),
  effectPointFeedback: $('#effect-point-feedback'), clickPointList: $('#click-point-list'), speedSegmentList: $('#speed-segment-list'),
};

function uid() { return globalThis.crypto?.randomUUID?.() || `s-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function clamp(value, min, max) { return Math.max(min, Math.min(max, Number(value) || 0)); }
function esc(value) { return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]); }
function timeText(value) {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
function currentDuration() { return state.duration || Math.max(5, ...state.steps.map(step => step.endSec)); }

function normalizeAnnotation(raw = {}) {
  const kind = ['rectangle', 'circle', 'arrow'].includes(raw.kind) ? raw.kind : 'rectangle';
  return {
    id: raw.id || uid(), kind,
    x: clamp(raw.x, 0, .98), y: clamp(raw.y, 0, .98),
    width: clamp(raw.width ?? .22, .02, 1), height: clamp(raw.height ?? .1, .02, 1),
    endX: clamp(raw.endX ?? ((Number(raw.x) || 0) + (Number(raw.width) || .3)), 0, 1),
    endY: clamp(raw.endY ?? ((Number(raw.y) || 0) + (Number(raw.height) || .1)), 0, 1),
    color: /^#[0-9a-fA-F]{6}$/.test(raw.color || '') ? raw.color : state.cardAccent,
    strokeWidth: clamp(raw.strokeWidth ?? 4, 1, 18),
    label: String(raw.label || '').slice(0, 50), confidence: raw.confidence || 'manual', enabled: raw.enabled !== false,
  };
}

const VIDEO_TEXT_FONT_CHOICES = ['PingFang SC', 'Heiti SC', 'Songti SC', 'Microsoft YaHei', 'Arial'];
function readVideoTextStyleDefault() {
  const defaults = { fontFamily: 'PingFang SC', fontSize: 40, width: 40, height: 10, autoSize: true, bold: true, italic: false, color: '#ffffff', backgroundColor: '#252936', backgroundOpacity: 82 };
  try {
    const saved = JSON.parse(localStorage.getItem(VIDEO_TEXT_STYLE_DEFAULT_KEY) || '{}');
    return {
      fontFamily: VIDEO_TEXT_FONT_CHOICES.includes(saved.fontFamily) ? saved.fontFamily : defaults.fontFamily,
      fontSize: clamp(saved.fontSize ?? defaults.fontSize, 16, 120),
      width: clamp(saved.width ?? defaults.width, 8, 95),
      height: clamp(saved.height ?? defaults.height, 3, 95),
      autoSize: saved.autoSize !== false,
      bold: saved.bold !== false,
      italic: Boolean(saved.italic),
      color: /^#[0-9a-fA-F]{6}$/.test(saved.color || '') ? saved.color : defaults.color,
      backgroundColor: /^#[0-9a-fA-F]{6}$/.test(saved.backgroundColor || '') ? saved.backgroundColor : defaults.backgroundColor,
      backgroundOpacity: clamp(saved.backgroundOpacity ?? defaults.backgroundOpacity, 0, 100),
    };
  } catch { return defaults; }
}
state.videoTextStyleDefault = readVideoTextStyleDefault();

function normalizeVideoTextNote(raw = {}, duration = state.duration) {
  const limit = duration > 0 ? duration : Number.MAX_SAFE_INTEGER;
  const startSec = clamp(raw.startSec ?? 0, 0, Math.max(0, limit - .1));
  const endSec = clamp(raw.endSec ?? (startSec + Number(raw.durationSec || 4)), startSec + .1, limit);
  const width = clamp(raw.width ?? state.videoTextStyleDefault.width ?? 40, 8, 95);
  const height = clamp(raw.height ?? state.videoTextStyleDefault.height ?? 10, 3, 95);
  const autoSize = raw.autoSize ?? state.videoTextStyleDefault.autoSize ?? true;
  return {
    id: raw.id || uid(), text: String(raw.text || '').slice(0, 240), startSec, endSec,
    x: clamp(raw.x ?? .5, autoSize ? 0 : width / 200, autoSize ? 1 : 1 - width / 200), y: clamp(raw.y ?? .5, autoSize ? 0 : height / 200, autoSize ? 1 : 1 - height / 200),
    fontFamily: VIDEO_TEXT_FONT_CHOICES.includes(raw.fontFamily) ? raw.fontFamily : 'PingFang SC',
    fontSize: clamp(raw.fontSize ?? 40, 16, 120), width, height, autoSize, bold: raw.bold !== false, italic: Boolean(raw.italic),
    color: /^#[0-9a-fA-F]{6}$/.test(raw.color || '') ? raw.color : '#ffffff',
    backgroundColor: /^#[0-9a-fA-F]{6}$/.test(raw.backgroundColor || '') ? raw.backgroundColor : '#252936',
    backgroundOpacity: clamp(raw.backgroundOpacity ?? 82, 0, 100),
  };
}

function normalizeVideoTextNotes(rawNotes = [], duration = state.duration) {
  return (Array.isArray(rawNotes) ? rawNotes : []).map(note => normalizeVideoTextNote(note, duration));
}

function normalizeMaskRegion(raw) {
  if (!raw || !['rectangle', 'ellipse'].includes(raw.shape || 'rectangle')) return null;
  const x = clamp(raw.x, 0, .98), y = clamp(raw.y, 0, .98);
  const width = clamp(raw.width, .02, 1 - x), height = clamp(raw.height, .02, 1 - y);
  return { x, y, width, height, shape: raw.shape || 'rectangle' };
}

function normalizeStep(raw = {}, duration = state.duration, index = 0) {
  const count = Math.max(1, index + 1);
  const start = clamp(raw.startSec ?? raw.start ?? (duration * index / count), 0, duration || 86400);
  const endDefault = duration ? Math.max(start + .5, duration * (index + 1) / count) : start + 5;
  const end = clamp(raw.endSec ?? raw.end ?? endDefault, start + .1, duration || 86400);
  return {
    id: raw.id || uid(),
    title: String(raw.title || `步骤 ${index + 1}`).slice(0, 40),
    summary: String(raw.summary || raw.description || '').slice(0, 100),
    narration: String(raw.narration || raw.script || '').slice(0, 500),
    startSec: start, endSec: end,
    fontFamily: String(raw.fontFamily || state.typographyDefaults.fontFamily).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 80) || DEFAULT_TYPOGRAPHY.fontFamily,
    titleSize: clamp(raw.titleSize ?? state.typographyDefaults.titleSize, 14, 40),
    descriptionSize: clamp(raw.descriptionSize ?? state.typographyDefaults.descriptionSize, 10, 28),
    cardWidth: raw.cardWidth == null || raw.cardWidth === '' ? null : clamp(raw.cardWidth, 50, 100),
    cardPosition: (raw.cardPosition || raw.position) && Number.isFinite(Number((raw.cardPosition || raw.position).x)) && Number.isFinite(Number((raw.cardPosition || raw.position).y))
      ? { x: clamp((raw.cardPosition || raw.position).x, 0, 1), y: clamp((raw.cardPosition || raw.position).y, 0, 1) }
      : { x: .5, y: raw.cardY != null ? clamp(raw.cardY, 0, 1) : (state.cardPosition === 'top' ? .06 : .78) },
    confidence: ['high', 'medium', 'low', 'manual'].includes(raw.confidence) ? raw.confidence : 'manual',
    evidence: String(raw.evidence || '').slice(0, 300),
    voiceId: 'jianying-xiaojiejie',
    annotations: Array.isArray(raw.annotations) ? raw.annotations.map(normalizeAnnotation) : [],
    clickPoints: dedupeClickPoints((Array.isArray(raw.clickPoints) ? raw.clickPoints : raw.clickPoint ? [raw.clickPoint] : []).filter(point => Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y))).map(point => ({
      id: point.id || uid(), x: clamp(point.x, 0, 1), y: clamp(point.y, 0, 1),
      time: clamp(point.time ?? start, start, end), durationSec: clamp(point.durationSec ?? point.holdSec ?? 1.5, .1, 10),
      freezeFrameId: typeof point.freezeFrameId === 'string' ? point.freezeFrameId : '',
      freezeOffsetSec: Math.max(0, Number(point.freezeOffsetSec) || 0),
      maskRegion: normalizeMaskRegion(point.maskRegion),
      source: point.source === 'default' ? 'default' : 'manual',
    }))),
  };
}

function activeStepAt(time = state.currentTime) {
  if (!state.steps.length) return null;
  return state.steps.find(step => time >= step.startSec && time < step.endSec) || null;
}
function selectedStep() { return state.steps.find(step => step.id === state.activeStepId) || null; }
function clickPointsShareTime(first, second) {
  if (first.freezeFrameId || second.freezeFrameId) {
    return Boolean(first.freezeFrameId && first.freezeFrameId === second.freezeFrameId)
      && Math.abs((Number(first.freezeOffsetSec) || 0) - (Number(second.freezeOffsetSec) || 0)) < .08;
  }
  return Math.abs(Number(first.time) - Number(second.time)) < .08;
}
function dedupeClickPoints(points) {
  const kept = [];
  for (const point of points) {
    if (kept.some(item => clickPointsShareTime(item, point))) continue;
    kept.push(point);
  }
  return kept;
}
function dedupeProjectClickPoints() {
  const seen = [];
  const keep = point => {
    if (seen.some(item => clickPointsShareTime(item, point))) return false;
    seen.push(point);
    return true;
  };
  for (const step of state.steps) step.clickPoints = (step.clickPoints || []).filter(keep);
  state.videoClickPoints = state.videoClickPoints.filter(keep);
}

function normalizeVideoClickPoints(points, duration = state.duration) {
  return dedupeClickPoints((Array.isArray(points) ? points : []).filter(point => Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y))).map(point => ({
    id: point.id || uid(), x: clamp(point.x, 0, 1), y: clamp(point.y, 0, 1),
    time: clamp(point.time ?? 0, 0, duration || 86400), durationSec: clamp(point.durationSec ?? point.holdSec ?? 1.5, .1, 10),
    freezeFrameId: typeof point.freezeFrameId === 'string' ? point.freezeFrameId : '',
    freezeOffsetSec: Math.max(0, Number(point.freezeOffsetSec) || 0),
    maskRegion: normalizeMaskRegion(point.maskRegion),
    source: point.source === 'default' ? 'default' : 'manual',
  })));
}
function attachVideoClickPointsToSteps() {
  if (state.steps.length && state.videoClickPoints.length) {
    for (const point of state.videoClickPoints) {
      const owner = state.steps.find(step => point.time >= step.startSec && point.time < step.endSec) || state.steps[0];
      owner.clickPoints ||= [];
      owner.clickPoints.push(point);
    }
    state.videoClickPoints = [];
  }
  dedupeProjectClickPoints();
}

let saveTimer;
let videoCacheDbPromise;
let stillImageDbPromise;
let voiceAssetDbPromise;
let videoCacheRevision = 0;

function openVideoCacheDb() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('浏览器不支持本地视频缓存。'));
  if (!videoCacheDbPromise) {
    const pending = new Promise((resolve, reject) => {
    const request = indexedDB.open(VIDEO_CACHE_DB_NAME, 3);
    let wasBlocked = false;
    const openWatchdog = setTimeout(() => {
      wasBlocked = true;
      reject(new Error('打开本机素材库超时；可以关闭其他制作台页面后重试。'));
    }, 4000);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(VIDEO_CACHE_STORE)) request.result.createObjectStore(VIDEO_CACHE_STORE, { keyPath: 'id' });
      if (!request.result.objectStoreNames.contains(STILL_IMAGE_CACHE_STORE)) request.result.createObjectStore(STILL_IMAGE_CACHE_STORE, { keyPath: 'mode' });
      if (!request.result.objectStoreNames.contains(PROJECT_STORE)) request.result.createObjectStore(PROJECT_STORE, { keyPath: 'id' });
      if (!request.result.objectStoreNames.contains(PROJECT_ASSET_STORE)) request.result.createObjectStore(PROJECT_ASSET_STORE, { keyPath: 'key' });
    };
    request.onblocked = () => { clearTimeout(openWatchdog); wasBlocked = true; reject(new Error('本机素材库正被另一个制作台页面占用，请关闭其他制作台标签页后重试。')); };
    request.onsuccess = () => {
      clearTimeout(openWatchdog);
      if (wasBlocked) { request.result.close(); return; }
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => { clearTimeout(openWatchdog); reject(request.error || new Error('无法打开本地视频缓存。')); };
    });
    videoCacheDbPromise = pending;
    pending.catch(() => { if (videoCacheDbPromise === pending) videoCacheDbPromise = null; });
  }
  return videoCacheDbPromise;
}

function openStillImageDb() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('浏览器不支持本机图片保存。'));
  if (!stillImageDbPromise) {
    const pending = new Promise((resolve, reject) => {
    const request = indexedDB.open(STILL_IMAGE_DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STILL_IMAGE_STORE)) request.result.createObjectStore(STILL_IMAGE_STORE, { keyPath: 'mode' });
    };
    request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
    request.onerror = () => reject(request.error || new Error('无法打开固定图片库。'));
    request.onblocked = () => reject(new Error('固定图片库正被其他页面占用，请关闭其他制作台页面后重试。'));
    });
    stillImageDbPromise = pending;
    pending.catch(() => { if (stillImageDbPromise === pending) stillImageDbPromise = null; });
  }
  return stillImageDbPromise;
}

function openVoiceAssetDb() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('浏览器不支持本机配音素材保存。'));
  if (!voiceAssetDbPromise) {
    const pending = new Promise((resolve, reject) => {
      const request = indexedDB.open(VOICE_ASSET_DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(VOICE_ASSET_STORE)) request.result.createObjectStore(VOICE_ASSET_STORE, { keyPath: 'key' });
      };
      request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
      request.onerror = () => reject(request.error || new Error('无法打开本机配音素材库。'));
      request.onblocked = () => reject(new Error('本机配音素材库正被其他页面占用。'));
    });
    voiceAssetDbPromise = pending;
    pending.catch(() => { if (voiceAssetDbPromise === pending) voiceAssetDbPromise = null; });
  }
  return voiceAssetDbPromise;
}

function withTimeout(promise, milliseconds, message) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), milliseconds); }),
  ]).finally(() => clearTimeout(timer));
}

function normalizeProjectStatus(value) {
  return PROJECT_STATUS_OPTIONS.some(([status]) => status === value) ? value : 'pending';
}

function readSavedExportDirectory() {
  try {
    const saved = JSON.parse(localStorage.getItem(EXPORT_DIRECTORY_KEY) || 'null');
    return saved && typeof saved.path === 'string' && saved.path.startsWith('/') && typeof saved.name === 'string'
      ? { path: saved.path, name: saved.name }
      : null;
  } catch { return null; }
}

function readExportHistory() {
  try {
    const records = JSON.parse(localStorage.getItem(EXPORT_HISTORY_KEY) || '[]');
    return Array.isArray(records) ? records.filter(item => item && item.id).map(item => ({
      id: String(item.id), exportedAt: Number(item.exportedAt) || 0,
      projectTitle: String(item.projectTitle || '未命名教程'), fileName: String(item.fileName || ''),
      location: String(item.location || '浏览器默认下载位置'),
      locationPath: String(item.locationPath || ''),
      status: Object.hasOwn(EXPORT_STATUS_OPTIONS, item.status) ? item.status : 'failure',
      detail: String(item.detail || ''),
    })).sort((a, b) => b.exportedAt - a.exportedAt) : [];
  } catch { return []; }
}

function saveExportHistoryRecord(record) {
  const records = [record, ...readExportHistory()].slice(0, 100);
  try { localStorage.setItem(EXPORT_HISTORY_KEY, JSON.stringify(records)); }
  catch { toast('导出已结束，但本机导出记录无法保存。', 'warn'); }
}

function renderExportHistory() {
  const records = readExportHistory();
  const list = $('#export-history-list');
  list.innerHTML = records.length ? records.map(record => `
    <article class="export-history-row">
      <div class="export-history-file"><strong>${esc(record.fileName || '未命名视频.mp4')}</strong></div>
      <time datetime="${new Date(record.exportedAt).toISOString()}">${new Date(record.exportedAt).toLocaleString()}</time>
      <button class="export-history-location" type="button" data-export-open-location="${esc(record.id)}" title="点击在 Finder 中打开对应文件夹">${esc(record.location)}</button>
      <span class="export-history-status is-${record.status}">${EXPORT_STATUS_OPTIONS[record.status]}</span>
      ${record.detail ? `<small class="export-history-detail" title="${esc(record.detail)}">${esc(record.detail)}</small>` : ''}
    </article>`).join('') : '<p class="export-history-empty">还没有导出记录。</p>';
  $('#export-history-dialog').showModal();
}

async function openExportHistoryLocation(record) {
  let directoryPath = record.locationPath;
  const isDefaultDownloads = record.location === '浏览器默认下载位置';
  if (!directoryPath && !isDefaultDownloads) {
    const selected = await requestApi('/api/export-directory/choose', { method: 'POST' });
    if (selected.cancelled) return;
    const expectedName = record.location.replace(/^所选文件夹：\s*/, '').trim().normalize('NFC');
    if (String(selected.name || '').normalize('NFC') !== expectedName) {
      return toast(`请选择记录对应的文件夹“${expectedName}”。`, 'warn');
    }
    directoryPath = selected.path;
    const records = readExportHistory().map(item => item.id === record.id ? { ...item, locationPath: directoryPath } : item);
    try { localStorage.setItem(EXPORT_HISTORY_KEY, JSON.stringify(records)); }
    catch { toast('文件夹路径无法写入导出记录。', 'warn'); }
  }
  await requestApi('/api/export-directory/open', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(directoryPath ? { path: directoryPath } : { defaultDownloads: true }),
  });
  toast('已在 Finder 中打开导出文件夹。', 'success');
}

async function askExportConflictChoice(filename) {
  const dialog = $('#export-conflict-dialog');
  $('#export-conflict-filename').textContent = filename;
  dialog.returnValue = '';
  const closed = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
  dialog.showModal();
  await closed;
  return dialog.returnValue === 'replace' || dialog.returnValue === 'rename' ? dialog.returnValue : 'cancel';
}

function readProjectIndex() {
  try {
    const value = JSON.parse(localStorage.getItem(PROJECT_INDEX_KEY) || '[]');
    return Array.isArray(value) ? value.filter(item => item?.id).map(item => ({
      id: String(item.id), title: String(item.title || '未命名教程'), updatedAt: Number(item.updatedAt) || 0,
      createdAt: Number(item.createdAt) || Number(item.updatedAt) || Date.now(), status: normalizeProjectStatus(item.status),
      videoName: String(item.videoName || ''), duration: Number(item.duration) || 0, size: Number(item.size) || 0,
    })) : [];
  } catch { return []; }
}

function projectOutputDuration(project = {}) {
  const sourceDuration = Math.max(0, Number(project.duration) || 0);
  const rawRanges = Array.isArray(project.trimRanges) && project.trimRanges.length
    ? project.trimRanges
    : sourceDuration > 0 ? [{ startSec: project.trimStartSec ?? 0, endSec: project.trimEndSec ?? sourceDuration }] : [];
  const ranges = rawRanges.map(range => ({ startSec: clamp(range.startSec, 0, sourceDuration), endSec: clamp(range.endSec, 0, sourceDuration) }))
    .filter(range => range.endSec > range.startSec).sort((a, b) => a.startSec - b.startSec);
  const speedSegments = (Array.isArray(project.speedSegments) ? project.speedSegments : [])
    .map(segment => ({ startSec: Number(segment.startSec) || 0, endSec: Number(segment.endSec) || 0, rate: clamp(segment.rate, .1, 8) }))
    .filter(segment => segment.endSec > segment.startSec).sort((a, b) => a.startSec - b.startSec);
  let mainDuration = 0;
  for (const range of ranges) {
    let cursor = range.startSec;
    for (const segment of speedSegments) {
      const start = Math.max(cursor, range.startSec, segment.startSec);
      const end = Math.min(range.endSec, segment.endSec);
      if (end <= start) continue;
      if (start > cursor) mainDuration += start - cursor;
      mainDuration += (end - start) / segment.rate;
      cursor = end;
      if (cursor >= range.endSec) break;
    }
    if (cursor < range.endSec) mainDuration += range.endSec - cursor;
  }
  const freezes = Array.isArray(project.freezeFrames) ? project.freezeFrames : [];
  mainDuration += freezes.reduce((sum, frame) => {
    const time = Number(frame.time), duration = Number(frame.durationSec) || 0;
    return ranges.some(range => time >= range.startSec && time < range.endSec) ? sum + Math.max(0, duration) : sum;
  }, 0);
  const introDuration = project.intro?.name ? Math.max(0, Number(project.intro.durationSec) || 0) : 0;
  const outroDuration = project.outro?.name ? Math.max(0, Number(project.outro.durationSec) || 0) : 0;
  return introDuration + mainDuration + outroDuration;
}

function writeProjectIndex(projects) {
  try { localStorage.setItem(PROJECT_INDEX_KEY, JSON.stringify(projects)); return true; }
  catch { toast('本机项目列表无法保存，请检查浏览器可用空间。', 'error'); return false; }
}

async function initializeProjectLibrary() {
  let projects = readProjectIndex();
  let activeId = '';
  let migrationRecord = null;
  try { activeId = localStorage.getItem(ACTIVE_PROJECT_KEY) || ''; } catch {}
  if (!projects.length) {
    let legacy = null;
    try { legacy = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
    activeId = uid();
    const createdAt = Date.now();
    projects = [{ id: activeId, title: String(legacy?.title || '未命名教程'), createdAt, updatedAt: createdAt, status: 'pending' }];
    if (legacy) {
      try { localStorage.setItem(`${PROJECT_SNAPSHOT_PREFIX}${activeId}`, JSON.stringify(legacy)); } catch {}
      migrationRecord = { id: activeId, title: projects[0].title, updatedAt: projects[0].updatedAt, project: legacy };
    }
    writeProjectIndex(projects);
  }
  if (!projects.some(item => item.id === activeId)) activeId = projects[0].id;
  state.projectId = activeId;
  try { localStorage.setItem(ACTIVE_PROJECT_KEY, activeId); } catch {}
  if (migrationRecord) void withTimeout(putProjectRecord(migrationRecord), 5000, '迁移本机项目超时。').catch(() => {});
  let project = await getProjectSnapshot(activeId);
  if (!project && projects.length === 1) {
    try { project = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
  }
  return project;
}

function updateProjectIndexEntry(projectId, project = snapshot()) {
  const projects = readProjectIndex();
  const index = projects.findIndex(item => item.id === projectId);
  const previous = projects[index];
  const title = String(project.title || '未命名教程');
  const entry = {
    id: projectId, title, isCopy: previous?.isCopy === true || project.isCopy === true || /(?:\s-\s副本)+$/.test(title), createdAt: previous?.createdAt || previous?.updatedAt || Date.now(), updatedAt: Date.now(), status: previous?.status || 'pending',
    videoName: String(project.videoName || ''), duration: projectOutputDuration(project),
    size: (project.videoClips || []).reduce((sum, clip) => sum + (Number(clip.size) || 0), 0),
  };
  if (index >= 0) projects[index] = entry;
  else projects.push(entry);
  writeProjectIndex(projects);
  const card = [...$('#project-library-list').querySelectorAll('[data-library-project]')].find(item => item.dataset.libraryProject === projectId);
  if (card) {
    const title = entry.title || '未命名教程';
    card.querySelector('[data-project-cover-title]').textContent = title;
    card.querySelector('[data-project-title]').textContent = `${title}${projectId === state.projectId ? ' · 当前' : ''}`;
  }
}

function saveProjectOutputDuration(projectId, duration) {
  const projects = readProjectIndex();
  const project = projects.find(item => item.id === projectId);
  if (!project || Math.abs(project.duration - duration) < .05) return;
  project.duration = duration;
  writeProjectIndex(projects);
}

function queueProjectSnapshotSave(project = snapshot(), projectId = state.projectId) {
  if (!projectId) return Promise.resolve();
  updateProjectIndexEntry(projectId, project);
  try { localStorage.setItem(ACTIVE_PROJECT_KEY, projectId); } catch {}
  let localPersisted = false;
  try { localStorage.setItem(`${PROJECT_SNAPSHOT_PREFIX}${projectId}`, JSON.stringify(project)); localPersisted = true; }
  catch { /* IndexedDB can hold snapshots larger than localStorage. */ }
  const record = { id: projectId, title: String(project.title || '未命名教程'), updatedAt: Date.now(), project };
  state.projectSaveQueue = state.projectSaveQueue.catch(() => {}).then(async () => {
    let databasePersisted = false;
    try { await putProjectRecord(record); databasePersisted = true; } catch {}
    if (!databasePersisted && !localPersisted) throw new Error('项目进度无法写入本机存储。');
    return true;
  }).catch(() => { toast('项目进度保存失败，请检查本机浏览器存储空间。', 'error'); return false; });
  return state.projectSaveQueue;
}

async function getProjectSnapshot(projectId) {
  try {
    const local = JSON.parse(localStorage.getItem(`${PROJECT_SNAPSHOT_PREFIX}${projectId}`) || 'null');
    if (local) return local;
  } catch {}
  const record = await withTimeout(readProjectRecord(projectId), 5000, '读取本机项目超时。').catch(() => null);
  if (record?.project) return record.project;
  return null;
}

async function writeVideoCache(clips, projectId = state.projectId) {
  const revision = ++videoCacheRevision;
  const db = await openVideoCacheDb();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(VIDEO_CACHE_STORE, 'readwrite');
    const store = transaction.objectStore(VIDEO_CACHE_STORE);
    for (const clip of clips) if (clip.file) store.put({ id: clip.id, projectId, file: clip.file });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('无法暂存本地视频。'));
    transaction.onabort = () => reject(transaction.error || new Error('本地视频暂存已中断。'));
  });
  if (revision !== videoCacheRevision) return;
  const keep = new Set(clips.map(clip => clip.id));
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(VIDEO_CACHE_STORE, 'readwrite');
    const cursorRequest = transaction.objectStore(VIDEO_CACHE_STORE).openCursor();
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) return;
      if (cursor.value?.projectId === projectId && !keep.has(cursor.key)) cursor.delete();
      cursor.continue();
    };
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('无法整理本机项目视频缓存。'));
  });
}

function putProjectRecord(record) {
  return openVideoCacheDb().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(PROJECT_STORE, 'readwrite');
    transaction.objectStore(PROJECT_STORE).put(record);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('无法保存本机项目。'));
  }));
}

function readProjectRecord(id) {
  return openVideoCacheDb().then(db => new Promise((resolve, reject) => {
    const request = db.transaction(PROJECT_STORE, 'readonly').objectStore(PROJECT_STORE).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error('无法读取本机项目。'));
  }));
}

async function readProjectAsset(projectId, kind, itemId = '') {
  const key = `${projectId}:${kind}:${itemId}`;
  if (kind === 'voice-segment') {
    const db = await openVoiceAssetDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(VOICE_ASSET_STORE, 'readonly').objectStore(VOICE_ASSET_STORE).get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('无法读取生成配音。'));
    });
  }
  const db = await openVideoCacheDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(PROJECT_ASSET_STORE, 'readonly').objectStore(PROJECT_ASSET_STORE).get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error('无法读取项目素材。'));
  });
}

async function writeProjectAsset(projectId, kind, itemId, file, name = file?.name || '') {
  if (!projectId || !file) return;
  if (kind === 'voice-segment') {
    const db = await openVoiceAssetDb();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(VOICE_ASSET_STORE, 'readwrite');
      transaction.objectStore(VOICE_ASSET_STORE).put({ key: `${projectId}:${kind}:${itemId}`, projectId, kind, itemId, name, file });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('生成配音无法保存到本机。'));
    });
    return;
  }
  const db = await openVideoCacheDb();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(PROJECT_ASSET_STORE, 'readwrite');
    transaction.objectStore(PROJECT_ASSET_STORE).put({ key: `${projectId}:${kind}:${itemId}`, projectId, kind, itemId, name, file });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('项目素材无法保存到本机。'));
  });
}

async function deleteProjectAsset(projectId, kind, itemId = '') {
  if (!projectId) return;
  if (kind === 'voice-segment') {
    const db = await openVoiceAssetDb();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(VOICE_ASSET_STORE, 'readwrite');
      transaction.objectStore(VOICE_ASSET_STORE).delete(`${projectId}:${kind}:${itemId}`);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('无法清理生成配音。'));
    });
    return;
  }
  const db = await openVideoCacheDb();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(PROJECT_ASSET_STORE, 'readwrite');
    transaction.objectStore(PROJECT_ASSET_STORE).delete(`${projectId}:${kind}:${itemId}`);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('无法清理已移除的项目素材。'));
  });
}

async function persistProjectAssets(projectId = state.projectId) {
  if (!projectId) return;
  const writes = [];
  if (state.intro.file) writes.push(writeProjectAsset(projectId, 'still', 'intro', state.intro.file, state.intro.name));
  if (state.outro.file) writes.push(writeProjectAsset(projectId, 'still', 'outro', state.outro.file, state.outro.name));
  if (state.globalAudioFile) writes.push(writeProjectAsset(projectId, 'global-audio', '', state.globalAudioFile));
  for (const [stepId, file] of state.stepAudioFiles) writes.push(writeProjectAsset(projectId, 'step-audio', stepId, file));
  for (const [segmentId, file] of state.voiceSegmentFiles) writes.push(writeProjectAsset(projectId, 'voice-segment', segmentId, file));
  await Promise.all(writes);
}

async function copyProjectVideoCache(sourceClips, destinationProjectId) {
  if (!sourceClips.length) return;
  const cachedClips = await readCachedVideoClips(sourceClips);
  if (cachedClips.some(clip => !clip.file)) throw new Error('原项目的视频缓存不完整，无法复制视频素材。请先打开原项目并重新选择缺失的视频片段。');
  const destinationClips = sourceClips.map(clip => ({ ...clip, id: uid() }));
  const db = await openVideoCacheDb();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(VIDEO_CACHE_STORE, 'readwrite');
    const store = transaction.objectStore(VIDEO_CACHE_STORE);
    cachedClips.forEach((clip, index) => store.put({ id: destinationClips[index].id, projectId: destinationProjectId, file: clip.file }));
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('复制项目视频素材失败。'));
    transaction.onabort = () => reject(transaction.error || new Error('复制项目视频素材已中断。'));
  });
  return destinationClips;
}

async function copyProjectAssets(sourceProjectId, destinationProjectId, project) {
  const missing = [];
  const copyAsset = async (kind, itemId, label) => {
    const asset = await readProjectAsset(sourceProjectId, kind, itemId).catch(() => null);
    if (!asset?.file) { missing.push(label); return; }
    await writeProjectAsset(destinationProjectId, kind, itemId, asset.file, asset.name || asset.file.name);
  };
  if (project.intro?.name && !project.intro.defaultImageApplied) await copyAsset('still', 'intro', '片头图片');
  if (project.outro?.name && !project.outro.defaultImageApplied) await copyAsset('still', 'outro', '片尾图片');
  if (project.globalAudioName) await copyAsset('global-audio', '', '全局配音');
  for (const stepId of Object.keys(project.stepAudioNames || {})) await copyAsset('step-audio', stepId, `步骤配音 ${stepId}`);
  for (const segment of project.voiceSegments || []) {
    if (segment.audioName || Number(segment.audioDurationSec) > 0) await copyAsset('voice-segment', segment.id, `分段配音 ${segment.audioName || segment.id}`);
  }
  return missing;
}

async function duplicateProject(projectId) {
  const button = [...$('#project-library-list').querySelectorAll('[data-project-copy]')].find(item => item.dataset.projectCopy === projectId);
  if (button) button.disabled = true;
  let copyId = '';
  let copy = null;
  let copyIndexed = false;
  try {
    if (projectId === state.projectId) {
      clearTimeout(saveTimer);
      if (!await queueProjectSnapshotSave(snapshot(), projectId)) throw new Error('原项目保存失败，暂时无法复制。');
      await persistProjectAssets(projectId);
      if (state.videoClips.some(clip => clip.file)) await writeVideoCache(state.videoClips, projectId);
    }
    const source = await getProjectSnapshot(projectId);
    if (!source) throw new Error('原项目保存数据无法读取，暂时无法复制。');
    const createdAt = Date.now(); copyId = uid();
    copy = JSON.parse(JSON.stringify(source));
    const sourceClips = Array.isArray(source.videoClips) ? source.videoClips : [];
    if (source.videoName && !sourceClips.length) throw new Error('原项目缺少片段清单，无法复制视频素材。');
    const copiedClips = await copyProjectVideoCache(sourceClips, copyId);
    const suffix = ' - 副本';
    copy.projectId = copyId;
    copy.title = `${String(source.title || '未命名教程').slice(0, 60 - suffix.length)}${suffix}`;
    copy.isCopy = true;
    copy.titleManuallyEdited = true;
    copy.videoClips = copiedClips || [];
    const missingAssets = await copyProjectAssets(projectId, copyId, source);
    await putProjectRecord({ id: copyId, title: copy.title, updatedAt: createdAt, project: copy });
    try { localStorage.setItem(`${PROJECT_SNAPSHOT_PREFIX}${copyId}`, JSON.stringify(copy)); } catch {}
    const projects = readProjectIndex();
    projects.unshift({ id: copyId, title: copy.title, isCopy: true, createdAt, updatedAt: createdAt, status: 'pending', videoName: copy.videoName || '', duration: projectOutputDuration(copy), size: copy.videoClips.reduce((sum, clip) => sum + (Number(clip.size) || 0), 0) });
    if (!writeProjectIndex(projects)) throw new Error('副本已准备好，但项目列表无法保存；请检查本机存储空间。');
    copyIndexed = true;
    renderProjectLibrary();
    toast(missingAssets.length
      ? `项目副本已创建；${missingAssets.join('、')}的本机缓存缺失，打开副本后需要重新选择。`
      : `项目副本“${copy.title}”已创建。` , missingAssets.length ? 'warn' : 'success');
  } catch (error) {
    if (copyId && !copyIndexed) await deleteProjectData(copyId, copy).catch(() => {});
    toast(error.message || '复制项目失败。', 'error');
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function deleteProjectData(projectId, project) {
  const db = await openVideoCacheDb();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction([PROJECT_STORE, PROJECT_ASSET_STORE, VIDEO_CACHE_STORE], 'readwrite');
    transaction.objectStore(PROJECT_STORE).delete(projectId);
    const assets = transaction.objectStore(PROJECT_ASSET_STORE), cursorRequest = assets.openCursor();
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) return;
      if (cursor.value?.projectId === projectId) cursor.delete();
      cursor.continue();
    };
    const clips = transaction.objectStore(VIDEO_CACHE_STORE), clipCursor = clips.openCursor();
    clipCursor.onsuccess = () => {
      const cursor = clipCursor.result;
      if (!cursor) return;
      if (cursor.value?.projectId === projectId) cursor.delete();
      cursor.continue();
    };
    for (const clip of project?.videoClips || []) if (clip.id) clips.delete(clip.id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('无法删除本机项目数据。'));
  });
  await deleteVoiceAssetsForProject(projectId).catch(() => {});
  try { localStorage.removeItem(`${PROJECT_SNAPSHOT_PREFIX}${projectId}`); } catch {}
}

async function deleteVoiceAssetsForProject(projectId) {
  const db = await openVoiceAssetDb();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(VOICE_ASSET_STORE, 'readwrite');
    const request = transaction.objectStore(VOICE_ASSET_STORE).openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      if (cursor.value?.projectId === projectId) cursor.delete();
      cursor.continue();
    };
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('无法清理本机配音素材。'));
  });
}

async function deleteProjectAssetsAndClips(projectId, projectClips = []) {
  if (!projectId) return;
  const db = await openVideoCacheDb();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction([PROJECT_ASSET_STORE, VIDEO_CACHE_STORE], 'readwrite');
    const assets = transaction.objectStore(PROJECT_ASSET_STORE), assetCursor = assets.openCursor();
    assetCursor.onsuccess = () => {
      const cursor = assetCursor.result;
      if (!cursor) return;
      if (cursor.value?.projectId === projectId) cursor.delete();
      cursor.continue();
    };
    const videos = transaction.objectStore(VIDEO_CACHE_STORE), videoCursor = videos.openCursor();
    videoCursor.onsuccess = () => {
      const cursor = videoCursor.result;
      if (!cursor) return;
      if (cursor.value?.projectId === projectId) cursor.delete();
      cursor.continue();
    };
    for (const clip of projectClips) if (clip.id) videos.delete(clip.id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('无法清理本机项目素材。'));
  });
  await deleteVoiceAssetsForProject(projectId).catch(() => {});
}

let projectLibraryRenderRevision = 0;
let projectLibrarySelectionMode = false;
let projectBulkCopyInProgress = false;
const selectedProjectLibraryIds = new Set();
let projectStatusMenuProjectId = '';

function projectCoverCrop(imageWidth, imageHeight, canvasWidth, canvasHeight) {
  const aspect = canvasWidth / canvasHeight;
  if (imageWidth / imageHeight > aspect) {
    const sourceWidth = imageHeight * aspect;
    return { x: (imageWidth - sourceWidth) / 2, y: 0, width: sourceWidth, height: imageHeight };
  }
  const sourceHeight = imageWidth / aspect;
  return { x: 0, y: 0, width: imageWidth, height: sourceHeight };
}

function wrapProjectCoverText(context, value, maxWidth) {
  const lines = [];
  for (const rawLine of String(value || '').split(/\r?\n/)) {
    let line = '';
    for (const character of rawLine) {
      const candidate = line + character;
      if (line && context.measureText(candidate).width > maxWidth) { lines.push(line); line = character; }
      else line = candidate;
    }
    lines.push(line);
  }
  return lines;
}

function drawProjectCoverText(context, value, x, y, maxWidth, fontSize, color, family, { bold = false, italic = false, align = 'left', lineHeight = 1.25 } = {}) {
  if (!String(value || '').trim()) return;
  context.save();
  context.font = `${italic ? 'italic ' : 'normal '}${bold ? '700' : '400'} ${fontSize}px ${family}`;
  context.fillStyle = color; context.textAlign = align; context.textBaseline = 'middle';
  const lines = wrapProjectCoverText(context, value, maxWidth), totalHeight = fontSize * lineHeight * lines.length;
  const centerY = y;
  lines.forEach((line, index) => context.fillText(line, x, centerY - totalHeight / 2 + fontSize * lineHeight * (index + .5), maxWidth));
  context.restore();
}

function drawProjectCoverRichTitle(context, text, ranges, x, y, maxWidth, fontSize, color, family, { bold = false, italic = false, lineHeight = 1.25 } = {}) {
  const value = String(text || '');
  if (!value.trim()) return;
  context.save(); context.font = `${italic ? 'italic ' : 'normal '}${bold ? '700' : '400'} ${fontSize}px ${family}`; context.textBaseline = 'middle';
  const colors = normalizeIntroTitleColorRanges(ranges, value), lines = [];
  let lineStart = 0, line = '', lineWidth = 0, offset = 0;
  for (const character of value) {
    if (character === '\n') { lines.push({ start: lineStart, end: offset, width: lineWidth }); lineStart = offset + 1; line = ''; lineWidth = 0; offset += character.length; continue; }
    const width = context.measureText(line + character).width;
    if (line && width > maxWidth) { lines.push({ start: lineStart, end: offset, width: lineWidth }); lineStart = offset; line = character; lineWidth = context.measureText(character).width; }
    else { line += character; lineWidth = width; }
    offset += character.length;
  }
  lines.push({ start: lineStart, end: offset, width: lineWidth });
  const totalHeight = fontSize * lineHeight * lines.length;
  for (const [lineIndex, lineInfo] of lines.entries()) {
    let cursorX = x - lineInfo.width / 2;
    for (const character of value.slice(lineInfo.start, lineInfo.end)) {
      const runColor = colors.find(range => lineInfo.start >= range.start && lineInfo.start < range.end)?.color || color;
      context.fillStyle = runColor;
      context.fillText(character, cursorX, y - totalHeight / 2 + fontSize * lineHeight * (lineIndex + .5));
      cursorX += context.measureText(character).width;
      lineInfo.start += character.length;
    }
  }
  context.restore();
}

function drawProjectCoverModules(context, project, imageWidth, imageHeight) {
  const sections = Array.isArray(project.intro?.sections) ? project.intro.sections : [];
  const drawCard = (layout, style, kind, drawContent, showBackground = true, showDivider = false) => {
    if (!layout || !style) return;
    const x = Number(layout.x) / 100 * imageWidth, y = Number(layout.y) / 100 * imageHeight;
    const width = Number(layout.width) / 100 * imageWidth, height = Number(layout.height) / 100 * imageHeight;
    if (width <= 0 || height <= 0) return;
    context.save(); context.beginPath(); context.roundRect(x, y, width, height, Math.min(width, height) * .06);
    if (!showBackground) {
      // Keep text placement and module geometry while omitting the card treatment.
    } else if (kind === 'flow') {
      const gradient = context.createLinearGradient(x, y, x + width, y + height);
      gradient.addColorStop(0, 'rgba(249,252,255,.98)'); gradient.addColorStop(.52, 'rgba(237,245,255,.96)'); gradient.addColorStop(1, 'rgba(255,255,255,.98)');
      context.shadowColor = 'rgba(82,119,177,.13)'; context.shadowBlur = 18 * imageWidth / 1088; context.shadowOffsetY = 7 * imageWidth / 1088;
      context.fillStyle = gradient;
    } else context.fillStyle = kind === 'scene' ? 'rgba(247,246,255,.94)' : kind === 'reminder' || kind === 'legacy' ? 'rgba(238,243,249,.96)' : 'rgba(255,255,255,.96)';
    if (showBackground) {
      context.fill(); context.shadowColor = 'transparent'; context.shadowBlur = 0; context.shadowOffsetY = 0;
      context.strokeStyle = kind === 'flow' ? 'rgba(212,225,243,.98)' : 'rgba(222,226,236,.96)'; context.lineWidth = Math.max(1, imageWidth / 1088); context.stroke();
    }
    if (showDivider) {
      context.beginPath(); context.moveTo(x + width * .05, y + height * .2); context.lineTo(x + width * .95, y + height * .2);
      context.strokeStyle = 'rgba(212,220,232,.95)'; context.lineWidth = Math.max(1, imageWidth / 1088); context.stroke();
    }
    drawContent(x, y, width, height, Number(style.fontSize) || 28, style.color || '#555b6c'); context.restore();
  };
  const family = normalizeIntroContentFont(project.intro?.pointsFontFamily, project.intro?.pointsFontVersion);
  for (const section of sections) {
    if (section.type === 'flow') {
      const steps = (Array.isArray(section.steps) ? section.steps : []).filter(step => String(step.title || '').trim() || String(step.detail || '').trim());
      steps.forEach((step, index) => drawCard(step.layout, section.style || step.style, 'flow', (x, y, width, height, size, color) => {
        const circleRadius = size * 1.1, circleX = x - size * .1, circleY = y + height / 2;
        context.save(); context.beginPath(); context.arc(circleX, circleY, circleRadius, 0, Math.PI * 2);
        const badgeGradient = context.createLinearGradient(circleX - circleRadius, circleY - circleRadius, circleX + circleRadius, circleY + circleRadius);
        badgeGradient.addColorStop(0, '#5989ed'); badgeGradient.addColorStop(.5, '#7581ed'); badgeGradient.addColorStop(1, '#ad79e3');
        context.fillStyle = badgeGradient; context.shadowColor = 'rgba(72,83,193,.22)'; context.shadowBlur = 9 * imageWidth / 1088; context.shadowOffsetY = 3 * imageWidth / 1088; context.fill(); context.restore();
        drawProjectCoverText(context, String(index + 1).padStart(2, '0'), circleX, circleY, circleRadius * 1.7, size * .68, '#ffffff', family, { bold: true, align: 'center' });
        const textLeft = x + size + clamp(step.textGap ?? section.textGap ?? 12, 0, 200), textRight = x + width - size * .56;
        const centered = section.textAlign === 'center', textX = centered ? (textLeft + textRight) / 2 : textLeft;
        const maxWidth = Math.max(1, textRight - textLeft), align = centered ? 'center' : 'left';
        if (String(step.title || '').trim()) drawProjectCoverText(context, step.title, textX, y + height * .36, maxWidth, size * .86, color, family, { bold: true, align });
        if (String(step.detail || '').trim()) drawProjectCoverText(context, step.detail, textX, y + height * .70, maxWidth, size * .72, color, family, { align });
      }, section.showBackground !== false));
      continue;
    }
    const kind = section.type === 'scene' ? 'scene' : section.type === 'legacy' ? 'legacy' : 'reminder';
    if (!String(section.body || '').trim()) continue;
    const family = INTRO_FONT_CHOICES.some(([fontFamily]) => fontFamily === section.style?.fontFamily) ? section.style.fontFamily : normalizeIntroContentFont(project.intro?.pointsFontFamily, project.intro?.pointsFontVersion);
    drawCard(section.layout, section.style, kind, (x, y, width, height, size, color) => {
      const padding = size * .72, headingVisible = section.showHeading && String(section.heading || '').trim();
      if (headingVisible) drawProjectCoverText(context, section.heading, x + padding, y + (section.showDivider ? height * .38 : padding + size * .46), width - padding * 2, size * .92, color, family, { bold: true });
      const bodyCenter = y + (headingVisible ? (section.showDivider ? height * .70 : padding + size * 1.55) : section.showDivider ? height * .6 : height / 2);
      drawProjectCoverText(context, `${section.type === 'scene' && section.indentStart ? '　　' : ''}${section.body}`, x + padding, bodyCenter, width - padding * 2, size * .84, color, family);
    }, section.showBackground !== false, section.showDivider === true);
  }
}

function renderProjectOutputCover(source, project, includeIntro) {
  const canvas = document.createElement('canvas'); canvas.width = 480; canvas.height = 300;
  const context = canvas.getContext('2d');
  if (!context) return '';
  context.fillStyle = '#1e2028'; context.fillRect(0, 0, canvas.width, canvas.height);
  const crop = projectCoverCrop(source.videoWidth || source.naturalWidth, source.videoHeight || source.naturalHeight, canvas.width, canvas.height);
  context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
  if (includeIntro) {
    const sourceWidth = source.videoWidth || source.naturalWidth, sourceHeight = source.videoHeight || source.naturalHeight;
    const scale = canvas.width / crop.width;
    context.save(); context.scale(scale, scale); context.translate(-crop.x, -crop.y);
    const intro = project.intro || {}, titleFamily = normalizeIntroFontFamily(intro.textFontFamily);
    const titleX = Number(intro.textX ?? 50) / 100 * sourceWidth, titleY = Number(intro.textY ?? 39) / 100 * sourceHeight;
    drawProjectCoverRichTitle(context, intro.text, intro.textColorRanges, titleX, titleY, sourceWidth * .86, Number(intro.textSize) || 72, intro.textColor || '#5b4bb7', titleFamily, { bold: intro.textBold !== false, italic: intro.textItalic !== false });
    drawProjectCoverModules(context, project, sourceWidth, sourceHeight);
    context.restore();
  }
  return canvas.toDataURL('image/jpeg', .78);
}

async function captureProjectStillCover(file, project) {
  const url = URL.createObjectURL(file), image = new Image();
  try { image.src = url; await withTimeout(image.decode(), 8000, '读取片头封面图片超时。'); return renderProjectOutputCover(image, project, true); }
  finally { image.removeAttribute('src'); URL.revokeObjectURL(url); }
}

async function captureProjectVideoCover(file, sourceTime = 0) {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = url;
  const waitFor = (eventName, timeoutMessage) => withTimeout(new Promise((resolve, reject) => {
    const cleanup = () => { video.removeEventListener(eventName, onEvent); video.removeEventListener('error', onError); };
    const onEvent = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); reject(new Error('无法读取视频首帧。')); };
    video.addEventListener(eventName, onEvent, { once: true });
    video.addEventListener('error', onError, { once: true });
  }), 8000, timeoutMessage);
  try {
    video.load();
    if (video.readyState < HTMLMediaElement.HAVE_METADATA) await waitFor('loadedmetadata', '读取视频信息超时。');
    if (Math.abs(video.currentTime - sourceTime) > .02) {
      const seeked = waitFor('seeked', '定位视频首帧超时。');
      video.currentTime = clamp(sourceTime, 0, Math.max(0, video.duration - .02));
      await seeked;
    }
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) await waitFor('loadeddata', '读取视频首帧超时。');
    if (Math.abs(video.currentTime - sourceTime) > .02) {
      const seeked = waitFor('seeked', '定位视频首帧超时。');
      video.currentTime = clamp(sourceTime, 0, Math.max(0, video.duration - .02));
      await seeked;
    }
    if (typeof video.requestVideoFrameCallback === 'function') {
      await withTimeout(new Promise(resolve => video.requestVideoFrameCallback(() => resolve())), 1200, '等待视频首帧解码超时。').catch(() => {});
    }
    if (!video.videoWidth || !video.videoHeight) return '';
    return renderProjectOutputCover(video, {}, false);
  } finally {
    video.removeAttribute('src'); video.load(); URL.revokeObjectURL(url);
  }
}

async function hydrateProjectCard(card, project, revision) {
  let saved;
  try { saved = await withTimeout(getProjectSnapshot(project.id), 8000, '读取项目保存数据超时。'); }
  catch { saved = null; }
  if (revision !== projectLibraryRenderRevision || !card.isConnected) return;
  const title = String(saved?.title || project.title || '未命名教程');
  card.classList.toggle('is-copy', project.isCopy === true || saved?.isCopy === true || /(?:\s-\s副本)+$/.test(title));
  card.querySelector('[data-project-cover-title]').textContent = title;
  card.querySelector('[data-project-title]').textContent = `${title}${project.id === state.projectId ? ' · 当前' : ''}`;
  const clips = Array.isArray(saved?.videoClips) ? saved.videoClips : [];
  const size = clips.reduce((sum, clip) => sum + (Number(clip.size) || 0), 0) || project.size;
  const duration = saved ? projectOutputDuration(saved) : Number(project.duration) || 0;
  card.querySelector('[data-project-meta]').textContent = clips.length
    ? `${(size / 1048576).toFixed(1)} MB  ·  ${timeText(duration)}  ·  ${clips.length} 段视频`
    : project.videoName ? `${(size / 1048576).toFixed(1)} MB  ·  ${timeText(duration)}` : '尚未导入视频';
  if (saved) saveProjectOutputDuration(project.id, duration);
}

function renderProjectLibrary() {
  const revision = ++projectLibraryRenderRevision;
  const projects = readProjectIndex().sort((a, b) => b.updatedAt - a.updatedAt);
  writeProjectIndex(projects);
  renderProjectStats(projects);
  const list = $('#project-library-list');
  list.innerHTML = projects.map(project => {
    const status = normalizeProjectStatus(project.status);
    const statusLabel = PROJECT_STATUS_OPTIONS.find(([value]) => value === status)?.[1] || '待剪辑';
    return `
    <article class="project-library-card${project.isCopy === true || /(?:\s-\s副本)+$/.test(String(project.title || '')) ? ' is-copy' : ''}${selectedProjectLibraryIds.has(project.id) ? ' is-selected' : ''}" data-library-project="${esc(project.id)}" data-status="${status}" aria-label="项目：${esc(project.title || '未命名教程')}，状态：${statusLabel}" tabindex="0">
      <label class="project-select-card" aria-label="选择项目 ${esc(project.title || '未命名教程')}"><input type="checkbox" data-project-select="${esc(project.id)}" ${selectedProjectLibraryIds.has(project.id) ? 'checked' : ''} ${project.id === state.projectId ? 'disabled' : ''}><span></span></label>
      <div class="project-cover-wrap">
        <div class="project-cover-title" data-project-cover-title>${esc(project.title || '未命名教程')}</div>
      </div>
      <div class="project-library-copy"><strong data-project-title>${esc(project.title || '未命名教程')}${project.id === state.projectId ? ' · 当前' : ''}</strong><small data-project-meta>${project.size && project.duration ? `${(project.size / 1048576).toFixed(1)} MB  ·  ${timeText(project.duration)}` : project.videoName ? '正在读取视频信息' : '尚未导入视频'}</small><small>${project.updatedAt ? new Date(project.updatedAt).toLocaleString() : '本机项目'}</small></div>
      <div class="project-card-actions"><button class="secondary-button project-open-button" type="button" data-project-open="${esc(project.id)}">${project.id === state.projectId ? '正在编辑' : '打开项目'}</button></div>
    </article>`;
  }).join('');
  list.classList.toggle('is-selecting', projectLibrarySelectionMode);
  updateProjectBulkControls();

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const project = projects.find(item => item.id === entry.target.dataset.libraryProject);
      if (project) void hydrateProjectCard(entry.target, project, revision);
    }
  }, { root: list, rootMargin: '120px' }) : null;
  for (const card of list.querySelectorAll('[data-library-project]')) {
    if (observer) observer.observe(card);
    else {
      const project = projects.find(item => item.id === card.dataset.libraryProject);
      if (project) void hydrateProjectCard(card, project, revision);
    }
  }
  applyProjectLibraryFilters(projects);
}

let selectedProjectStatsMonth = null;
let selectedProjectStatsBar = null;

function renderProjectStats(projects) {
  const dashboard = $('#project-stats-dashboard');
  if (!dashboard) return;
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
    return { year: date.getFullYear(), month: date.getMonth(), count: 0, label: `${date.getMonth() + 1}月` };
  });
  const monthLookup = new Map(months.map((item, index) => [`${item.year}-${item.month}`, index]));
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 6) % 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);
  let currentWeek = 0, currentMonth = 0, currentYear = 0;
  for (const project of projects) {
    const createdAt = Number(project.createdAt || project.updatedAt) || 0;
    if (!createdAt) continue;
    const created = new Date(createdAt);
    if (!Number.isFinite(created.getTime())) continue;
    if (created >= weekStart && created < weekEnd) currentWeek += 1;
    if (created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth()) currentMonth += 1;
    if (created.getFullYear() === now.getFullYear()) currentYear += 1;
    const index = monthLookup.get(`${created.getFullYear()}-${created.getMonth()}`);
    if (index != null) months[index].count += 1;
  }
  if (selectedProjectStatsMonth && !monthLookup.has(`${selectedProjectStatsMonth.year}-${selectedProjectStatsMonth.month}`)) selectedProjectStatsMonth = null;
  const selectedMonth = selectedProjectStatsMonth && months.find(item => item.year === selectedProjectStatsMonth.year && item.month === selectedProjectStatsMonth.month);
  let chartItems = months;
  let chartTitle = '最近 12 个月新增项目';
  let chartBars;
  if (selectedMonth) {
    const dayCount = new Date(selectedMonth.year, selectedMonth.month + 1, 0).getDate();
    chartItems = Array.from({ length: dayCount }, (_, index) => ({
      year: selectedMonth.year,
      month: selectedMonth.month,
      day: index + 1,
      count: 0,
      label: `${index + 1}日`
    }));
    const dailyLookup = new Map(chartItems.map((item, index) => [`${selectedMonth.year}-${selectedMonth.month}-${index + 1}`, index]));
    for (const project of projects) {
      const createdAt = Number(project.createdAt || project.updatedAt) || 0;
      if (!createdAt) continue;
      const created = new Date(createdAt);
      if (created.getFullYear() !== selectedMonth.year || created.getMonth() !== selectedMonth.month) continue;
      const index = dailyLookup.get(`${created.getFullYear()}-${created.getMonth()}-${created.getDate()}`);
      if (index != null) chartItems[index].count += 1;
    }
    chartTitle = `${selectedMonth.year}年${selectedMonth.month + 1}月每日新增项目`;
  }
  const maxCount = Math.max(1, ...chartItems.map(item => item.count));
  const axisMax = Math.max(4, Math.ceil(maxCount / 4) * 4);
  const left = 42, right = 756, top = 12, bottom = 132, plotHeight = bottom - top;
  const slot = (right - left) / chartItems.length, barWidth = Math.min(selectedMonth ? 14 : 30, slot * .48);
  const grid = Array.from({ length: 5 }, (_, index) => {
    const value = axisMax * index / 4, y = bottom - plotHeight * index / 4;
    return `<g><line x1="${left}" y1="${y.toFixed(1)}" x2="${right}" y2="${y.toFixed(1)}"/><text x="${left - 8}" y="${(y + 3).toFixed(1)}">${value}</text></g>`;
  }).join('');
  chartBars = chartItems.map((item, index) => {
    const height = item.count ? Math.max(3, item.count / axisMax * plotHeight) : 0;
    const x = left + index * slot + (slot - barWidth) / 2;
    const y = bottom - height;
    const radius = Math.min(10, barWidth / 2, height / 2);
    const current = selectedMonth ? item.day === now.getDate() && item.month === now.getMonth() && item.year === now.getFullYear() : index === months.length - 1;
    const label = item.label;
    const title = selectedMonth ? `${item.year}年${item.month + 1}月${item.day}日：${item.count} 个项目` : `${item.year}年${item.month + 1}月：${item.count} 个项目`;
    const monthKey = `${item.year}-${item.month}`;
    const pointKey = selectedMonth ? `${item.year}-${item.month}-${item.day}` : monthKey;
    const isSelected = selectedProjectStatsBar === pointKey;
    const valueY = Math.max(top + 11, y - 7);
    return `<g class="project-stats-bar${current ? ' is-current' : ''}" data-stat-point="${pointKey}"${selectedMonth ? '' : ` data-stat-month="${monthKey}"`} tabindex="0" role="button" aria-label="${title}"><title>${title}</title>${selectedMonth ? '' : `<rect class="project-stats-hit-area" x="${(left + index * slot + slot * .08).toFixed(1)}" y="${top}" width="${(slot * .84).toFixed(1)}" height="${bottom - top}"/>`}<rect class="project-stats-column" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${height.toFixed(1)}" rx="${radius.toFixed(1)}" ry="${radius.toFixed(1)}"/>${isSelected ? `<text class="project-stats-value-label" x="${(left + index * slot + slot / 2).toFixed(1)}" y="${valueY.toFixed(1)}">${item.count}</text>` : ''}<text class="project-stats-x-label" x="${(left + index * slot + slot / 2).toFixed(1)}" y="${bottom + 18}">${label}</text></g>`;
  }).join('');
  dashboard.innerHTML = `<div class="project-stats-summary"><div class="project-stats-heading"><strong>项目统计</strong><span>按创建时间自动汇总</span></div><div class="project-stats-metrics"><div><span>总项目</span><strong>${projects.length}</strong></div><div><span>本年新增</span><strong>${currentYear}</strong></div><div><span>本月新增</span><strong>${currentMonth}</strong></div><div><span>本周新增</span><strong>${currentWeek}</strong></div></div></div><div class="project-stats-trend"><div class="project-stats-trend-header">${selectedMonth ? '<button class="text-button project-stats-back" type="button">‹ 返回月份</button>' : ''}<div class="project-stats-trend-title">${chartTitle}</div></div><svg class="project-stats-chart" viewBox="0 0 780 164" role="img" aria-label="${chartTitle}数量柱状图"><g class="project-stats-grid">${grid}</g>${chartBars}</svg></div>`;
}

function setProjectStatsVisible(visible) {
  const dashboard = $('#project-stats-dashboard');
  const button = $('#project-stats-toggle');
  dashboard.hidden = !visible;
  button.setAttribute('aria-expanded', String(visible));
  button.classList.toggle('is-active', visible);
  button.textContent = visible ? '收起统计' : '项目统计';
}

function applyProjectLibraryFilters(projects = readProjectIndex()) {
  const list = $('#project-library-list');
  if (!list) return;
  const query = ($('#project-search')?.value || '').trim().toLocaleLowerCase().replace(/\s+/g, '');
  const statusFilter = $('#project-status-filter')?.value || 'all';
  let view = 'grid';
  try { view = localStorage.getItem(PROJECT_LIBRARY_VIEW_KEY) === 'list' ? 'list' : 'grid'; } catch {}
  let showTime = true;
  try { showTime = localStorage.getItem(PROJECT_LIBRARY_TIME_KEY) !== 'false'; } catch {}
  list.classList.toggle('is-list', view === 'list');
  list.classList.toggle('show-time', showTime);
  $('#project-time-toggle').checked = showTime;
  for (const button of $$('[data-project-view]')) {
    const active = button.dataset.projectView === view;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  const matching = projects.filter(project => {
    const name = String(project.title || '').toLocaleLowerCase().replace(/\s+/g, '');
    return (!query || name.includes(query)) && (statusFilter === 'all' || normalizeProjectStatus(project.status) === statusFilter);
  });
  const matchingIds = new Set(matching.map(project => project.id));
  for (const card of list.querySelectorAll('[data-library-project]')) card.hidden = !matchingIds.has(card.dataset.libraryProject);
  updateProjectBulkControls();
}

function updateProjectBulkControls() {
  const list = $('#project-library-list');
  const mode = $('#project-bulk-select-mode');
  const actions = $('#project-bulk-actions');
  const selectAllWrap = $('#project-bulk-select-all-wrap');
  const selectAll = $('#project-bulk-select-all');
  const copyButton = $('#project-bulk-copy');
  const deleteButton = $('#project-bulk-delete');
  if (!list || !mode || !actions || !selectAllWrap || !selectAll || !copyButton || !deleteButton) return;
  mode.checked = projectLibrarySelectionMode;
  actions.hidden = !projectLibrarySelectionMode;
  list.classList.toggle('is-selecting', projectLibrarySelectionMode);
  const visibleSelectable = [...list.querySelectorAll('[data-project-select]:not(:disabled)')]
    .filter(input => !input.closest('[data-library-project]')?.hidden);
  const visibleSelected = visibleSelectable.filter(input => selectedProjectLibraryIds.has(input.dataset.projectSelect)).length;
  selectAll.checked = visibleSelectable.length > 0 && visibleSelected === visibleSelectable.length;
  selectAll.indeterminate = visibleSelected > 0 && visibleSelected < visibleSelectable.length;
  const selectedCount = readProjectIndex().filter(project => project.id !== state.projectId && selectedProjectLibraryIds.has(project.id)).length;
  copyButton.disabled = projectBulkCopyInProgress || selectedCount === 0;
  copyButton.textContent = `复制所选${selectedCount ? `（${selectedCount}）` : ''}`;
  deleteButton.disabled = selectedCount === 0;
  deleteButton.textContent = `删除所选${selectedCount ? `（${selectedCount}）` : ''}`;
  for (const input of list.querySelectorAll('[data-project-select]')) {
    input.checked = selectedProjectLibraryIds.has(input.dataset.projectSelect);
    input.closest('[data-library-project]')?.classList.toggle('is-selected', input.checked);
  }
}

async function copySelectedProjects() {
  const projectIds = readProjectIndex()
    .filter(project => project.id !== state.projectId && selectedProjectLibraryIds.has(project.id))
    .map(project => project.id);
  if (!projectIds.length) return toast('请先勾选要复制的项目。', 'warn');
  if (projectIds.length > 1 && !window.confirm(`确定复制选中的 ${projectIds.length} 个项目吗？`)) return;
  const button = $('#project-bulk-copy');
  projectBulkCopyInProgress = true;
  button.disabled = true;
  try {
    for (const projectId of projectIds) await duplicateProject(projectId);
    selectedProjectLibraryIds.clear();
    projectLibrarySelectionMode = false;
  } finally {
    projectBulkCopyInProgress = false;
    updateProjectBulkControls();
  }
}

function setProjectLibrarySelectionMode(enabled) {
  projectLibrarySelectionMode = Boolean(enabled);
  if (!projectLibrarySelectionMode) selectedProjectLibraryIds.clear();
  updateProjectBulkControls();
}

async function deleteSelectedProjects() {
  const projects = readProjectIndex();
  const targets = projects.filter(project => project.id !== state.projectId && selectedProjectLibraryIds.has(project.id));
  if (!targets.length) return toast('请先勾选要删除的项目。', 'warn');
  if (projects.length - targets.length < 1) return toast('至少保留一个本机项目。', 'warn');
  const names = targets.slice(0, 4).map(project => `“${project.title || '未命名教程'}”`).join('、');
  const extra = targets.length > 4 ? `等 ${targets.length} 个项目` : `（共 ${targets.length} 个）`;
  if (targets.length > 1 && !window.confirm(`确定删除${names}${extra}及其缓存视频和素材吗？此操作无法撤销。`)) return;
  let cleanupFailures = 0;
  for (const project of targets) {
    const snapshot = await getProjectSnapshot(project.id).catch(() => null);
    await deleteProjectData(project.id, snapshot).catch(() => { cleanupFailures += 1; });
  }
  const deletedIds = new Set(targets.map(project => project.id));
  writeProjectIndex(readProjectIndex().filter(project => !deletedIds.has(project.id)));
  selectedProjectLibraryIds.clear();
  projectLibrarySelectionMode = false;
  renderProjectLibrary();
  toast(cleanupFailures ? `已删除 ${targets.length} 个项目，${cleanupFailures} 个项目的部分缓存素材未能清理。` : `已删除 ${targets.length} 个项目。`, cleanupFailures ? 'warn' : 'success');
}

async function switchProject(projectId) {
  if (!projectId) return;
  if (projectId === state.projectId) {
    if (window.APP_CONFIG?.localLifecycleAuth) sessionStorage.setItem(LOCAL_EDITOR_SESSION_KEY, 'true');
    $('#project-manager-dialog').classList.remove('is-launcher');
    $('#project-manager-dialog').close();
    return;
  }
  const project = await getProjectSnapshot(projectId);
  if (!project) return toast('这个项目的本机保存数据无法读取。', 'error');
  clearTimeout(saveTimer);
  void queueProjectSnapshotSave(snapshot(), state.projectId);
  void persistProjectAssets(state.projectId).catch(() => toast('项目进度已保存，但部分素材无法写入本机缓存。', 'warn'));
  state.projectId = projectId;
  try { localStorage.setItem(ACTIVE_PROJECT_KEY, projectId); } catch {}
  if (window.APP_CONFIG?.localLifecycleAuth) sessionStorage.setItem(LOCAL_EDITOR_SESSION_KEY, 'true');
  $('#project-manager-dialog').classList.remove('is-launcher');
  $('#project-manager-dialog').close();
  loadProject(project, { showRestore: true });
  void restoreProjectAssets(projectId, project).catch(() => toast('项目设置已恢复，但部分配音或图片素材恢复失败。', 'warn'));
  renderProjectLibrary();
  toast(`已切换到项目“${project.title || '未命名教程'}”。`);
}

async function createProject() {
  clearTimeout(saveTimer);
  void queueProjectSnapshotSave(snapshot(), state.projectId);
  void persistProjectAssets(state.projectId).catch(() => toast('原项目进度已保存，但部分素材无法写入本机缓存。', 'warn'));
  const id = uid();
  const title = `新项目 ${new Date().toLocaleString()}`;
  const projects = readProjectIndex();
  const createdAt = Date.now();
  projects.unshift({ id, title, createdAt, updatedAt: createdAt, status: 'pending' });
  writeProjectIndex(projects);
  state.projectId = id;
  try { localStorage.setItem(ACTIVE_PROJECT_KEY, id); } catch {}
  if (window.APP_CONFIG?.localLifecycleAuth) sessionStorage.setItem(LOCAL_EDITOR_SESSION_KEY, 'true');
  $('#project-manager-dialog').classList.remove('is-launcher');
  $('#project-manager-dialog').close();
  resetProject({ silent: true });
  state.title = title; state.titleManuallyEdited = false; el.projectTitle.value = title;
  renderAll(); void queueProjectSnapshotSave(snapshot(), id); renderProjectLibrary();
  toast('已新建本机项目；导入视频后即可开始剪辑。');
}

async function restoreProjectAssets(projectId, project) {
  if (!projectId) return;
  const revision = state.videoRestoreRevision;
  const isCurrentProject = () => state.projectId === projectId && state.videoRestoreRevision === revision;
  const [introAsset, outroAsset, voiceAsset] = await Promise.all([
    readProjectAsset(projectId, 'still', 'intro').catch(() => null),
    readProjectAsset(projectId, 'still', 'outro').catch(() => null),
    readProjectAsset(projectId, 'global-audio', '').catch(() => null),
  ]);
  if (!isCurrentProject()) return;
  for (const [mode, asset] of [['intro', introAsset], ['outro', outroAsset]]) {
    const still = mode === 'intro' ? state.intro : state.outro;
    if (asset?.file && still.name) {
      still.file = asset.file;
      still.url = URL.createObjectURL(asset.file);
      still.name = asset.name || still.name;
      void preloadStillPreviewImage(still.url);
    }
  }
  state.stepAudioFiles.clear();
  state.stepAudioNames = new Map(Object.entries(project.stepAudioNames || {}));
  for (const step of state.steps) {
    const asset = await readProjectAsset(projectId, 'step-audio', step.id).catch(() => null);
    if (!isCurrentProject()) return;
    if (asset?.file) { state.stepAudioFiles.set(step.id, asset.file); state.stepAudioNames.set(step.id, asset.name || asset.file.name); }
  }
  state.voiceSegmentFiles.clear();
  for (const segment of state.voiceSegments) {
    const asset = await readProjectAsset(projectId, 'voice-segment', segment.id).catch(() => null);
    if (!isCurrentProject()) return;
    if (asset?.file) state.voiceSegmentFiles.set(segment.id, asset.file);
  }
  state.globalAudioFile = voiceAsset?.file || null;
  state.globalAudioName = state.globalAudioFile?.name || voiceAsset?.name || project.globalAudioName || '';
  renderVoiceSegments(); renderVoiceTimeline();
  syncStillSettingsDialog(); renderStepInspector(); updateActions(); renderAll();
  if (state.previewMode === 'intro' && state.intro.name) renderStillPreview('intro', state.previewTime);
  else if (state.previewMode === 'outro' && state.outro.name) renderStillPreview('outro', state.previewTime);
}

async function readCachedVideoClips(clips) {
  const db = await openVideoCacheDb();
  return Promise.all(clips.map(clip => new Promise((resolve, reject) => {
    const request = db.transaction(VIDEO_CACHE_STORE, 'readonly').objectStore(VIDEO_CACHE_STORE).get(clip.id);
    request.onsuccess = () => {
      const cached = request.result?.file;
      if (!cached) return resolve({ ...clip, file: null });
      const file = new File([cached], clip.name || cached.name || 'video.mp4', { type: cached.type || 'video/mp4', lastModified: cached.lastModified || Date.now() });
      resolve({ ...clip, file });
    };
    request.onerror = () => reject(request.error || new Error('无法读取本地视频缓存。'));
  })));
}

async function readDefaultStillImagesFromStore(db, storeName) {
  return Object.fromEntries(await Promise.all(['intro', 'outro'].map(mode => new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(mode);
    request.onsuccess = () => resolve([mode, request.result ? { file: request.result.file, name: request.result.name } : null]);
    request.onerror = () => reject(request.error || new Error('无法读取固定片头片尾图片。'));
  }))));
}

async function readDefaultStillImages() {
  const db = await openStillImageDb();
  const saved = await readDefaultStillImagesFromStore(db, STILL_IMAGE_STORE);
  if (saved.intro?.file && saved.outro?.file) return saved;
  try {
    const legacyDb = await openVideoCacheDb();
    const legacy = await readDefaultStillImagesFromStore(legacyDb, STILL_IMAGE_CACHE_STORE);
    const merged = { intro: saved.intro || legacy.intro, outro: saved.outro || legacy.outro };
    for (const mode of ['intro', 'outro']) if (!saved[mode]?.file && legacy[mode]?.file) await cacheDefaultStillImage(mode, legacy[mode].file);
    return merged;
  } catch { return saved; }
}

async function cacheDefaultStillImage(mode, file) {
  const db = await openStillImageDb();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(STILL_IMAGE_STORE, 'readwrite');
    transaction.objectStore(STILL_IMAGE_STORE).put({ mode, name: file.name, file });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('固定图片无法保存到本机。'));
  });
  state.defaultStillImages[mode] = { file, name: file.name };
  state.stillImagesExplicitlyApplied = false;
}

function saveStillImageApplyDefaults() {
  try { localStorage.setItem(STILL_IMAGE_DEFAULTS_KEY, JSON.stringify(state.stillImageDefaults)); }
  catch { toast('固定图片的默认应用设置无法保存在本机。', 'error'); return false; }
  return true;
}

async function applyDefaultStillImage(mode) {
  const fixed = state.defaultStillImages[mode];
  if (!fixed?.file) return false;
  setStillImage(mode, fixed.file, { fromDefault: true });
  return true;
}

async function loadDefaultStillImages() {
  try {
    state.defaultStillImages = await readDefaultStillImages();
    syncStillSettingsDialog();
  } catch { }
}

async function applySelectedDefaultStillImages() {
  if (state.stillImagesExplicitlyApplied) return toast('片头片尾已经应用，无需重复点击。', 'success');
  try { state.defaultStillImages = await readDefaultStillImages(); }
  catch { return toast('无法读取本机保存的固定片头片尾图片。', 'error'); }
  syncStillSettingsDialog();

  const applied = [], missing = [];
  for (const mode of ['intro', 'outro']) {
    const still = mode === 'intro' ? state.intro : state.outro;
    if (state.stillImageDefaults[mode]) {
      if (await applyDefaultStillImage(mode)) applied.push(mode === 'intro' ? '片头' : '片尾');
      else missing.push(mode === 'intro' ? '片头' : '片尾');
    } else if (still.defaultImageApplied) clearStillImage(mode);
  }

  if (applied.length) {
    state.stillImagesExplicitlyApplied = true;
    if (state.intro.file) {
      state.outputPlaying = false; clearStillTimer(); el.videoPlayer.pause(); setOutputPlaying(false);
      renderStillPreview('intro', 0);
    } else if (!state.videoFile && state.outro.file) {
      renderStillPreview('outro', introDuration() + mainOutputDuration());
    }
    updateTransportDuration(); updateActions(); scheduleSave();
    toast(missing.length ? `${applied.join('、')}已应用；固定${missing.join('、')}尚未选择。` : '片头片尾已应用。', missing.length ? 'warn' : 'success');
    return;
  }

  if (missing.length) toast(`请先在“设置”中选择固定${missing.join('、')}图片。`, 'warn');
  else toast('请先勾选并保存至少一张固定片头或片尾图片。', 'warn');
}

async function restoreDefaultImagesForProject() {
  const projectId = state.projectId;
  const revision = state.videoRestoreRevision;
  try {
    const defaults = await readDefaultStillImages();
    if (projectId !== state.projectId || revision !== state.videoRestoreRevision) return;
    state.defaultStillImages = defaults;
    syncStillSettingsDialog();
    for (const mode of ['intro', 'outro']) {
      if (projectId !== state.projectId || revision !== state.videoRestoreRevision) return;
      const still = mode === 'intro' ? state.intro : state.outro;
      if (still.defaultImageApplied && state.defaultStillImages[mode]?.file) await applyDefaultStillImage(mode);
    }
    updateTransportDuration(); updateActions();
  } catch { }
}

async function restoreCachedVideoClips(expectedIds, revision) {
  if (!expectedIds.length) { document.documentElement.classList.remove('restoring-video'); return; }
  try {
    const cachedClips = await withTimeout(readCachedVideoClips(state.videoClips), 20000, '读取本机视频缓存超时。');
    if (revision !== state.videoRestoreRevision || expectedIds.join('|') !== state.videoClips.map(clip => clip.id).join('|')) return;
    if (cachedClips.some(clip => !clip.file)) {
      document.documentElement.classList.remove('restoring-video');
      toast('此视频尚无本机恢复副本，请点击“重新选择片段”选择一次源视频。', 'warn');
      return;
    }
    await withTimeout(writeVideoCache(cachedClips, state.projectId), 20000, '整理本机视频缓存超时。').catch(() => {});
    if (revision !== state.videoRestoreRevision || expectedIds.join('|') !== state.videoClips.map(clip => clip.id).join('|')) return;
    el.stageLoading.hidden = false;
    $('#processing-detail').textContent = '正在从本机恢复导入的视频';
    const videoFile = cachedClips.length === 1 ? cachedClips[0].file : await concatenateVideoClips(cachedClips);
    if (revision !== state.videoRestoreRevision || expectedIds.join('|') !== state.videoClips.map(clip => clip.id).join('|')) return;
    setVideo(videoFile, { clips: cachedClips, preserveTimeline: true });
  } catch {
    if (revision === state.videoRestoreRevision) document.documentElement.classList.remove('restoring-video');
    toast('本机视频缓存无法恢复，请在左侧点击“重新选择片段”。', 'warn');
  } finally {
    if (revision === state.videoRestoreRevision) el.stageLoading.hidden = true;
  }
}

function snapshot() {
  return {
    version: 3, projectId: state.projectId, title: state.title, titleManuallyEdited: state.titleManuallyEdited, videoName: state.videoName, videoClips: state.videoClips.map(({ id, name, size, durationSec, width, height, importOrder }) => ({ id, name, size, durationSec, width, height, importOrder })), duration: state.duration, currentTime: state.currentTime, previewTime: state.previewTime, previewMode: state.previewMode, trimStartSec: state.trimStartSec, trimEndSec: state.trimEndSec, trimRanges: state.trimRanges, trimUndoStack: state.trimUndoStack, width: state.width, height: state.height, stillImagesExplicitlyApplied: state.stillImagesExplicitlyApplied,
    intro: { name: state.intro.name, durationSec: state.intro.durationSec, text: state.intro.text, textColorRanges: state.intro.textColorRanges, textSize: state.intro.textSize, textItalic: state.intro.textItalic, textBold: state.intro.textBold, textColor: state.intro.textColor, textFontFamily: state.intro.textFontFamily, textX: state.intro.textX, textY: state.intro.textY, sections: state.intro.sections, pointsTextSize: state.intro.pointsTextSize, pointsFontFamily: state.intro.pointsFontFamily, pointsFontVersion: INTRO_CONTENT_FONT_VERSION, pointsColor: state.intro.pointsColor, defaultImageApplied: state.intro.defaultImageApplied }, outro: { name: state.outro.name, durationSec: state.outro.durationSec, defaultImageApplied: state.outro.defaultImageApplied },
    manualGuide: state.manualGuide, transcript: state.transcript, visualSteps: state.visualSteps, visualStepsSource: state.visualStepsSource, reviewNotes: state.reviewNotes,
    steps: state.steps, stepAudioNames: Object.fromEntries([...new Map([...state.stepAudioNames, ...[...state.stepAudioFiles].map(([id, file]) => [id, file.name])])]), globalAudioName: state.globalAudioFile?.name || state.globalAudioName || '',
    voiceSegments: state.voiceSegments.map(({ id, text, textStartSec, audioStartSec, audioDurationSec, audioName, voiceId, audioVoiceId, audioVoiceName, audioText, audioEngine, engine }) => ({ id, text, textStartSec, audioStartSec, audioDurationSec, audioName, voiceId, audioVoiceId, audioVoiceName, audioText, audioEngine, engine })), voiceSettings: { voiceId: state.voiceId },
    videoClickPoints: state.videoClickPoints, videoTextNotes: state.videoTextNotes, cardStyle: state.cardStyle, cardPosition: state.cardPosition, cardWidth: state.cardWidth, cardOpacity: state.cardOpacity,
    cardAccent: state.cardAccent, cardBackgroundColor: state.cardBackgroundColor, highlightsEnabled: state.highlightsEnabled, keepSourceAudio: state.keepSourceAudio,
    effectOne: state.effectOne, effectTwo: state.effectTwo, persistentHand: state.persistentHand, effectThree: state.effectThree, typographyDefaults: state.typographyDefaults, speedSegments: state.speedSegments, freezeFrames: state.freezeFrames,
  };
}
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void queueProjectSnapshotSave(snapshot(), state.projectId);
  }, 300);
}
function saveProjectImmediately() {
  clearTimeout(saveTimer);
  void queueProjectSnapshotSave(snapshot(), state.projectId);
  return true;
}
function statusText(node, message, kind = '') {
  node.textContent = message;
  node.classList.remove('error', 'success');
  if (kind) node.classList.add(kind);
}
function toast(message, kind = 'success') {
  let node = $('#toast');
  if (!node) { node = document.createElement('div'); node.id = 'toast'; node.className = 'toast'; node.setAttribute('role', 'status'); document.body.append(node); }
  node.textContent = message; node.className = `toast visible ${kind}`;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => node.classList.remove('visible'), 2500);
}

function setXhrAccessHeader(xhr) {
  const accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (accessToken) xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
  xhr.addEventListener('loadend', () => {
    if (xhr.status === 401 && window.APP_CONFIG?.requireAccessCode) {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      showAccessGate('访问授权已失效，请重新输入访问码。');
    } else if (xhr.status === 401 && window.APP_CONFIG?.localLifecycleAuth) {
      location.reload();
    }
  });
}

async function requestApi(url, options = {}) {
  const headers = new Headers(options.headers || {});
  const accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  const response = await fetch(`${API_BASE_URL}${url}`, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok) {
    const body = contentType.includes('application/json') ? await response.json() : { error: await response.text() };
    if (response.status === 401 && window.APP_CONFIG?.requireAccessCode) {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      showAccessGate(body.error || '访问授权已失效，请重新输入访问码。');
    } else if (response.status === 401 && window.APP_CONFIG?.localLifecycleAuth) {
      location.reload();
    }
    const error = new Error(body.error || `请求失败 (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return contentType.includes('application/json') ? response.json() : response;
}

function setAiStatus(configured, label) {
  if (!el.aiStatus) return;
  el.aiStatus.className = `status-chip ${configured ? 'status-ok' : 'status-muted'}`;
  el.aiStatus.innerHTML = `<i></i>${esc(label || (configured ? 'AI 已配置' : 'AI 未配置'))}`;
}

function applyAIStatus(info) {
  state.sessionApiKey = Boolean(info.aiConfigured);
  state.aiProvider = info.provider || 'qwen';
  state.aiModel = info.model || (state.aiProvider === 'qwen' ? 'qwen3-vl-plus' : 'gpt-6.1-terra');
  state.workspaceId = info.workspaceId || '';
  const providerName = state.aiProvider === 'qwen' ? '百炼 Qwen' : 'OpenAI';
  setAiStatus(state.sessionApiKey, state.sessionApiKey ? `${providerName} 已配置` : 'AI 未配置');
}

async function refreshStatus() {
  try {
    const info = await requestApi('/api/status');
    applyAIStatus(info);
    if (!info.ffmpegAvailable) statusText(el.renderStatus, '本机未找到 FFmpeg，暂不能导出 MP4。', 'error');
  } catch { setAiStatus(false, '本地服务不可用'); }
  updateActions();
}

function updateActions() {
  const ready = Boolean(state.videoFile);
  const stillPreviewReady = Boolean((state.intro.name && state.intro.file) || (state.outro.name && state.outro.file));
  const previewReady = ready || stillPreviewReady;
  $('#analyze-video').disabled = !ready;
  $('#still-remove').disabled = !state.intro.name && !state.outro.name;
  $('#play-from-start').disabled = !previewReady;
  el.playToggle.disabled = !previewReady;
  el.seekBar.disabled = !previewReady || (state.clickRecording && (!el.videoPlayer.paused || state.clickRecordingPausedForMask)) || state.maskDrawing != null;
  el.fullscreenPlayToggle.disabled = !previewReady;
  el.fullscreenSeek.disabled = !previewReady || (state.clickRecording && (!el.videoPlayer.paused || state.clickRecordingPausedForMask)) || state.maskDrawing != null;
  $('#record-clicks').disabled = !ready;
  $('#export-video').disabled = !ready;
  $('#voice-add-segment').disabled = !ready;
  $('#voice-timeline-toggle').disabled = !ready;
  $('#merge-steps').disabled = !state.visualSteps.length && !state.manualGuide.trim();
  const completeGuide = parseGuide(state.manualGuide).length > 0 && parseGuide(state.manualGuide).every(step =>
    step.title && step.summary && Number.isFinite(step.startSec) && Number.isFinite(step.endSec) && step.endSec > step.startSec
  );
  $('#merge-steps').textContent = completeGuide ? '采用四列步骤稿' : (state.visualStepsSource === 'ocr' || state.manualGuide.trim() ? 'AI 归纳为四列步骤稿' : '采用 AI 解析结果');
}

function setVideo(file, options = {}) {
  if (!file) return;
  if (state.clickRecording) finishClickRecording(true);
  clearStillTimer(); state.outputPlaying = false; setOutputPlaying(false); el.videoPlayer.pause(); state.playedFreezeIds.clear();
  state.clipThumbnailRevision += 1; state.clipTimelineThumbnails = [];
  const clips = options.clips?.length ? options.clips : [{ id: uid(), file, name: file.name, size: file.size, durationSec: 0 }];
  if (!state.videoClips.length && !state.titleManuallyEdited) {
    state.title = firstImportedVideoName(clips) || '未命名教程';
    el.projectTitle.value = state.title;
  }
  const displayName = clips.map(clip => clip.name).join(' + ');
  if (!options.preserveTimeline) { state.trimStartSec = 0; state.trimEndSec = 0; state.trimRanges = []; state.selectedTrimRangeId = ''; state.trimUndoStack = []; }
  if (state.videoUrl) URL.revokeObjectURL(state.videoUrl);
  state.videoClips = clips;
  state.videoFile = file; state.videoName = displayName; state.videoUrl = URL.createObjectURL(file);
  el.videoPlayer.src = state.videoUrl; el.videoPlayer.hidden = false; el.videoEmpty.hidden = true; el.videoMeta.hidden = false;
  const totalSize = clips.reduce((sum, clip) => sum + Number(clip.size || 0), 0);
  el.videoMeta.innerHTML = `<span>${clips.length > 1 ? `${clips.length} 段视频` : esc(clips[0].name)}</span><span>${(totalSize / 1048576).toFixed(1)} MB</span>`;
  renderVideoClipList();
  let restoreWatchdog;
  if (document.documentElement.classList.contains('restoring-video')) {
    const restoreUrl = state.videoUrl;
    restoreWatchdog = setTimeout(() => {
      if (state.videoUrl !== restoreUrl || !document.documentElement.classList.contains('restoring-video')) return;
      document.documentElement.classList.remove('restoring-video');
      el.stageLoading.hidden = true;
      toast('本机视频载入时间过长，请在左侧重新选择视频。', 'warn');
    }, 15000);
  }
  el.videoPlayer.onerror = () => {
    if (el.videoPlayer.src === state.videoUrl) {
      clearTimeout(restoreWatchdog);
      document.documentElement.classList.remove('restoring-video');
      el.stageLoading.hidden = true;
      toast(`无法读取视频信息：${clips[0]?.name || file.name}`, 'error');
    }
  };
  el.videoPlayer.onloadedmetadata = () => {
    clearTimeout(restoreWatchdog);
    state.duration = el.videoPlayer.duration || 0;
    let clipOffset = 0;
    state.videoClips = state.videoClips.map((clip, index) => {
      const durationSec = index === state.videoClips.length - 1
        ? Math.max(.1, state.duration - clipOffset)
        : Math.max(.1, Number(clip.durationSec) || 0);
      const updated = { ...clip, durationSec, width: clip.width || el.videoPlayer.videoWidth || 0, height: clip.height || el.videoPlayer.videoHeight || 0, offsetSec: clipOffset };
      clipOffset += durationSec;
      return updated;
    });
    state.trimRanges = normalizeTrimRanges(state.trimRanges, state.duration, state.trimStartSec, state.trimEndSec);
    if (!state.trimRanges.some(range => range.id === state.selectedTrimRangeId)) state.selectedTrimRangeId = state.trimRanges[0].id;
    syncTrimBounds();
    state.width = el.videoPlayer.videoWidth || 0; state.height = el.videoPlayer.videoHeight || 0;
    state.speedSegments = normalizeSpeedSegments(state.speedSegments, state.duration);
    state.freezeFrames = normalizeFreezeFrames(state.freezeFrames, state.duration);
    state.playedFreezeIds.clear();
    renderClipTimeline(); void generateClipTimelineThumbnails(file, state.duration).catch(() => {});
    state.videoClickPoints = normalizeVideoClickPoints(state.videoClickPoints, state.duration);
    el.previewResolution.textContent = `${state.width} × ${state.height}`;
    el.stage.style.aspectRatio = state.width && state.height ? `${state.width} / ${state.height}` : '9 / 19.55';
    document.documentElement.classList.remove('restoring-video');
    el.timelineDuration.textContent = timeText(state.duration);
    el.timelineEnd.textContent = timeText(state.duration);
    el.timelineMid.textContent = timeText(state.duration / 2);
    el.annotationLayer.setAttribute('viewBox', `0 0 ${state.width || 1000} ${state.height || 1000}`);
    updateTransportDuration();
    if (options.preserveTimeline) {
      const sourceTime = clamp(state.currentTime, 0, Math.max(0, state.duration - .02));
      el.videoPlayer.currentTime = sourceTime; state.currentTime = sourceTime;
      state.previewMode = 'main'; state.previewTime = introDuration() + mainOutputAtSource(sourceTime);
      el.stillPreview.hidden = true; updateTransportReadout();
    } else if (state.intro.name) {
      el.videoPlayer.currentTime = state.trimRanges[0]?.startSec ?? 0;
      state.currentTime = el.videoPlayer.currentTime;
      renderStillPreview('intro', 0);
    } else {
      const firstSourceTime = state.trimRanges[0]?.startSec ?? 0;
      el.videoPlayer.currentTime = firstSourceTime; state.currentTime = firstSourceTime;
      state.previewMode = 'main'; state.previewTime = introDuration() + mainOutputAtSource(firstSourceTime);
      el.stillPreview.hidden = true; updateTransportReadout();
    }
    renderVideoTrim(); renderClipTimeline();
    renderVideoClipList();
    if (!state.steps.length) {
      const parsed = parseGuide(state.manualGuide);
      if (parsed.length) state.steps = distributeTimes(parsed);
    }
    attachVideoClickPointsToSteps();
    renderAll(); renderVoiceSegments(); updateVideoPlaybackRate(); scheduleSave();
  };
  updateActions(); scheduleSave();
}

function renderVideoClipList() {
  const clips = state.videoClips || [];
  el.videoClipSection.hidden = clips.length === 0;
  $('#add-video-clips').textContent = clips.length && !clips.every(clip => clip.file) ? '重新选择片段' : '添加片段';
  el.videoClipList.innerHTML = clips.map((clip, index) => `<li class="video-clip-row" data-video-clip-row="${esc(clip.id)}">
    <button class="video-clip-drag" type="button" draggable="true" data-video-clip-drag="${esc(clip.id)}" aria-label="拖动排序片段 ${index + 1}" title="拖动排序">⠿</button>
    <span class="video-clip-index">${index + 1}</span><span class="video-clip-name" title="${esc(clip.name)}">${esc(clip.name)}</span>
    <span class="video-clip-duration">${clip.durationSec ? timeText(clip.durationSec) : '--:--'}</span>
    <button class="video-clip-action" type="button" data-video-clip-up="${esc(clip.id)}" aria-label="片段 ${index + 1} 上移" title="上移" ${index === 0 || !clips.every(item => item.file) ? 'disabled' : ''}>↑</button>
    <button class="video-clip-action" type="button" data-video-clip-down="${esc(clip.id)}" aria-label="片段 ${index + 1} 下移" title="下移" ${index === clips.length - 1 || !clips.every(item => item.file) ? 'disabled' : ''}>↓</button>
    <button class="video-clip-action video-clip-delete" type="button" data-video-clip-delete="${esc(clip.id)}" aria-label="删除片段 ${index + 1}" title="删除片段" ${!clips.every(item => item.file) ? 'disabled' : ''}>×</button>
  </li>`).join('');
}

function readVideoMetadata(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const info = { durationSec: video.duration || 0, width: video.videoWidth || 0, height: video.videoHeight || 0 };
      URL.revokeObjectURL(url); video.removeAttribute('src'); video.load();
      info.durationSec > 0 ? resolve(info) : reject(new Error(`无法读取视频时长：${file.name}`));
    };
    video.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`无法读取视频信息：${file.name}`)); };
    video.src = url;
  });
}

function videoClipOffsets(clips) {
  let offsetSec = 0;
  return clips.map(clip => {
    const item = { id: clip.id, offsetSec, durationSec: Number(clip.durationSec) || 0 };
    offsetSec += item.durationSec;
    return item;
  });
}

function clipIntervalParts(startValue, endValue, oldClips, newClips, oldOffsets, newOffsets) {
  const newIndex = new Map(newClips.map((clip, index) => [clip.id, index]));
  const parts = [];
  oldClips.forEach((clip, index) => {
    const oldStart = oldOffsets[index].offsetSec, oldEnd = oldStart + oldOffsets[index].durationSec;
    const start = Math.max(Number(startValue) || 0, oldStart), end = Math.min(Number(endValue) || 0, oldEnd);
    const nextIndex = newIndex.get(clip.id);
    if (nextIndex == null || end <= start) return;
    const localStart = start - oldStart, localEnd = end - oldStart;
    parts.push({
      clipId: clip.id,
      oldStartSec: start,
      oldEndSec: end,
      startSec: newOffsets[nextIndex].offsetSec + localStart,
      endSec: newOffsets[nextIndex].offsetSec + localEnd,
    });
  });
  return parts.sort((a, b) => a.startSec - b.startSec);
}

function mapClipTime(timeValue, oldClips, newClips, oldOffsets, newOffsets) {
  const time = Number(timeValue);
  if (!Number.isFinite(time)) return null;
  const newIndex = new Map(newClips.map((clip, index) => [clip.id, index]));
  const total = oldOffsets.reduce((sum, item) => sum + item.durationSec, 0);
  for (let index = 0; index < oldClips.length; index += 1) {
    const old = oldOffsets[index], clip = oldClips[index];
    const isLastEnd = index === oldClips.length - 1 && Math.abs(time - total) < .001;
    if (time < old.offsetSec - .001 || (time >= old.offsetSec + old.durationSec - .001 && !isLastEnd)) continue;
    const nextIndex = newIndex.get(clip.id);
    if (nextIndex == null) return null;
    const localTime = clamp(time - old.offsetSec, 0, old.durationSec);
    return newOffsets[nextIndex].offsetSec + localTime;
  }
  return null;
}

function remapVideoTimeline(oldClips, newClips, { appended = [] } = {}) {
  if (!oldClips.length || !newClips.length) return;
  state.trimUndoStack = [];
  const oldOffsets = videoClipOffsets(oldClips), newOffsets = videoClipOffsets(newClips);
  const remapIntervalList = (items, startKey = 'startSec', endKey = 'endSec') => items.flatMap(item => {
    const parts = clipIntervalParts(item[startKey], item[endKey], oldClips, newClips, oldOffsets, newOffsets);
    return parts.map((part, index) => ({ ...item, id: index === 0 ? item.id : uid(), [startKey]: part.startSec, [endKey]: part.endSec }));
  });

  const oldSteps = state.steps;
  const nextSteps = [];
  for (const step of oldSteps) {
    const parts = clipIntervalParts(step.startSec, step.endSec, oldClips, newClips, oldOffsets, newOffsets);
    const points = Array.isArray(step.clickPoints) && step.clickPoints.length ? step.clickPoints : step.clickPoint ? [step.clickPoint] : [];
    parts.forEach((part, index) => {
      const clipIndex = oldClips.findIndex(clip => clip.id === part.clipId);
      const pointsInPart = points.filter(point => Number(point.time) >= part.oldStartSec && Number(point.time) < part.oldEndSec)
        .map(point => ({ ...point, time: newOffsets[newClips.findIndex(clip => clip.id === part.clipId)].offsetSec + Number(point.time) - oldOffsets[clipIndex].offsetSec }));
      nextSteps.push({ ...step, id: index === 0 ? step.id : uid(), startSec: part.startSec, endSec: part.endSec, clickPoints: pointsInPart, clickPoint: undefined });
    });
  }
  state.steps = nextSteps.sort((a, b) => a.startSec - b.startSec);
  if (!state.steps.some(step => step.id === state.activeStepId)) state.activeStepId = state.steps[0]?.id || '';
  const retainedStepIds = new Set(state.steps.map(step => step.id));
  for (const id of state.stepAudioFiles.keys()) if (!retainedStepIds.has(id)) { state.stepAudioFiles.delete(id); void deleteProjectAsset(state.projectId, 'step-audio', id).catch(() => {}); }
  for (const id of state.stepAudioNames.keys()) if (!retainedStepIds.has(id)) state.stepAudioNames.delete(id);

  state.videoClickPoints = state.videoClickPoints.map(point => {
    const time = mapClipTime(point.time, oldClips, newClips, oldOffsets, newOffsets);
    return time == null ? null : { ...point, time };
  }).filter(Boolean);
  state.frames = state.frames.map(frame => {
    const second = mapClipTime(frame.second, oldClips, newClips, oldOffsets, newOffsets);
    return second == null ? null : { ...frame, second };
  }).filter(Boolean).sort((a, b) => a.second - b.second);
  state.visualSteps = remapIntervalList(state.visualSteps);
  state.speedSegments = remapIntervalList(state.speedSegments);
  state.freezeFrames = state.freezeFrames.map(frame => {
    const time = mapClipTime(frame.time, oldClips, newClips, oldOffsets, newOffsets);
    return time == null ? null : { ...frame, time };
  }).filter(Boolean);
  state.videoTextNotes = remapIntervalList(state.videoTextNotes);
  state.trimRanges = remapIntervalList(state.trimRanges);
  for (const clip of appended) {
    const index = newClips.findIndex(item => item.id === clip.id);
    if (index >= 0) state.trimRanges.push({ id: uid(), startSec: newOffsets[index].offsetSec, endSec: newOffsets[index].offsetSec + newOffsets[index].durationSec });
  }
  state.trimRanges.sort((a, b) => a.startSec - b.startSec);
  state.videoClickPoints = normalizeVideoClickPoints(state.videoClickPoints, newOffsets.reduce((sum, item) => sum + item.durationSec, 0));
  state.speedSegments = normalizeSpeedSegments(state.speedSegments, newOffsets.reduce((sum, item) => sum + item.durationSec, 0));
  state.freezeFrames = normalizeFreezeFrames(state.freezeFrames, newOffsets.reduce((sum, item) => sum + item.durationSec, 0));
  const current = mapClipTime(state.currentTime, oldClips, newClips, oldOffsets, newOffsets);
  state.currentTime = current ?? newOffsets[0].offsetSec;
  state.previewTime = introDuration() + mainOutputAtSource(state.currentTime);
  state.activeStepId ||= state.steps[0]?.id || '';
}

async function concatenateVideoClips(clips) {
  const form = new FormData();
  clips.forEach((clip, index) => form.append(`clip-${index}`, clip.file, clip.name));
  const response = await requestApi('/api/video-clips/concat', { method: 'POST', body: form });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || '视频片段拼接失败。');
  }
  return new File([await response.blob()], '视频片段合集.mp4', { type: 'video/mp4' });
}

async function importVideoFiles(fileList, { append = false } = {}) {
  const files = [...fileList].filter(file => file.type.startsWith('video/') || /\.(mp4|mov|m4v)$/i.test(file.name));
  if (!files.length) return;
  if ((append ? state.videoClips.length : 0) + files.length > 20) return toast('一次最多管理 20 段视频。', 'warn');
  const existingBytes = append ? state.videoClips.reduce((sum, clip) => sum + Number(clip.size || 0), 0) : 0;
  if (existingBytes + files.reduce((sum, file) => sum + file.size, 0) > 350 * 1024 * 1024) return toast('拼接后的视频素材不能超过 350 MB。', 'warn');
  if (append && state.videoClips.length && !state.videoClips.every(clip => clip.file)) return toast('项目里的片段文件未载入，请用“选择文件”重新选择需要组合的视频。', 'warn');
  const canAppend = append && state.videoClips.length && state.videoClips.every(clip => clip.file);
  const oldClips = canAppend ? state.videoClips : [];
  const clips = [...oldClips];
  const projectId = state.projectId;
  const importRevision = ++state.videoRestoreRevision;
  const immediateSingleImport = !canAppend && files.length === 1;
  if (!immediateSingleImport) {
    el.stageLoading.hidden = false;
    setProcessingProgress(8, '正在读取视频信息');
  }
  try {
    if (immediateSingleImport) {
      const file = files[0];
      const clip = { id: uid(), importOrder: 0, file, name: file.name, size: file.size, durationSec: 0, width: 0, height: 0 };
      if (importRevision !== state.videoRestoreRevision) return;
      setVideo(file, { clips: [clip] });
      void writeVideoCache([clip], projectId).catch(() => toast('视频已导入，但无法保存本机恢复副本；切换页面后可能需要重新选择。', 'warn'));
      return;
    }
    const metadata = await Promise.all(files.map(readVideoMetadata));
    setProcessingProgress(20, '正在载入视频预览');
    const reference = oldClips[0] || null;
    if (reference && metadata.some(item => item.width !== (reference.width || state.width) || item.height !== (reference.height || state.height))) {
      throw new Error('新增片段的分辨率要与现有片段一致。');
    }
    const nextImportOrder = Math.max(-1, ...clips.map((clip, index) => Number.isFinite(Number(clip.importOrder)) ? Number(clip.importOrder) : index)) + 1;
    files.forEach((file, index) => clips.push({ id: uid(), importOrder: nextImportOrder + index, file, name: file.name, size: file.size, ...metadata[index] }));
    if (importRevision !== state.videoRestoreRevision) return;
    let videoFile;
    if (clips.length === 1) videoFile = clips[0].file;
    else {
      el.stageLoading.hidden = false;
      $('#processing-detail').textContent = '正在按片段顺序拼接视频';
      setProcessingProgress(30, '保留视频片段顺序');
      videoFile = await concatenateVideoClips(clips);
    }
    if (canAppend) remapVideoTimeline(oldClips, clips, { appended: clips.slice(oldClips.length) });
    setVideo(videoFile, { clips, preserveTimeline: canAppend });
    void writeVideoCache(clips, projectId).catch(() => toast('视频已导入，但无法保存本机恢复副本；切换页面后可能需要重新选择。', 'warn'));
    if (clips.length > 1) toast(`已按当前顺序拼接 ${clips.length} 段视频。`, 'success');
  } catch (error) {
    toast(error.message || '无法导入视频片段。', 'error');
  } finally {
    if (!immediateSingleImport) el.stageLoading.hidden = true;
  }
}

async function updateVideoClipSequence(nextClips, message) {
  if (!nextClips.length) {
    clearImportedVideo();
    toast('已删除全部视频片段。');
    return;
  }
  if (!state.videoClips.every(clip => clip.file)) return toast('请先重新选择全部片段文件，再调整顺序。', 'warn');
  const revision = ++state.videoRestoreRevision;
  const projectId = state.projectId;
  const oldClips = state.videoClips;
  try {
    state.outputPlaying = false; clearStillTimer(); el.videoPlayer.pause(); setOutputPlaying(false);
    el.stageLoading.hidden = false;
    $('#processing-detail').textContent = '正在更新视频片段顺序';
    setProcessingProgress(30, '重新拼接视频片段');
    const videoFile = nextClips.length === 1 ? nextClips[0].file : await concatenateVideoClips(nextClips);
    if (revision !== state.videoRestoreRevision) return;
    try { await writeVideoCache(nextClips, projectId); }
    catch { toast('片段已调整，但本机恢复副本更新失败；切换页面后可能需要重新选择。', 'warn'); }
    if (revision !== state.videoRestoreRevision) return;
    remapVideoTimeline(oldClips, nextClips);
    setVideo(videoFile, { clips: nextClips, preserveTimeline: true });
    if (state.globalAudioFile || state.stepAudioFiles.size) toast('片段顺序已更新；请检查配音与步骤时间是否仍对齐。', 'warn');
    else toast(message, 'success');
  } catch (error) {
    toast(error.message || '更新视频片段失败。', 'error');
    renderVideoClipList();
  } finally {
    el.stageLoading.hidden = true;
  }
}

function clearImportedVideo() {
  state.videoRestoreRevision += 1;
  state.clipThumbnailRevision += 1; state.clipTimelineThumbnails = []; state.clipTimelineDrag = null;
  void writeVideoCache([]).catch(() => {});
  document.documentElement.classList.remove('restoring-video');
  if (state.clickRecording) finishClickRecording(true);
  clearStillTimer();
  state.outputPlaying = false;
  setOutputPlaying(false);
  el.videoPlayer.pause();
  el.videoPlayer.onloadedmetadata = null;
  if (state.videoUrl) URL.revokeObjectURL(state.videoUrl);
  state.videoUrl = ''; state.videoFile = null; state.videoName = ''; state.videoClips = []; state.clipReorderId = '';
  state.duration = 0; state.width = 0; state.height = 0; state.currentTime = 0;
  state.trimStartSec = 0; state.trimEndSec = 0; state.trimRanges = []; state.selectedTrimRangeId = ''; state.trimUndoStack = [];
  state.speedSegments = []; state.freezeFrames = []; state.playedFreezeIds.clear(); state.videoClickPoints = [];
  state.videoTextNotes = []; state.selectedVideoTextId = ''; state.videoTextDrag = null;
  state.previewTime = 0; state.previewMode = 'main';
  el.videoPlayer.removeAttribute('src'); el.videoPlayer.load(); el.videoPlayer.hidden = true;
  el.videoMeta.hidden = true; el.videoTrim.hidden = true;
  el.stage.style.aspectRatio = '9 / 19.55';
  el.previewResolution.textContent = '等待导入视频';
  el.timelineDuration.textContent = '--:--'; el.timelineMid.textContent = '00:00'; el.timelineEnd.textContent = '00:00';
  $('#video-file').value = '';
  const stillMode = state.intro.name ? 'intro' : state.outro.name ? 'outro' : '';
  el.videoEmpty.hidden = Boolean(stillMode);
  if (stillMode) renderStillPreview(stillMode, stillMode === 'intro' ? 0 : introDuration());
  else { el.stillPreview.hidden = true; renderOverlay(); renderAnnotations(); renderClickEffect(); }
  renderVideoClipList(); renderVideoTrim();
  updateTransportDuration(); renderAll(); updateActions(); scheduleSave();
}

function normalizeTrimRanges(raw, duration, fallbackStart = 0, fallbackEnd = duration) {
  const source = Array.isArray(raw) && raw.length ? raw : [{ startSec: fallbackStart, endSec: fallbackEnd }];
  const ranges = source.map(range => ({ id: range.id || uid(), startSec: clamp(range.startSec, 0, duration), endSec: clamp(range.endSec, 0, duration) }))
    .filter(range => range.endSec - range.startSec >= .1).sort((a, b) => a.startSec - b.startSec);
  const normalized = [];
  for (const range of ranges) {
    const previous = normalized.at(-1);
    if (!previous) normalized.push(range);
    else if (range.startSec >= previous.endSec) normalized.push(range);
    else previous.endSec = Math.max(previous.endSec, range.endSec);
  }
  return normalized.length ? normalized : [{ id: uid(), startSec: 0, endSec: duration }];
}

function syncTrimBounds() {
  state.trimStartSec = state.trimRanges[0]?.startSec ?? 0;
  state.trimEndSec = state.trimRanges.at(-1)?.endSec ?? state.duration;
  el.trimStart.value = String(state.trimStartSec);
  el.trimEnd.value = String(state.trimEndSec);
}

function retainedDuration() { return state.trimRanges.reduce((sum, range) => sum + range.endSec - range.startSec, 0); }
function trimRangeAt(time) { return state.trimRanges.find(range => time >= range.startSec && time < range.endSec) || null; }
function nextRetainedTime(time) {
  const containing = trimRangeAt(time);
  if (containing) return time;
  return state.trimRanges.find(range => range.startSec >= time - .001)?.startSec ?? state.trimRanges.at(-1)?.endSec ?? 0;
}
function nextRetainedFreezeTime(time) {
  const next = nextRetainedTime(time);
  if (trimRangeAt(next)) return next;
  const last = state.trimRanges.at(-1);
  return last ? Math.max(last.startSec, last.endSec - .02) : 0;
}

function normalizeVoiceSegments(raw, duration) {
  return (Array.isArray(raw) ? raw : []).slice(0, 120).map((segment, index) => ({
    id: String(segment.id || uid()),
    text: String(segment.text || '').slice(0, 1200),
    textStartSec: clamp(segment.textStartSec ?? segment.startSec ?? index, 0, Math.max(0, duration)),
    audioStartSec: clamp(segment.audioStartSec ?? segment.startSec ?? index, 0, Math.max(0, duration)),
    audioDurationSec: clamp(segment.audioDurationSec ?? 0, 0, 600),
    audioName: String(segment.audioName || '').slice(0, 160),
    voiceId: String(segment.voiceId || ''),
    audioVoiceName: String(segment.audioVoiceName || '').slice(0, 80),
    audioVoiceId: String(segment.audioVoiceId || ''),
    audioText: String(segment.audioText || '').slice(0, 1200),
    audioEngine: segment.audioEngine === 'qwen' ? 'qwen' : 'macos',
    engine: segment.engine === 'qwen' ? 'qwen' : 'macos',
  }));
}

function voiceSegmentIsCurrent(segment) {
  return Boolean(state.voiceSegmentFiles.has(segment.id)
    && Number(segment.audioDurationSec) >= .1
    && segment.audioText === String(segment.text || '').trim()
    && segment.audioVoiceId === segment.voiceId
    && segment.audioEngine === segment.engine);
}

function renderVideoTrim() {
  $('#trim-undo').disabled = !state.trimUndoStack.length;
  if (!state.videoFile || !state.duration) { el.videoTrim.hidden = true; renderClipTimeline(); return; }
  el.videoTrim.hidden = false;
  syncTrimBounds();
  const ranges = state.trimRanges;
  let cursor = 0;
  const pieces = [];
  for (const range of ranges) {
    if (range.startSec > cursor) pieces.push(`<span class="trim-track-gap" style="width:${(range.startSec - cursor) / state.duration * 100}%"></span>`);
    pieces.push(`<button class="trim-track-range${range.id === state.selectedTrimRangeId ? ' is-selected' : ''}" data-trim-id="${esc(range.id)}" style="width:${(range.endSec - range.startSec) / state.duration * 100}%" title="${timeText(range.startSec)}–${timeText(range.endSec)}" aria-label="保留片段 ${timeText(range.startSec)} 到 ${timeText(range.endSec)}"></button>`);
    cursor = range.endSec;
  }
  if (cursor < state.duration) pieces.push(`<span class="trim-track-gap" style="width:${(state.duration - cursor) / state.duration * 100}%"></span>`);
  const playhead = clamp(el.videoPlayer.currentTime || 0, 0, state.duration) / state.duration * 100;
  el.trimTrack.innerHTML = `${pieces.join('')}<span class="trim-track-playhead" style="left:${playhead}%"></span>`;
  el.trimRangeList.innerHTML = ranges.map((range, index) => `<div class="trim-range-row${range.id === state.selectedTrimRangeId ? ' is-selected' : ''}" data-trim-row="${esc(range.id)}"><span>${index + 1}</span><input type="number" min="0" max="${state.duration.toFixed(1)}" step="0.1" value="${range.startSec.toFixed(1)}" data-trim-bound="start" aria-label="片段 ${index + 1} 开始秒"><input type="number" min="0" max="${state.duration.toFixed(1)}" step="0.1" value="${range.endSec.toFixed(1)}" data-trim-bound="end" aria-label="片段 ${index + 1} 结束秒"><button class="trim-range-remove" type="button" data-trim-remove="${esc(range.id)}" aria-label="删除片段 ${index + 1}">×</button></div>`).join('');
  const removed = Math.max(0, state.duration - retainedDuration());
  el.trimSummary.textContent = `${ranges.length} 个保留片段 · ${retainedDuration().toFixed(1)} 秒成片${removed > .05 ? ` · 已剪去 ${removed.toFixed(1)} 秒` : ''}`;
  $('#trim-delete').disabled = ranges.length <= 1 || !state.selectedTrimRangeId;
  const playheadTime = el.videoPlayer.currentTime || 0;
  $('#trim-split').disabled = !ranges.some(range => playheadTime > range.startSec + .1 && playheadTime < range.endSec - .1);
}

function renderClipTimeline() {
  const visible = Boolean(state.videoFile && state.duration > 0);
  el.clipTimeline.hidden = !visible;
  if (!visible) return;
  const viewWidth = Math.max(640, el.clipTimelineScroll.clientWidth || 640);
  const contentWidth = Math.max(viewWidth, Math.min(7200, state.duration * 12));
  el.clipTimelineContent.style.width = `${contentWidth}px`;
  const tickStep = state.duration > 900 ? 60 : state.duration > 300 ? 30 : state.duration > 120 ? 15 : state.duration > 60 ? 10 : 5;
  const ticks = [];
  for (let time = 0; time <= state.duration; time += tickStep) {
    ticks.push(`<span class="video-edit-tick" style="left:${time / state.duration * 100}%"><span>${timeText(time)}</span></span>`);
  }
  if (Math.ceil(state.duration / tickStep) * tickStep < state.duration) {
    ticks.push(`<span class="video-edit-tick" style="left:100%"><span>${timeText(state.duration)}</span></span>`);
  }
  el.clipTimelineRuler.innerHTML = ticks.join('');

  let clipOffset = 0;
  const clips = (state.videoClips.length ? state.videoClips : [{ id: 'source', name: state.videoName || '视频', durationSec: state.duration }]).map((clip, index) => {
    const startSec = Number.isFinite(Number(clip.offsetSec)) ? Number(clip.offsetSec) : clipOffset;
    const endSec = Math.min(state.duration, startSec + (Number(clip.durationSec) || state.duration));
    clipOffset = endSec;
    return { ...clip, index, startSec, endSec };
  });
  const pieces = [];
  for (const clip of clips) for (const range of state.trimRanges) {
    const startSec = Math.max(clip.startSec, range.startSec), endSec = Math.min(clip.endSec, range.endSec);
    if (endSec <= startSec) continue;
    const left = startSec / state.duration * 100, width = (endSec - startSec) / state.duration * 100;
    const tileCount = Math.max(1, Math.min(12, Math.floor(contentWidth * width / 54)));
    const tiles = Array.from({ length: tileCount }, (_, index) => {
      const target = startSec + (endSec - startSec) * ((index + .5) / tileCount);
      const thumbnail = state.clipTimelineThumbnails.reduce((nearest, item) =>
        !nearest || Math.abs(item.time - target) < Math.abs(nearest.time - target) ? item : nearest, null);
      return thumbnail ? `<img src="${thumbnail.dataUrl}" alt="" draggable="false">` : '<i aria-hidden="true"></i>';
    }).join('');
    pieces.push(`<div class="video-edit-segment${range.id === state.selectedTrimRangeId ? ' is-selected' : ''}" data-trim-id="${esc(range.id)}" style="left:${left}%;width:${width}%" title="${esc(clip.name)} · ${timeText(startSec)}–${timeText(endSec)}"><div class="video-edit-filmstrip">${tiles}</div><span class="video-edit-segment-name">${esc(clip.name || `片段 ${clip.index + 1}`)}</span></div>`);
  }
  el.clipTimelineSegments.innerHTML = pieces.join('');
  updateClipTimelinePlayhead();
  updateClipTimelineActions();
  $('#video-edit-duration').textContent = timeText(state.duration);
}

function updateClipTimelineActions() {
  const time = el.videoPlayer.currentTime || state.currentTime || 0;
  $('#clip-timeline-split').disabled = !state.trimRanges.some(range => time > range.startSec + .1 && time < range.endSec - .1);
  $('#clip-timeline-delete').disabled = state.trimRanges.length <= 1 || !state.selectedTrimRangeId;
}

function updateClipTimelinePlayhead() {
  if (!state.duration || !el.clipTimelinePlayhead) return;
  const time = clamp((el.videoPlayer.currentTime || state.currentTime || 0), 0, state.duration);
  el.clipTimelinePlayhead.style.left = `${time / state.duration * 100}%`;
  el.clipTimelineTrack.setAttribute('aria-valuemin', '0');
  el.clipTimelineTrack.setAttribute('aria-valuemax', String(state.duration));
  el.clipTimelineTrack.setAttribute('aria-valuenow', String(time));
  el.clipTimelineTrack.setAttribute('aria-valuetext', `${time.toFixed(1)} 秒`);
  updateClipTimelineActions();
}

async function generateClipTimelineThumbnails(file, duration) {
  const revision = state.clipThumbnailRevision;
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = objectUrl;
  const ready = new Promise(resolve => {
    if (video.readyState >= 2) return resolve(true);
    const finish = value => { video.removeEventListener('loadeddata', onReady); video.removeEventListener('error', onError); resolve(value); };
    const onReady = () => finish(true), onError = () => finish(false);
    video.addEventListener('loadeddata', onReady, { once: true });
    video.addEventListener('error', onError, { once: true });
    video.load();
  });
  const canvas = document.createElement('canvas');
  canvas.width = 112; canvas.height = 64;
  const context = canvas.getContext('2d');
  const thumbnails = [];
  try {
    if (!await ready || !context || state.clipThumbnailRevision !== revision || state.videoFile !== file) return;
    const count = Math.min(32, Math.max(8, Math.ceil(duration / 3.5)));
    for (let index = 0; index < count; index += 1) {
      if (state.clipThumbnailRevision !== revision || state.videoFile !== file) return;
      const time = Math.min(Math.max(0, duration - .04), duration * index / Math.max(1, count - 1));
      if (Math.abs((video.currentTime || 0) - time) > .025) {
        await new Promise(resolve => {
          let settled = false;
          const finish = () => { if (settled) return; settled = true; clearTimeout(timeout); resolve(); };
          const timeout = setTimeout(finish, 2500);
          video.addEventListener('seeked', finish, { once: true });
          try { video.currentTime = time; } catch { finish(); }
        });
      }
      try {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        thumbnails.push({ time, dataUrl: canvas.toDataURL('image/jpeg', .56) });
      } catch { break; }
    }
    if (state.clipThumbnailRevision === revision && state.videoFile === file) {
      state.clipTimelineThumbnails = thumbnails;
      renderClipTimeline();
    }
  } finally {
    video.pause(); video.removeAttribute('src'); video.load(); URL.revokeObjectURL(objectUrl);
  }
}

function seekClipTimelineAt(event) {
  const rect = el.clipTimelineTrack.getBoundingClientRect();
  if (!rect.width || !state.duration) return;
  const fraction = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  const rawTime = fraction * state.duration;
  const time = clamp(nextRetainedFreezeTime(rawTime), 0, Math.max(0, state.duration - .02));
  if (state.outputPlaying) { state.outputPlaying = false; clearStillTimer(); el.videoPlayer.pause(); setOutputPlaying(false); }
  seekSourceTime(time);
  if (state.clipTimelineDrag) state.clipTimelineDrag.lastTime = time;
}

function beginClipTimelineDrag(event) {
  if (!state.videoFile || event.button !== 0) return;
  const segment = event.target.closest('.video-edit-segment');
  if (segment && segment.dataset.trimId !== state.selectedTrimRangeId) {
    state.selectedTrimRangeId = segment.dataset.trimId;
    renderVideoTrim();
    renderClipTimeline();
  }
  state.clipTimelineDrag = { pointerId: event.pointerId, lastTime: -1 };
  el.clipTimelineTrack.setPointerCapture(event.pointerId);
  seekClipTimelineAt(event);
  event.preventDefault();
}

function moveClipTimelineDrag(event) {
  if (!state.clipTimelineDrag || event.pointerId !== state.clipTimelineDrag.pointerId) return;
  const rect = el.clipTimelineTrack.getBoundingClientRect();
  if (!rect.width) return;
  const time = clamp((event.clientX - rect.left) / rect.width, 0, 1) * state.duration;
  if (Math.abs(time - state.clipTimelineDrag.lastTime) < .08) return;
  seekClipTimelineAt(event);
  event.preventDefault();
}

function finishClipTimelineDrag(event) {
  if (!state.clipTimelineDrag || (event?.pointerId != null && event.pointerId !== state.clipTimelineDrag.pointerId)) return;
  state.clipTimelineDrag = null;
}

function trimChanged(seekTime = null) {
  state.trimRanges = normalizeTrimRanges(state.trimRanges, state.duration);
  syncTrimBounds();
  if (seekTime == null && el.videoPlayer.currentTime < (state.trimRanges.at(-1)?.endSec ?? state.duration) && !trimRangeAt(el.videoPlayer.currentTime)) seekTime = nextRetainedTime(el.videoPlayer.currentTime);
  if (seekTime != null) {
    el.videoPlayer.currentTime = seekTime; state.currentTime = seekTime;
    state.previewMode = 'main'; el.stillPreview.hidden = true;
    state.previewTime = introDuration() + mainOutputAtSource(seekTime);
  }
  if (state.previewMode === 'main') state.previewTime = introDuration() + mainOutputAtSource(el.videoPlayer.currentTime || 0);
  updateTransportDuration();
  renderVideoTrim(); renderClipTimeline(); renderOverlay(); renderClickEffect(); renderAnnotations(); scheduleSave();
}

function recordTrimUndo() {
  state.trimUndoStack.push({
    ranges: state.trimRanges.map(range => ({ ...range })),
    selectedRangeId: state.selectedTrimRangeId,
  });
}

function undoTrimEdit() {
  const previous = state.trimUndoStack.pop();
  if (!previous) return;
  state.trimRanges = normalizeTrimRanges(previous.ranges, state.duration);
  state.selectedTrimRangeId = state.trimRanges.some(range => range.id === previous.selectedRangeId)
    ? previous.selectedRangeId
    : state.trimRanges[0]?.id || '';
  trimChanged();
}

function splitTrimAtPlayhead() {
  const time = el.videoPlayer.currentTime || 0;
  const index = state.trimRanges.findIndex(range => time > range.startSec + .1 && time < range.endSec - .1);
  if (index < 0) return toast('请先把播放头移到保留片段中间。', 'warn');
  const range = state.trimRanges[index];
  recordTrimUndo();
  state.trimRanges.splice(index, 1, { id: uid(), startSec: range.startSec, endSec: time }, { id: uid(), startSec: time, endSec: range.endSec });
  state.selectedTrimRangeId = state.trimRanges[index + 1].id;
  trimChanged();
}

function deleteSelectedTrimRange() {
  if (state.trimRanges.length <= 1) return toast('至少保留一个视频片段。', 'warn');
  const index = state.trimRanges.findIndex(range => range.id === state.selectedTrimRangeId);
  if (index < 0) return;
  recordTrimUndo();
  const [removed] = state.trimRanges.splice(index, 1);
  const next = state.trimRanges[Math.min(index, state.trimRanges.length - 1)];
  state.selectedTrimRangeId = next.id;
  const time = el.videoPlayer.currentTime;
  trimChanged(time >= removed.startSec && time < removed.endSec ? next.startSec : null);
}

function updateTrimBound(id, bound, value) {
  const index = state.trimRanges.findIndex(range => range.id === id);
  if (index < 0) return;
  const range = state.trimRanges[index], previous = state.trimRanges[index - 1], next = state.trimRanges[index + 1];
  const number = Number(value);
  if (!Number.isFinite(number)) return;
  const nextValue = bound === 'start'
    ? clamp(number, previous ? previous.endSec : 0, range.endSec - .1)
    : clamp(number, range.startSec + .1, next ? next.startSec : state.duration);
  if (Math.abs(nextValue - range[bound === 'start' ? 'startSec' : 'endSec']) < .001) return;
  recordTrimUndo();
  if (bound === 'start') range.startSec = nextValue;
  else range.endSec = nextValue;
  state.selectedTrimRangeId = id;
  trimChanged();
}

function resetVideoTrim() {
  if (state.trimRanges.length === 1 && state.trimRanges[0].startSec <= .001 && state.trimRanges[0].endSec >= state.duration - .001) return;
  recordTrimUndo();
  state.trimRanges = [{ id: uid(), startSec: 0, endSec: state.duration }];
  state.selectedTrimRangeId = state.trimRanges[0].id;
  trimChanged(0);
}

function previewSpeedTimeline() {
  const requested = [...state.speedSegments].sort((a, b) => a.startSec - b.startSec);
  const timeline = [];
  for (const range of state.trimRanges) {
    let cursor = range.startSec;
    for (const segment of requested) {
      const start = Math.max(cursor, range.startSec, segment.startSec);
      const end = Math.min(range.endSec, segment.endSec);
      if (end <= start) continue;
      if (start > cursor) timeline.push({ startSec: cursor, endSec: start, rate: 1 });
      timeline.push({ startSec: start, endSec: end, rate: segment.rate });
      cursor = end;
      if (cursor >= range.endSec) break;
    }
    if (cursor < range.endSec) timeline.push({ startSec: cursor, endSec: range.endSec, rate: 1 });
  }
  const freezes = [...state.freezeFrames].sort((a, b) => a.time - b.time);
  const expanded = [];
  for (const part of timeline) {
    let cursor = part.startSec;
    for (const freeze of freezes) {
      if (freeze.time < cursor || freeze.time >= part.endSec) continue;
      if (freeze.time > cursor) expanded.push({ ...part, startSec: cursor, endSec: freeze.time });
      expanded.push({ id: freeze.id, freeze: true, time: freeze.time, startSec: freeze.time, endSec: freeze.time, durationSec: freeze.durationSec });
      cursor = freeze.time;
    }
    if (part.endSec > cursor) expanded.push({ ...part, startSec: cursor, endSec: part.endSec });
  }
  return expanded;
}

function mainOutputDuration() {
  return previewSpeedTimeline().reduce((sum, part) => sum + (part.freeze ? part.durationSec : (part.endSec - part.startSec) / part.rate), 0);
}
function introDuration() { return state.intro.name ? state.intro.durationSec : 0; }
function outroDuration() { return state.outro.name ? state.outro.durationSec : 0; }
function totalOutputDuration() { return introDuration() + mainOutputDuration() + outroDuration(); }

function sourceAtMainOutput(outputTime) {
  const timeline = previewSpeedTimeline();
  let elapsed = 0;
  for (const part of timeline) {
    if (part.freeze) {
      if (outputTime < elapsed + part.durationSec) return part.time;
      elapsed += part.durationSec;
      continue;
    }
    const length = (part.endSec - part.startSec) / part.rate;
    if (outputTime <= elapsed + length) return part.startSec + Math.max(0, outputTime - elapsed) * part.rate;
    elapsed += length;
  }
  return timeline.at(-1)?.endSec ?? 0;
}

function mainOutputAtSource(sourceTime) {
  let elapsed = 0;
  for (const part of previewSpeedTimeline()) {
    if (part.freeze) {
      if (sourceTime <= part.time) return elapsed;
      elapsed += part.durationSec;
      continue;
    }
    if (sourceTime >= part.endSec) elapsed += (part.endSec - part.startSec) / part.rate;
    else if (sourceTime > part.startSec) return elapsed + (sourceTime - part.startSec) / part.rate;
    else if (sourceTime <= part.startSec) return elapsed;
  }
  return elapsed;
}

function freezeAtMainOutput(outputTime) {
  let elapsed = 0;
  for (const part of previewSpeedTimeline()) {
    if (part.freeze) {
      if (outputTime >= elapsed && outputTime < elapsed + part.durationSec) return { ...part, elapsedSec: outputTime - elapsed };
      elapsed += part.durationSec;
    } else elapsed += (part.endSec - part.startSec) / part.rate;
  }
  return null;
}

function freezeOutputStart(id) {
  let elapsed = 0;
  for (const part of previewSpeedTimeline()) {
    if (part.freeze && part.id === id) return elapsed;
    elapsed += part.freeze ? part.durationSec : (part.endSec - part.startSec) / part.rate;
  }
  return 0;
}

function isPreviewFreezeSeek(time = el.videoPlayer.currentTime || state.currentTime) {
  const frame = state.freezeFrames.find(item => item.id === state.previewFreezeSeek?.id);
  return Boolean(frame && state.previewMode === 'main' && Math.abs(time - frame.time) < .04);
}

function syncPlayedFreezeFrames(outputTime) {
  let elapsed = 0;
  const played = new Set();
  for (const part of previewSpeedTimeline()) {
    if (part.freeze) {
      if (elapsed + part.durationSec <= outputTime + .001) played.add(part.id);
      elapsed += part.durationSec;
    } else elapsed += (part.endSec - part.startSec) / part.rate;
  }
  state.playedFreezeIds = played;
}

function startFreezePlayback(frame, elapsedSec = 0) {
  clearStillTimer();
  state.previewFreezeSeek = null;
  state.previewMode = 'main'; el.stillPreview.hidden = true;
  state.activeFreezePlayback = frame.id;
  state.lastPlaybackSourceTime = frame.time;
  state.currentTime = frame.time;
  el.videoPlayer.pause();
  if (Math.abs(el.videoPlayer.currentTime - frame.time) > .01) el.videoPlayer.currentTime = frame.time;
  state.outputPlaying = true;
  setOutputPlaying(true);
  const frozenAt = freezeOutputStart(frame.id);
  const startedAt = performance.now() - elapsedSec * 1000;
  state.previewTime = introDuration() + frozenAt + elapsedSec;
  syncClickPointPlaybackList();
  syncVoiceTrackPlayback();
  renderOverlay(); renderAnnotations(); renderClickEffect(); renderVideoTextVisibility(); updateTransportReadout();
  state.freezeTimer = setInterval(() => {
    if (!state.outputPlaying || state.activeFreezePlayback !== frame.id) return;
    const elapsed = (performance.now() - startedAt) / 1000;
    if (elapsed >= frame.durationSec) {
      state.playedFreezeIds.add(frame.id);
      state.previewTime = introDuration() + frozenAt + frame.durationSec;
      state.currentTime = frame.time;
      clearStillTimer();
      startMainPlayback(frame.time);
      return;
    }
    state.previewTime = introDuration() + frozenAt + elapsed;
    renderClickEffect();
    syncVoiceTrackPlayback();
    updateTransportReadout();
  }, 40);
}

function updateTransportReadout() {
  const total = totalOutputDuration();
  const readout = `${timeText(state.previewTime)} / ${timeText(total)}`;
  el.timeReadout.textContent = readout; el.fullscreenTime.textContent = readout;
  el.seekBar.min = '0'; el.fullscreenSeek.min = '0';
  el.seekBar.max = String(total); el.fullscreenSeek.max = String(total);
  el.seekBar.value = String(state.previewTime); el.fullscreenSeek.value = String(state.previewTime);
  const progress = total > 0 ? `${clamp(state.previewTime / total * 100, 0, 100)}%` : '0%';
  el.seekBar.style.setProperty('--seek-progress', progress);
  el.fullscreenSeek.style.setProperty('--seek-progress', progress);
}

function updateTransportDuration() {
  const total = totalOutputDuration();
  el.seekBar.max = String(total); el.fullscreenSeek.max = String(total);
  state.previewTime = clamp(state.previewTime, 0, total);
  updateTransportReadout();
}

function clearStillTimer() {
  state.stillPlaybackRevision += 1;
  clearInterval(state.stillTimer);
  state.stillTimer = null;
  clearInterval(state.freezeTimer);
  state.freezeTimer = null;
  state.activeFreezePlayback = null;
  state.previewFreezeSeek = null;
}

function positionStillPreview() {
  if (el.stillPreview.hidden) return;
  const video = videoContentRect(), stage = el.stage.getBoundingClientRect();
  el.stillPreview.style.left = `${video.left - stage.left}px`;
  el.stillPreview.style.top = `${video.top - stage.top}px`;
  el.stillPreview.style.width = `${video.width}px`;
  el.stillPreview.style.height = `${video.height}px`;
}

const stillPreviewImageLoads = new Map();
function preloadStillPreviewImage(url) {
  if (!url) return Promise.resolve(false);
  if (stillPreviewImageLoads.has(url)) return stillPreviewImageLoads.get(url);
  const image = new Image();
  image.src = url;
  const pending = (typeof image.decode === 'function'
    ? image.decode()
    : new Promise((resolve, reject) => {
      if (image.complete) return image.naturalWidth ? resolve() : reject(new Error('图片解码失败'));
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', () => reject(new Error('图片解码失败')), { once: true });
    })).then(() => true).catch(() => false);
  stillPreviewImageLoads.set(url, pending);
  if (stillPreviewImageLoads.size > 12) stillPreviewImageLoads.delete(stillPreviewImageLoads.keys().next().value);
  return pending;
}

function styleIntroPreviewText() {
  const scale = state.width ? videoContentRect().width / state.width : 1;
  el.stillPreviewText.style.fontSize = `${state.intro.textSize * scale}px`;
  el.stillPreviewText.style.fontStyle = state.intro.textItalic ? 'italic' : 'normal';
  el.stillPreviewText.style.fontWeight = state.intro.textBold ? '700' : '400';
  el.stillPreviewText.style.fontFamily = state.intro.textFontFamily;
  el.stillPreviewText.style.color = state.intro.textColor;
  el.stillPreviewText.style.left = `${state.intro.textX}%`;
  el.stillPreviewText.style.top = `${state.intro.textY}%`;
  el.stillPreviewText.style.transform = state.intro.textItalic ? 'translate(-50%, -50%) skewX(-8deg)' : 'translate(-50%, -50%)';
  el.stillPreviewSections.style.fontFamily = state.intro.pointsFontFamily;
}

function syncIntroTextPreviewScale() {
  if (state.previewMode !== 'intro' || !state.intro.name) return;
  styleIntroPreviewText();
  renderStillPreviewSections();
}

function renderStillPreviewSections(sections = state.intro.sections) {
  const visibleSections = (Array.isArray(sections) ? sections : []).filter(introSectionHasContent);
  const scale = state.width ? videoContentRect().width / state.width : 1;
  const markup = visibleSections.map(section => {
    if (section.type === 'flow') {
      const steps = section.steps.filter(step => step.title.trim() || step.detail.trim());
      return steps.map((step, index) => `<div class="still-cover-card still-cover-flow-step${section.showBackground === false ? ' is-plain' : ''}${section.textAlign === 'center' ? ' is-text-centered' : ''}" data-intro-layout-id="${esc(step.id)}" style="--flow-text-gap:${(step.textGap ?? section.textGap) * scale}px;left:${step.layout.x}%;top:${step.layout.y}%;width:${step.layout.width}%;height:${step.layout.height}%;font-size:${section.style.fontSize * scale}px;color:${esc(section.style.color)};font-family:${esc(section.style.fontFamily)}"><span class="still-cover-flow-number">${String(index + 1).padStart(2, '0')}</span><div class="still-cover-flow-copy">${step.title.trim() ? `<div class="still-cover-flow-title">${esc(step.title)}</div>` : ''}${step.detail.trim() ? `<div class="still-cover-flow-detail">${esc(step.detail)}</div>` : ''}</div><span class="still-cover-resize-handle" data-intro-resize="${esc(step.id)}" aria-label="调整卡片大小"></span></div>`).join('');
    }
    const kind = section.type === 'scene' ? 'scene' : section.type === 'legacy' ? 'legacy' : 'reminder';
    const heading = section.heading;
    const body = section.type === 'scene' && section.indentStart ? `　　${section.body}` : section.body;
    return `<section class="still-cover-card still-cover-section ${kind}${section.showBackground === false ? ' is-plain' : ''}${section.showDivider ? ' has-divider' : ''}" data-intro-layout-id="${esc(section.id)}" style="left:${section.layout.x}%;top:${section.layout.y}%;width:${section.layout.width}%;height:${section.layout.height}%;font-size:${section.style.fontSize * scale}px;color:${esc(section.style.color)};font-family:${esc(section.style.fontFamily)}">${section.showHeading && heading.trim() ? `<h3 class="still-cover-section-heading">${esc(heading)}</h3>` : ''}<p class="still-cover-section-body">${esc(body)}</p><span class="still-cover-resize-handle" data-intro-resize="${esc(section.id)}" aria-label="调整卡片大小"></span></section>`;
  }).join('');
  el.stillPreviewSections.innerHTML = markup;
  el.stillPreviewSections.hidden = !visibleSections.length;
}

function findIntroCardLayout(id) {
  for (const section of state.intro.sections) {
    if (section.id === id && section.layout) return { layout: section.layout, style: section.style, section };
    if (section.type === 'flow') {
      const step = section.steps.find(item => item.id === id);
      if (step) return { layout: step.layout, style: section.style, section, step };
    }
  }
  return null;
}

function updateIntroCardPreview(id) {
  const model = findIntroCardLayout(id), card = [...el.stillPreviewSections.querySelectorAll('[data-intro-layout-id]')].find(item => item.dataset.introLayoutId === id);
  if (!model || !card) return;
  const { layout, style } = model, scale = state.width ? videoContentRect().width / state.width : 1;
  card.style.left = `${layout.x}%`; card.style.top = `${layout.y}%`; card.style.width = `${layout.width}%`; card.style.height = `${layout.height}%`;
  card.style.fontSize = `${style.fontSize * scale}px`; card.style.color = style.color; card.style.fontFamily = style.fontFamily;
  if (model.step) card.style.setProperty('--flow-text-gap', `${(model.step.textGap ?? model.section.textGap) * scale}px`);
  if (model.section?.type === 'flow') card.classList.toggle('is-text-centered', model.section.textAlign === 'center');
}

function renderStillPreview(mode, position = state.previewTime) {
  const still = mode === 'intro' ? state.intro : state.outro;
  if (!still?.name) { el.stillPreview.hidden = true; state.previewMode = 'main'; return; }
  state.previewMode = mode;
  state.previewTime = position;
  if (still.url) {
    const imageUrl = still.url;
    const sourceChanged = el.stillPreviewImage.src !== imageUrl;
    const imageAlreadyVisible = !sourceChanged && !el.stillPreviewImage.hidden && el.stillPreviewImage.complete && el.stillPreviewImage.naturalWidth > 0;
    if (sourceChanged) {
      el.stillPreviewImage.hidden = true;
      el.stillPreviewImage.src = imageUrl;
    }
    if (!imageAlreadyVisible) el.stillPreview.hidden = true;
    else { el.stillPreview.hidden = false; positionStillPreview(); }
    el.stillPreviewMissing.hidden = true;
    void preloadStillPreviewImage(imageUrl).then(async ready => {
      if (ready && typeof el.stillPreviewImage.decode === 'function') {
        ready = await el.stillPreviewImage.decode().then(() => true).catch(() => false);
      }
      if (state.previewMode !== mode || still.url !== imageUrl) return;
      el.stillPreviewImage.hidden = !ready;
      el.stillPreviewMissing.hidden = ready;
      el.stillPreview.hidden = false;
      positionStillPreview();
    });
  } else {
    el.stillPreview.hidden = false;
    positionStillPreview();
    el.stillPreviewImage.hidden = true;
    el.stillPreviewMissing.hidden = false;
  }
  el.stillPreviewText.innerHTML = mode === 'intro' ? introTitleMarkup(state.intro.text, state.intro.textColorRanges, state.intro.textColor) : '';
  el.stillPreviewText.hidden = mode !== 'intro' || !state.intro.text.trim();
  renderStillPreviewSections(mode === 'intro' ? state.intro.sections : []);
  styleIntroPreviewText();
  renderOverlay(); renderAnnotations(); renderClickEffect(); renderVideoTextVisibility(); updateTransportReadout();
}

function setOutputPlaying(playing) {
  state.outputPlaying = playing;
  for (const button of [el.playToggle, el.fullscreenPlayToggle]) {
    button.textContent = playing ? 'Ⅱ' : '▶';
    button.setAttribute('aria-label', playing ? '暂停' : '播放');
  }
}

function startStillPlayback(mode) {
  clearStillTimer();
  const playbackRevision = state.stillPlaybackRevision;
  state.previewMode = mode;
  state.outputPlaying = true;
  const initialTime = state.previewTime, startedAt = performance.now();
  state.stillTimer = setInterval(() => {
    if (playbackRevision !== state.stillPlaybackRevision || !state.outputPlaying || state.previewMode !== mode) return;
    state.previewTime = initialTime + (performance.now() - startedAt) / 1000;
    if (mode === 'intro' && state.previewTime >= introDuration()) {
      state.previewTime = introDuration();
      clearStillTimer();
      if (state.videoFile) startMainPlayback(sourceAtMainOutput(0));
      else if (state.outro.file) { renderStillPreview('outro', introDuration()); startStillPlayback('outro'); }
      else { state.outputPlaying = false; setOutputPlaying(false); updateTransportReadout(); }
      return;
    }
    if (state.previewTime >= totalOutputDuration()) {
      state.previewTime = totalOutputDuration();
      state.outputPlaying = false;
      clearStillTimer();
      setOutputPlaying(false);
    }
    updateTransportReadout();
  }, 40);
  setOutputPlaying(true);
}

function startMainPlayback(sourceTime) {
  clearStillTimer();
  state.previewFreezeSeek = null;
  const initialFreeze = state.freezeFrames.find(frame => Math.abs(frame.time - sourceTime) < .025 && !state.playedFreezeIds.has(frame.id));
  if (initialFreeze) { startFreezePlayback(initialFreeze); return; }
  state.previewMode = 'main';
  el.stillPreview.hidden = true;
  renderVideoTextVisibility();
  if (Math.abs(el.videoPlayer.currentTime - sourceTime) > .035) el.videoPlayer.currentTime = sourceTime;
  state.currentTime = sourceTime;
  state.lastPlaybackSourceTime = sourceTime;
  updateVideoPlaybackRate();
  state.outputPlaying = true;
  el.videoPlayer.play().catch(() => { state.outputPlaying = false; setOutputPlaying(false); toast('视频无法播放，请重新选择 MP4 或 MOV 文件。', 'error'); });
}

function seekOutputPosition(value, resume = false) {
  const target = clamp(value, 0, totalOutputDuration());
  clearStillTimer(); el.videoPlayer.pause();
  state.outputPlaying = false; setOutputPlaying(false);
  state.previewTime = target;
  syncPlayedFreezeFrames(clamp(target - introDuration(), 0, mainOutputDuration()));
  if (!state.videoFile) {
    if (state.intro.name && target < introDuration()) renderStillPreview('intro', target);
    else if (state.outro.name) renderStillPreview('outro', Math.max(introDuration(), target));
    else if (state.intro.name) renderStillPreview('intro', introDuration());
    updateTransportReadout();
    if (resume) void toggleVideoPlayback();
    return;
  }
  if (target < introDuration() && state.intro.name) {
    renderStillPreview('intro', target);
  } else if (target >= introDuration() + mainOutputDuration() && state.outro.name) {
    renderStillPreview('outro', target);
  } else {
    const mainTime = clamp(target - introDuration(), 0, mainOutputDuration());
    const freeze = freezeAtMainOutput(mainTime);
    const sourceTime = freeze?.time ?? nextRetainedTime(sourceAtMainOutput(mainTime));
    state.previewFreezeSeek = freeze ? { id: freeze.id, outputTime: target } : null;
    if (!freeze) state.previewTime = introDuration() + mainOutputAtSource(sourceTime);
    state.previewMode = 'main'; el.stillPreview.hidden = true;
    el.videoPlayer.currentTime = sourceTime; state.currentTime = sourceTime;
    updateVideoPlaybackRate(); renderOverlay(); renderAnnotations(); renderClickEffect();
  }
  updateTransportReadout();
  if (resume) void toggleVideoPlayback();
}

function playFromBeginning() {
  seekOutputPosition(0);
  void toggleVideoPlayback();
}

function seekSourceTime(sourceTime, resume = false) {
  seekOutputPosition(introDuration() + mainOutputAtSource(nextRetainedTime(sourceTime)), resume);
}

function syncStillSettingsDialog() {
  $('#intro-file-name').textContent = state.intro.name ? `${state.intro.name}${state.intro.file ? '' : '（请重新选择）'}` : '未选择';
  $('#outro-file-name').textContent = state.outro.name ? `${state.outro.name}${state.outro.file ? '' : '（请重新选择）'}` : '未选择';
  $('#intro-default-image-name').textContent = state.defaultStillImages.intro?.name || '未选择';
  $('#outro-default-image-name').textContent = state.defaultStillImages.outro?.name || '未选择';
  $('#intro-default-image-pick').textContent = state.defaultStillImages.intro?.file ? '更换固定片头' : '选择固定片头';
  $('#outro-default-image-pick').textContent = state.defaultStillImages.outro?.file ? '更换固定片尾' : '选择固定片尾';
  $('#intro-default-apply').checked = state.stillImageDefaults.intro;
  $('#outro-default-apply').checked = state.stillImageDefaults.outro;
  $('#intro-image-drop').textContent = state.intro.file ? '更换片头图片' : '拖入或选择图片';
  $('#outro-image-drop').textContent = state.outro.file ? '更换片尾图片' : '拖入或选择图片';
  $('#intro-duration').value = state.intro.durationSec.toFixed(1);
  $('#outro-duration').value = state.outro.durationSec.toFixed(1);
  $('#intro-text').value = state.intro.text;
  $('#intro-text-range-color').value = /^#[0-9a-fA-F]{6}$/.test(state.intro.textColorRanges.at(-1)?.color || '') ? state.intro.textColorRanges.at(-1).color : '#2867d9';
  $('#intro-text-size').value = String(state.intro.textSize);
  $('#intro-text-style-default').title = '将当前片头标题和封面内容文字样式保存为默认值';
  $('#intro-text-font').value = state.intro.textFontFamily;
  $('#intro-text-italic').checked = state.intro.textItalic;
  $('#intro-text-bold').checked = state.intro.textBold;
  $('#intro-text-color').value = state.intro.textColor;
  $('#intro-text-x').value = String(state.intro.textX); $('#intro-text-x-label').textContent = `${state.intro.textX}%`;
  $('#intro-text-y').value = String(state.intro.textY); $('#intro-text-y-label').textContent = `${state.intro.textY}%`;
  renderIntroSectionEditor();
  $('#intro-image-clear').disabled = !state.intro.name;
  $('#outro-image-clear').disabled = !state.outro.name;
}

function renderIntroSectionEditor() {
  const container = $('#intro-section-list');
  if (!container) return;
  const labels = { scene: '功能场景', flow: '流程步骤', reminder: '关键提醒', legacy: '旧版操作要点' };
  container.innerHTML = state.intro.sections.map((section, sectionIndex) => {
    const remove = `<button class="intro-section-remove" type="button" data-intro-section-remove="${esc(section.id)}">删除模块</button>`;
    if (section.type === 'flow') {
      const rows = section.steps.map((step, index) => `<div class="intro-flow-editor-step"><span class="intro-flow-editor-number">${String(index + 1).padStart(2, '0')}</span><div class="intro-flow-editor-fields"><input type="text" maxlength="80" data-intro-flow-field="title" data-intro-section-id="${esc(section.id)}" data-intro-step-id="${esc(step.id)}" value="${esc(step.title)}" placeholder="步骤标题（可留空）">${renderIntroCardControls(step.id, step.layout, step.style, { includeTypography: false, extraContent: `<label class="intro-flow-step-gap">本步骤文字间距（px）<input type="number" min="0" max="200" step="1" value="${step.textGap ?? ''}" placeholder="跟随统一值" data-intro-flow-step-gap="${esc(step.id)}"></label>` })}</div><button class="intro-flow-step-remove" type="button" data-intro-flow-remove="${esc(section.id)}" data-intro-step-id="${esc(step.id)}" aria-label="删除此步骤">×</button></div>`).join('');
      return `<section class="intro-section-editor-card" data-intro-section-card="${esc(section.id)}"><header><strong>${labels.flow} ${sectionIndex + 1}<small>（封面不显示模块标题）</small></strong><label class="check-control"><input type="checkbox" data-intro-section-show-background="${esc(section.id)}" ${section.showBackground ? 'checked' : ''}><span>显示背景底框</span></label>${remove}</header>${renderIntroFlowStyleControls(section)}<div class="intro-flow-editor-list">${rows}</div><button class="tiny-text-button intro-flow-add-step" type="button" data-intro-flow-add="${esc(section.id)}" ${section.steps.length >= 8 ? 'disabled' : ''}>+ 添加流程步骤</button></section>`;
    }
    const heading = section.heading;
    const indentToggle = section.type === 'scene' ? `<label class="check-control"><input type="checkbox" data-intro-section-indent="${esc(section.id)}" ${section.indentStart ? 'checked' : ''}><span>开头空两格</span></label>` : '';
    const reminderFlag = (field, label, checked) => {
      const attr = { showBackground: 'show-background', showHeading: 'show-heading', showDivider: 'show-divider' }[field];
      return `<div class="intro-reminder-flag-default"><label class="check-control"><input type="checkbox" data-intro-section-${attr}="${esc(section.id)}" ${checked ? 'checked' : ''}><span>${label}</span></label><button class="tiny-text-button" type="button" data-intro-section-flag-default="${field}" data-intro-section-id="${esc(section.id)}">设为默认</button></div>`;
    };
    const backgroundControl = section.type === 'reminder'
      ? reminderFlag('showBackground', '显示背景底框', section.showBackground)
      : `<label class="check-control"><input type="checkbox" data-intro-section-show-background="${esc(section.id)}" ${section.showBackground ? 'checked' : ''}><span>显示背景底框</span></label>`;
    const headingControl = section.type === 'reminder'
      ? reminderFlag('showHeading', '封面显示名称', section.showHeading)
      : `<label class="check-control"><input type="checkbox" data-intro-section-show-heading="${esc(section.id)}" ${section.showHeading ? 'checked' : ''}><span>封面显示名称</span></label>`;
    const dividerControl = section.type === 'reminder' ? reminderFlag('showDivider', '显示上方分割线', section.showDivider) : '';
    return `<section class="intro-section-editor-card" data-intro-section-card="${esc(section.id)}"><header><strong>${esc(labels[section.type])}模块</strong>${backgroundControl}${remove}</header><div class="intro-section-heading-fields">${headingControl}${dividerControl}${indentToggle}<input type="text" maxlength="24" data-intro-section-heading="${esc(section.id)}" value="${esc(heading)}" placeholder="模块名称"></div><textarea maxlength="1600" data-intro-section-body="${esc(section.id)}" placeholder="填写${esc(labels[section.type])}内容；留空则不显示">${esc(section.body)}</textarea>${renderIntroCardControls(section.id, section.layout, section.style, { includeDefaultButtons: ['scene', 'reminder'].includes(section.type), defaultType: section.type, openByDefault: ['scene', 'reminder'].includes(section.type) })}</section>`;
  }).join('');
  for (const button of $$('#intro-section-add-actions [data-add-intro-section]')) button.disabled = state.intro.sections.length >= 12;
}

function renderIntroCardControls(id, layout, style, { includeTypography = true, includeDefaultButtons = false, defaultType = 'scene', openByDefault = false, extraContent = '' } = {}) {
  const inputWithDefault = (field, input) => `<div class="intro-card-default-field">${input}${includeDefaultButtons ? `<button class="tiny-text-button" type="button" data-intro-card-default="${esc(field)}" data-intro-card-default-type="${esc(defaultType)}" data-intro-card-default-id="${esc(id)}">设为默认</button>` : ''}</div>`;
  const setting = (field, label, input, inputId) => `<div class="intro-card-setting"><label for="${inputId}">${label}</label>${inputWithDefault(field, input)}</div>`;
  const fields = [
    ['x', '水平位置', layout.x, 0, 95], ['y', '垂直位置', layout.y, 0, 95],
    ['width', '宽度', layout.width, 5, 100], ['height', '高度', layout.height, 3, 100],
  ];
  const layoutFields = fields.map(([field, label, value, min, max]) => {
    const inputId = `intro-card-${esc(id)}-${field}`;
    return setting(field, `${label}（%）`, `<input id="${inputId}" type="number" min="${min}" max="${max}" step="1" value="${Number(value).toFixed(0)}" data-intro-card-id="${esc(id)}" data-intro-card-field="${field}">`, inputId);
  }).join('');
  const typographyFields = includeTypography ? (() => {
    const sizeId = `intro-card-${esc(id)}-fontSize`, fontId = `intro-card-${esc(id)}-fontFamily`, colorId = `intro-card-${esc(id)}-color`;
    return setting('fontSize', '字号（px）', `<input id="${sizeId}" type="number" min="12" max="80" step="1" value="${Number(style.fontSize).toFixed(0)}" data-intro-card-id="${esc(id)}" data-intro-card-field="fontSize">`, sizeId)
      + setting('fontFamily', '字体', `<select id="${fontId}" data-intro-card-id="${esc(id)}" data-intro-card-field="fontFamily">${INTRO_FONT_CHOICES.map(([family, name]) => `<option value="${esc(family)}" ${style.fontFamily === family ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select>`, fontId)
      + setting('color', '字体颜色', `<input id="${colorId}" type="color" value="${esc(style.color)}" data-intro-card-id="${esc(id)}" data-intro-card-field="color">`, colorId);
  })() : '';
  return `<details class="intro-card-controls"${openByDefault ? ' open' : ''}><summary>卡片位置和大小${includeTypography ? '、文字样式' : ''}</summary><div class="intro-card-layout-fields">${layoutFields}${typographyFields}${extraContent}</div></details>`;
}

function renderIntroFlowStyleControls(section) {
  const style = section.style;
  const layout = section.flowLayoutSettings;
  const setting = (field, label, control) => {
    const controlId = `intro-flow-${section.id}-${field}`;
    return `<div class="intro-flow-default-setting"><span>${label}</span><div class="intro-flow-default-control">${control.replaceAll('FLOW_CONTROL_ID', esc(controlId))}<button class="tiny-text-button" type="button" data-intro-flow-field-default="${field}" data-intro-section-id="${esc(section.id)}">设为默认</button></div></div>`;
  };
  const layoutFields = [
    ['x', '水平位置', layout.x, 0, 95], ['firstY', '首张卡片垂直位置', layout.firstY, 0, 95],
    ['cardGap', '每张卡片间距', layout.cardGap, 0, 50], ['width', '宽度', layout.width, 5, 100], ['height', '高度', layout.height, 3, 100],
  ].map(([field, label, value, min, max]) => setting(field, `${label}（%）`, `<input id="FLOW_CONTROL_ID" type="number" min="${min}" max="${max}" step="1" value="${Number(value).toFixed(0)}" data-intro-flow-layout="${field}" data-intro-section-id="${esc(section.id)}">`)).join('');
  return `<div class="intro-flow-common-style"><div class="intro-flow-common-style-heading"><strong>流程步骤统一文字样式</strong><small>应用到本模块的所有步骤卡</small></div><div class="intro-flow-common-style-fields intro-flow-default-fields">${setting('fontSize', '字号（px）', `<input id="FLOW_CONTROL_ID" type="number" min="12" max="80" step="1" value="${Number(style.fontSize).toFixed(0)}" data-intro-flow-style="fontSize" data-intro-section-id="${esc(section.id)}">`)}${setting('fontFamily', '字体', `<select id="FLOW_CONTROL_ID" data-intro-flow-style="fontFamily" data-intro-section-id="${esc(section.id)}">${INTRO_FONT_CHOICES.map(([family, name]) => `<option value="${esc(family)}" ${style.fontFamily === family ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select>`)}${setting('color', '内容颜色', `<input id="FLOW_CONTROL_ID" type="color" value="${esc(style.color)}" data-intro-flow-style="color" data-intro-section-id="${esc(section.id)}">`)}</div><div class="intro-flow-layout-fields intro-flow-card-layout-defaults">${layoutFields}</div><button class="secondary-button intro-flow-center-button" type="button" data-intro-flow-center="${esc(section.id)}">卡片水平居中</button><div class="intro-flow-layout-fields intro-flow-default-fields">${setting('textGap', '统一文字间距（px）', `<input id="FLOW_CONTROL_ID" type="number" min="0" max="200" step="1" value="${section.textGap}" data-intro-flow-layout="textGap" data-intro-section-id="${esc(section.id)}">`)}${setting('textAlign', '文字对齐', `<select id="FLOW_CONTROL_ID" data-intro-flow-layout="textAlign" data-intro-section-id="${esc(section.id)}"><option value="left" ${section.textAlign === 'left' ? 'selected' : ''}>左对齐</option><option value="center" ${section.textAlign === 'center' ? 'selected' : ''}>居中</option></select>`)}</div><small>各项默认值可单独保存；每张卡片下方的位置和大小面板仍可单独调整。</small></div>`;
}

function updateIntroFlowStyleControl(input) {
  const field = input.dataset.introFlowStyle;
  const section = state.intro.sections.find(item => item.id === input.dataset.introSectionId && item.type === 'flow');
  if (!field || !section || (field === 'fontSize' && input.value === '')) return;
  if (field === 'fontSize') section.style.fontSize = clamp(input.value, 12, 80);
  else if (field === 'fontFamily') section.style.fontFamily = normalizeIntroFontFamily(input.value);
  else if (field === 'color' && /^#[0-9a-fA-F]{6}$/.test(input.value)) section.style.color = input.value;
  for (const step of section.steps) updateIntroCardPreview(step.id);
  scheduleSave();
}

function updateIntroFlowLayoutControl(input) {
  const section = state.intro.sections.find(item => item.id === input.dataset.introSectionId && item.type === 'flow');
  const field = input.dataset.introFlowLayout;
  if (!section || !field || (field === 'textGap' && input.value === '')) return;
  if (field === 'textGap') section.textGap = clamp(input.value, 0, 200);
  else if (field === 'textAlign') section.textAlign = input.value === 'center' ? 'center' : 'left';
  else if (['x', 'firstY', 'cardGap', 'width', 'height'].includes(field)) {
    if (input.value === '') return;
    const bounds = { x: [0, 95], firstY: [0, 95], cardGap: [0, 50], width: [5, 100], height: [3, 100] }[field];
    section.flowLayoutSettings[field] = clamp(input.value, bounds[0], bounds[1]);
    const layout = section.flowLayoutSettings;
    for (const [index, step] of section.steps.entries()) {
      step.layout = normalizeIntroCardLayout({
        x: layout.x, y: layout.firstY + index * (layout.height + layout.cardGap), width: layout.width, height: layout.height,
      }, { x: layout.x, y: layout.firstY, width: layout.width, height: layout.height });
      updateIntroCardPreview(step.id);
      for (const fieldInput of $$('#intro-section-list [data-intro-card-id]')) {
        if (fieldInput.dataset.introCardId === step.id && fieldInput.dataset.introCardField in step.layout) {
          fieldInput.value = String(Math.round(step.layout[fieldInput.dataset.introCardField]));
        }
      }
    }
    scheduleSave();
    return;
  }
  for (const step of section.steps) updateIntroCardPreview(step.id);
  scheduleSave();
}

function refreshIntroContent() {
  if (state.previewMode === 'intro' && state.intro.name) renderStillPreview('intro', state.previewTime);
  else renderStillPreviewSections();
  scheduleSave();
}

function bindStillDefaultImageEvents() {
  for (const mode of ['intro', 'outro']) {
    const picker = $(`#${mode}-default-image-file`);
    $(`#${mode}-default-image-pick`).addEventListener('click', () => picker.click());
    picker.addEventListener('change', async () => {
      const file = picker.files?.[0]; picker.value = '';
      if (!file) return;
      if (!file.type.startsWith('image/')) return toast('请选择 PNG、JPG 或 WebP 图片。', 'warn');
      if (file.size > 30 * 1024 * 1024) return toast('固定片头或片尾图片不能超过 30 MB。', 'warn');
      try {
        await cacheDefaultStillImage(mode, file);
        syncStillSettingsDialog();
        toast(`固定${mode === 'intro' ? '片头' : '片尾'}图片已保存；点击“应用片头片尾”后生效。`);
      } catch (error) { toast(error.message || '固定图片无法保存到本机。', 'error'); }
    });
    $(`#${mode}-default-apply`).addEventListener('change', async event => {
      state.stillImageDefaults[mode] = event.target.checked;
      state.stillImagesExplicitlyApplied = false;
      if (!saveStillImageApplyDefaults()) { event.target.checked = !event.target.checked; state.stillImageDefaults[mode] = event.target.checked; return; }
      syncStillSettingsDialog();
    });
  }
}

function setStillImage(mode, file, { fromDefault = false } = {}) {
  const still = mode === 'intro' ? state.intro : state.outro;
  if (!file) return;
  if (!file.type.startsWith('image/')) return toast('请选择 PNG、JPG 或 WebP 图片。', 'warn');
  if (file.size > 30 * 1024 * 1024) return toast('单张片头或片尾图片不能超过 30 MB。', 'warn');
  if (still.url) URL.revokeObjectURL(still.url);
  still.file = file; still.name = file.name; still.url = URL.createObjectURL(file); still.defaultImageApplied = fromDefault;
  if (!fromDefault) state.stillImagesExplicitlyApplied = false;
  void preloadStillPreviewImage(still.url);
  syncStillSettingsDialog();
  void writeProjectAsset(state.projectId, 'still', mode, file, file.name).catch(() => toast('片头片尾图片暂存失败，切换项目后可能需要重新选择。', 'warn'));
  if (state.videoFile && ((mode === 'intro' && state.previewTime < .05) || state.previewMode === mode)) {
    state.outputPlaying = false; clearStillTimer(); el.videoPlayer.pause(); setOutputPlaying(false);
    if (mode === 'intro') renderStillPreview(mode, 0);
    else renderStillPreview(mode, introDuration() + mainOutputDuration());
  } else if (mode === 'intro' && state.videoFile) {
    state.previewTime = introDuration() + mainOutputAtSource(state.currentTime);
  } else if (!state.videoFile) {
    el.videoEmpty.hidden = true;
    renderStillPreview(mode, mode === 'intro' ? 0 : introDuration());
  }
  updateTransportDuration(); updateActions(); scheduleSave();
}

function clearStillImage(mode) {
  const still = mode === 'intro' ? state.intro : state.outro;
  if (still.url) URL.revokeObjectURL(still.url);
  still.file = null; still.url = ''; still.name = ''; still.defaultImageApplied = false;
  state.stillImagesExplicitlyApplied = false;
  void deleteProjectAsset(state.projectId, 'still', mode).catch(() => {});
  if (state.previewMode === mode) {
    clearStillTimer(); state.outputPlaying = false; el.videoPlayer.pause(); setOutputPlaying(false);
    el.stillPreview.hidden = true;
    state.previewMode = 'main';
    state.previewTime = introDuration() + mainOutputAtSource(state.currentTime);
  }
  if (!state.videoFile) {
    if (state.intro.file) renderStillPreview('intro', Math.min(state.previewTime, introDuration()));
    else if (state.outro.file) renderStillPreview('outro', introDuration());
    else { el.videoEmpty.hidden = false; el.stillPreview.hidden = true; state.previewMode = 'main'; state.previewTime = 0; }
  }
  syncStillSettingsDialog(); updateTransportDuration(); updateActions(); scheduleSave();
}

function removeAppliedStillImages() {
  if (!state.intro.name && !state.outro.name) return;
  state.stillImagesExplicitlyApplied = false;
  if (state.intro.name) clearStillImage('intro');
  if (state.outro.name) clearStillImage('outro');
  toast('已移除当前项目的片头片尾；固定图片仍保存在设置中。');
}

function updateStillDuration(mode, value) {
  const still = mode === 'intro' ? state.intro : state.outro;
  const next = clamp(value, .1, 60);
  if (!Number.isFinite(Number(value))) return;
  still.durationSec = next;
  const wasIntro = state.previewMode === 'intro', wasOutro = state.previewMode === 'outro';
  updateTransportDuration(); syncStillSettingsDialog();
  if (wasIntro && state.intro.name) renderStillPreview('intro', Math.min(state.previewTime, introDuration()));
  else if (wasOutro && state.outro.name) renderStillPreview('outro', Math.max(introDuration() + mainOutputDuration(), Math.min(state.previewTime, totalOutputDuration())));
  else if (state.previewMode === 'main') { state.previewTime = introDuration() + mainOutputAtSource(state.currentTime); updateTransportReadout(); }
  scheduleSave();
}

function parseGuide(raw) {
  const lines = String(raw || '').trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const stripPrefix = value => String(value || '').replaceAll('**', '').replace(/^\s*(?:\d+[.)、]|第[一二三四五六七八九十0-9]+步[:：]?|[-*•])\s*/, '').trim();
  const parseSeconds = value => {
    const text = String(value || '').trim().replace(/\s*(?:秒|s)$/i, '');
    if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text);
    if (!/^\d{1,2}:\d{1,2}(?::\d{1,2}(?:\.\d+)?)?$/.test(text)) return NaN;
    const parts = text.split(':').map(Number);
    return parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0] * 3600 + parts[1] * 60 + parts[2];
  };
  const parseRange = value => {
    const match = String(value || '').match(/^\s*(.+?)\s*(?:-|–|—|~|～|至|到)\s*(.+?)\s*$/);
    return match ? [parseSeconds(match[1]), parseSeconds(match[2])] : [NaN, NaN];
  };
  const steps = [];
  for (const line of lines) {
    const cells = line.includes('|') ? line.split('|').map(cell => cell.trim()) : [];
    if (cells[0] === '') cells.shift();
    if (cells.at(-1) === '') cells.pop();
    if (cells.length > 1 && /^(?:步骤标题|步骤名称|标题)$/.test(cells[0]) && cells.some(cell => /开始|结束|时间/.test(cell))) continue;
    if (cells.length > 1 && cells.every(cell => /^:?-{3,}:?$/.test(cell))) continue;
    if (cells.length >= 4) {
      steps.push({ title: stripPrefix(cells[0]), summary: cells[1].replaceAll('**', '').trim(), narration: '', startSec: parseSeconds(cells[2]), endSec: parseSeconds(cells[3]), evidence: '用户步骤稿', confidence: 'manual', annotations: [] });
      continue;
    }
    if (cells.length === 3) {
      const [startSec, endSec] = parseRange(cells[2]);
      if (Number.isFinite(startSec) && Number.isFinite(endSec)) {
        steps.push({ title: stripPrefix(cells[0]), summary: cells[1].replaceAll('**', '').trim(), narration: '', startSec, endSec, evidence: '用户步骤稿', confidence: 'manual', annotations: [] });
        continue;
      }
    }
    if (cells.length === 2) {
      steps.push({ title: stripPrefix(cells[0]), summary: cells[1].replaceAll('**', '').trim(), narration: '', evidence: '用户步骤稿', confidence: 'manual', annotations: [] });
      continue;
    }
    const numbered = line.match(/^\s*(?:\d+[.)、]|第[一二三四五六七八九十0-9]+步[:：]?|[-*•])\s*(.*)$/);
    const text = (numbered ? numbered[1] : line).replaceAll('**', '').trim();
    const bold = line.match(/\*\*(.+?)\*\*/), split = text.match(/^([^：:，,]{2,24})[：:，,]\s*(.+)$/);
    const title = stripPrefix(bold?.[1] || split?.[1] || text.slice(0, 18)) || `步骤 ${steps.length + 1}`;
    steps.push({ title, summary: '', narration: text, evidence: '用户提供的参考步骤', confidence: 'manual', annotations: [] });
  }
  return steps;
}

function distributeTimes(items) {
  const explicitEnd = Math.max(0, ...items.map(item => Number.isFinite(item.endSec) ? item.endSec : 0));
  const duration = state.duration || Math.max(items.length * 6, explicitEnd);
  return items.map((item, index) => {
    const hasRange = Number.isFinite(item.startSec) && Number.isFinite(item.endSec) && item.endSec > item.startSec;
    let startSec = hasRange ? item.startSec : duration * index / items.length;
    let endSec = hasRange ? item.endSec : duration * (index + 1) / items.length;
    if (state.duration) {
      startSec = clamp(startSec, 0, Math.max(0, state.duration - .1));
      endSec = clamp(endSec, startSec + .1, state.duration);
    }
    return normalizeStep({ ...item, startSec, endSec }, duration, index);
  });
}

function renderStepList() {
  el.stepCount.textContent = String(state.steps.length);
  if (!state.steps.length) {
    el.stepList.classList.add('empty-list');
    el.stepList.innerHTML = '<div class="empty-note">可手动添加步骤，或粘贴步骤稿起草。</div>';
    return;
  }
  el.stepList.classList.remove('empty-list');
  el.stepList.innerHTML = state.steps.map((step, index) => `
    <div class="step-row ${step.id === state.activeStepId ? 'active' : ''}" data-step-id="${esc(step.id)}">
      <button class="step-row-select" type="button" data-step-select="${esc(step.id)}" aria-label="选择第 ${index + 1} 步">
        <span class="step-index">${String(index + 1).padStart(2, '0')}</span>
      </button>
      <label class="step-edit-field step-title-field"><span>步骤标题</span><input type="text" maxlength="40" value="${esc(step.title)}" data-step-field="title" data-step-id="${esc(step.id)}" aria-label="第 ${index + 1} 步标题"></label>
      <label class="step-edit-field step-summary-field"><span>卡片说明</span><textarea maxlength="100" rows="2" data-step-field="summary" data-step-id="${esc(step.id)}" aria-label="第 ${index + 1} 步卡片说明">${esc(step.summary)}</textarea></label>
      <label class="step-edit-field step-start-field"><span>开始秒</span><input type="number" min="0" max="${Math.max(.1, state.duration || step.endSec)}" step="0.1" value="${Number(step.startSec).toFixed(1)}" data-step-field="startSec" data-step-id="${esc(step.id)}" aria-label="第 ${index + 1} 步开始秒"></label>
      <label class="step-edit-field step-end-field"><span>结束秒</span><input type="number" min="0.1" max="${Math.max(.1, state.duration || step.endSec)}" step="0.1" value="${Number(step.endSec).toFixed(1)}" data-step-field="endSec" data-step-id="${esc(step.id)}" aria-label="第 ${index + 1} 步结束秒"></label>
      <button class="step-row-delete" type="button" data-step-delete="${esc(step.id)}" aria-label="删除第 ${index + 1} 步" title="删除步骤">×</button>
    </div>`).join('');
  $$('[data-step-select]').forEach(button => button.addEventListener('click', () => selectStep(button.dataset.stepSelect, true)));
  $$('[data-step-field]').forEach(input => input.addEventListener('change', () => {
    const step = state.steps.find(item => item.id === input.dataset.stepId);
    if (!step) return;
    state.activeStepId = step.id;
    if (input.dataset.stepField === 'title' || input.dataset.stepField === 'summary') {
      step[input.dataset.stepField] = input.value.trim().slice(0, input.dataset.stepField === 'summary' ? 100 : 40);
      renderStepList(); renderStepInspector(); renderOverlay(); renderTimeline(); scheduleSave();
    } else updateStep(input.dataset.stepField, input.value);
  }));
  $$('[data-step-delete]').forEach(button => button.addEventListener('click', () => {
    const index = state.steps.findIndex(step => step.id === button.dataset.stepDelete);
    if (index < 0) return;
    state.stepAudioFiles.delete(state.steps[index].id);
    void deleteProjectAsset(state.projectId, 'step-audio', state.steps[index].id).catch(() => {});
    state.steps.splice(index, 1);
    state.activeStepId = state.steps[Math.min(index, state.steps.length - 1)]?.id || '';
    renderAll(); scheduleSave();
  }));
}

function guideSeconds(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0';
  return String(Number(number.toFixed(2)));
}

function formatParsedGuide(steps = state.visualSteps) {
  return steps.map(step => [
    String(step.title || '').trim(),
    String(step.summary || step.description || '').replace(/[\r\n|]+/g, ' ').trim(),
    guideSeconds(step.startSec),
    guideSeconds(step.endSec),
  ].join(' | ')).join('\n');
}

function renderParsedGuide() {
  if (el.parsedGuideOutput) el.parsedGuideOutput.value = formatParsedGuide();
}

function renderSuggestions() {
  if (!state.visualSteps.length) { el.suggestions.hidden = true; el.suggestionList.innerHTML = ''; if (el.parsedGuideOutput) el.parsedGuideOutput.value = ''; return; }
  const isOcrDraft = state.visualStepsSource === 'ocr';
  el.suggestions.hidden = false;
  const suggestionHeading = $('#visual-suggestions .suggestions-heading h2');
  if (suggestionHeading) suggestionHeading.textContent = isOcrDraft ? '画面文字与时间线索' : '视频解析草稿';
  const parsedGuidePanel = $('#visual-suggestions .parsed-guide-output');
  if (parsedGuidePanel) parsedGuidePanel.hidden = isOcrDraft;
  if (isOcrDraft) { if (el.parsedGuideOutput) el.parsedGuideOutput.value = ''; }
  else renderParsedGuide();
  el.suggestionCount.textContent = `${state.visualSteps.length} 步`;
  el.suggestionList.innerHTML = state.visualSteps.map((step, index) => `
    <div class="suggestion-row">
      <span class="suggestion-time">${timeText(step.startSec)}</span>
      <span class="suggestion-copy"><strong>${esc(isOcrDraft ? `画面线索 ${index + 1}` : step.title)}</strong><span>${esc(isOcrDraft ? step.evidence || step.summary || '' : step.summary || step.description || step.narration || step.evidence)}</span></span>
      ${isOcrDraft ? '' : `<button class="tiny-text-button" type="button" data-add-suggestion="${index}">添加</button>`}
    </div>`).join('');
  $$('[data-add-suggestion]').forEach(button => button.addEventListener('click', () => {
    const step = state.visualSteps[Number(button.dataset.addSuggestion)];
    if (step) addStep(normalizeStep(step, state.duration, state.steps.length));
  }));
}

function renderTimeline() {
  el.timelineBlock.hidden = state.steps.length === 0;
  const duration = Math.max(.1, state.duration || Math.max(60, ...state.steps.map(step => step.endSec)));
  el.timeline.innerHTML = '';
  if (!state.steps.length) {
    el.timeline.classList.add('empty-timeline');
    el.timeline.innerHTML = '<div class="timeline-empty">步骤区间会显示在这里，可在右侧调整</div>';
    return;
  }
  el.timeline.classList.remove('empty-timeline');
  state.steps.forEach((step, index) => {
    const segment = document.createElement('button');
    segment.type = 'button';
    segment.className = `timeline-segment ${step.id === state.activeStepId ? 'active' : ''}`;
    const left = clamp(step.startSec / duration * 100, 0, 100);
    const width = clamp((step.endSec - step.startSec) / duration * 100, 2, 100 - left);
    segment.style.left = `${left}%`; segment.style.width = `${width}%`;
    segment.dataset.stepId = step.id;
    segment.title = `${step.title} · ${timeText(step.startSec)}–${timeText(step.endSec)}`;
    segment.innerHTML = `<i class="timeline-edge start" data-edge="start" title="调整开始时间"></i><span>${String(index + 1).padStart(2, '0')} ${esc(step.title)}</span><i class="timeline-edge end" data-edge="end" title="调整结束时间"></i>`;
    segment.addEventListener('pointerdown', beginTimelineDrag);
    segment.addEventListener('click', event => {
      if (segment.dataset.dragged === 'true') { segment.dataset.dragged = 'false'; event.preventDefault(); return; }
      selectStep(step.id, true);
    });
    el.timeline.append(segment);
  });
  el.timelineDuration.textContent = timeText(state.duration);
  el.timelineEnd.textContent = timeText(state.duration);
  el.timelineMid.textContent = timeText(state.duration / 2);
}

function normalizeSpeedSegments(rawSegments = [], duration = state.duration) {
  const allowed = [.5, 1, 1.5, 2];
  const sorted = rawSegments.map(segment => ({
    id: segment.id || uid(), startSec: Number(segment.startSec), endSec: Number(segment.endSec),
    rate: allowed.includes(Number(segment.rate)) ? Number(segment.rate) : .5,
  })).filter(segment => Number.isFinite(segment.startSec) && Number.isFinite(segment.endSec) && segment.endSec > segment.startSec).sort((a, b) => a.startSec - b.startSec);
  let cursor = 0;
  return sorted.flatMap(segment => {
    const startSec = clamp(segment.startSec, cursor, Math.max(cursor, duration - .1));
    const endSec = clamp(segment.endSec, startSec + .1, duration || segment.endSec);
    if (endSec <= startSec) return [];
    cursor = endSec;
    return [{ ...segment, startSec, endSec }];
  });
}

function normalizeFreezeFrames(rawFrames = [], duration = state.duration) {
  const limit = Number.isFinite(duration) && duration > 0 ? duration : Number.MAX_SAFE_INTEGER;
  const sorted = (Array.isArray(rawFrames) ? rawFrames : []).map(frame => ({
    id: frame.id || uid(), time: Number(frame.time), durationSec: clamp(frame.durationSec ?? 3, .1, 60),
  })).filter(frame => Number.isFinite(frame.time)).sort((a, b) => a.time - b.time);
  let lastTime = -Infinity;
  return sorted.flatMap(frame => {
    const time = clamp(frame.time, 0, Math.max(0, limit - .02));
    if (time - lastTime < .08) return [];
    lastTime = time;
    return [{ ...frame, time }];
  });
}

function playbackRateAt(time = state.currentTime) {
  return state.speedSegments.find(segment => time >= segment.startSec && time < segment.endSec)?.rate || 1;
}

function updateVideoPlaybackRate() {
  if (state.videoFile) el.videoPlayer.playbackRate = playbackRateAt(el.videoPlayer.currentTime || 0);
}

function renderSpeedSegments() {
  if (state.previewMode === 'main' && state.videoFile) state.previewTime = introDuration() + mainOutputAtSource(el.videoPlayer.currentTime || 0);
  updateTransportDuration();
  renderFreezeFrames();
  if (!state.speedSegments.length) {
    el.speedSegmentList.innerHTML = '<div class="speed-empty">还没有速度区间。</div>';
    return;
  }
  el.speedSegmentList.innerHTML = state.speedSegments.map((segment, index) => `
    <div class="speed-segment-row" data-speed-id="${esc(segment.id)}">
      <label>开始秒<input type="number" min="0" max="${state.duration}" step="0.1" value="${segment.startSec.toFixed(1)}" data-speed-field="startSec" aria-label="速度区间 ${index + 1} 开始秒"></label>
      <label>结束秒<input type="number" min="0" max="${state.duration}" step="0.1" value="${segment.endSec.toFixed(1)}" data-speed-field="endSec" aria-label="速度区间 ${index + 1} 结束秒"></label>
      <label>速度<select data-speed-field="rate" aria-label="速度区间 ${index + 1} 倍速">${[.5, 1, 1.5, 2].map(rate => `<option value="${rate}" ${rate === segment.rate ? 'selected' : ''}>${rate}×</option>`).join('')}</select></label>
      <button class="speed-segment-delete" type="button" data-delete-speed="${esc(segment.id)}" aria-label="删除速度区间 ${index + 1}" title="删除速度区间">×</button>
    </div>`).join('');
  $$('[data-speed-field]').forEach(input => input.addEventListener('change', () => {
    const current = state.speedSegments.find(segment => segment.id === input.closest('[data-speed-id]')?.dataset.speedId);
    if (!current) return;
    const index = state.speedSegments.findIndex(segment => segment.id === current.id);
    const ordered = [...state.speedSegments].sort((a, b) => a.startSec - b.startSec);
    const orderIndex = ordered.findIndex(segment => segment.id === current.id);
    const previous = ordered[orderIndex - 1], next = ordered[orderIndex + 1];
    if (input.dataset.speedField === 'rate') current.rate = Number(input.value);
    else if (input.dataset.speedField === 'startSec') current.startSec = clamp(input.value, previous?.endSec || 0, Math.min(current.endSec - .1, state.duration - .1));
    else current.endSec = clamp(input.value, current.startSec + .1, next?.startSec || state.duration);
    state.speedSegments[index] = current;
    state.speedSegments.sort((a, b) => a.startSec - b.startSec);
    updateVideoPlaybackRate(); renderSpeedSegments(); scheduleSave();
  }));
  $$('[data-delete-speed]').forEach(button => button.addEventListener('click', () => {
    state.speedSegments = state.speedSegments.filter(segment => segment.id !== button.dataset.deleteSpeed);
    renderSpeedSegments(); scheduleSave();
  }));
}

function addSpeedSegment() {
  if (!state.duration) return toast('先导入视频再设置速度区间。', 'warn');
  const ordered = [...state.speedSegments].sort((a, b) => a.startSec - b.startSec);
  const playerTime = Number(el.videoPlayer.currentTime);
  const playheadTime = state.videoFile && Number.isFinite(playerTime) ? playerTime : state.currentTime;
  let startSec = clamp(playheadTime, 0, state.duration - .1);
  for (const segment of ordered) if (startSec >= segment.startSec && startSec < segment.endSec) startSec = segment.endSec;
  const next = ordered.find(segment => segment.startSec > startSec);
  const defaultDurationSec = 2;
  const endSec = Math.min(state.duration, startSec + defaultDurationSec, next?.startSec ?? Infinity);
  if (endSec - startSec < .1) return toast('当前位置附近没有可用的速度区间。', 'warn');
  state.speedSegments.push({ id: uid(), startSec, endSec, rate: .5 });
  state.speedSegments.sort((a, b) => a.startSec - b.startSec);
  renderSpeedSegments(); scheduleSave();
}

function renderFreezeFrames() {
  $('#freeze-frame-add').disabled = !state.videoFile;
  const list = $('#freeze-frame-list');
  if (!state.freezeFrames.length) {
    list.innerHTML = '<div class="freeze-frame-empty">还没有定格帧。</div>';
    return;
  }
  list.innerHTML = state.freezeFrames.map((frame, index) => `
    <div class="freeze-frame-row" data-freeze-id="${esc(frame.id)}">
      <label>定格帧（秒）<input type="number" min="0" max="${Math.max(0, state.duration - .02).toFixed(1)}" step="0.1" value="${frame.time.toFixed(1)}" data-freeze-field="time" aria-label="定格帧 ${index + 1} 时间"></label>
      <label>停留时长（秒）<input type="number" min="0.1" max="60" step="0.1" value="${frame.durationSec.toFixed(1)}" data-freeze-field="durationSec" aria-label="定格帧 ${index + 1} 停留时长"></label>
      <button class="freeze-frame-delete" type="button" data-delete-freeze="${esc(frame.id)}" aria-label="删除定格帧 ${index + 1}" title="删除定格帧">×</button>
    </div>`).join('');
  $$('[data-freeze-field]').forEach(input => input.addEventListener('change', () => updateFreezeFrame(input)));
  $$('[data-delete-freeze]').forEach(button => button.addEventListener('click', () => deleteFreezeFrame(button.dataset.deleteFreeze)));
}

function addFreezeFrame() {
  if (!state.videoFile || !state.duration) return toast('先导入视频再添加定格帧。', 'warn');
  const playhead = el.videoPlayer.currentTime || state.currentTime;
  const time = clamp(nextRetainedFreezeTime(playhead), 0, Math.max(0, state.duration - .02));
  if (state.freezeFrames.some(frame => Math.abs(frame.time - time) < .08)) return toast('这个时间点附近已有定格帧。', 'warn');
  if (state.outputPlaying) { state.outputPlaying = false; clearStillTimer(); el.videoPlayer.pause(); setOutputPlaying(false); }
  const frame = { id: uid(), time, durationSec: 3 };
  state.freezeFrames.push(frame);
  state.freezeFrames = normalizeFreezeFrames(state.freezeFrames, state.duration);
  renderSpeedSegments(); seekSourceTime(time); scheduleSave();
}

function updateFreezeFrame(input) {
  const frame = state.freezeFrames.find(item => item.id === input.closest('[data-freeze-id]')?.dataset.freezeId);
  if (!frame) return;
  if (state.outputPlaying) { state.outputPlaying = false; clearStillTimer(); el.videoPlayer.pause(); setOutputPlaying(false); }
  if (input.dataset.freezeField === 'time') {
    const time = clamp(nextRetainedFreezeTime(clamp(input.value, 0, Math.max(0, state.duration - .02))), 0, Math.max(0, state.duration - .02));
    if (state.freezeFrames.some(item => item.id !== frame.id && Math.abs(item.time - time) < .08)) {
      toast('这个时间点附近已有定格帧。', 'warn'); renderFreezeFrames(); return;
    }
    frame.time = time;
  } else frame.durationSec = clamp(input.value, .1, 60);
  state.freezeFrames.sort((a, b) => a.time - b.time);
  renderSpeedSegments(); seekSourceTime(frame.time); scheduleSave();
}

function deleteFreezeFrame(id) {
  const wasActive = state.activeFreezePlayback === id;
  const frame = state.freezeFrames.find(item => item.id === id);
  state.freezeFrames = state.freezeFrames.filter(frame => frame.id !== id);
  state.playedFreezeIds.delete(id);
  if (wasActive) clearStillTimer();
  renderSpeedSegments(); scheduleSave();
  if (wasActive && frame && state.videoFile) startMainPlayback(frame.time);
}

function beginTimelineDrag(event) {
  const segment = event.currentTarget;
  const step = state.steps.find(item => item.id === segment.dataset.stepId);
  if (!step || !state.duration) return;
  const ordered = [...state.steps].sort((a, b) => a.startSec - b.startSec);
  const index = ordered.findIndex(item => item.id === step.id);
  state.timelineDrag = { pointerId: event.pointerId, segment, stepId: step.id, mode: event.target.closest('[data-edge]')?.dataset.edge || 'move', originX: event.clientX, trackWidth: el.timeline.clientWidth, start: step.startSec, end: step.endSec, previousId: ordered[index - 1]?.id || '', nextId: ordered[index + 1]?.id || '', moved: false };
  state.activeStepId = step.id;
  renderStepList(); renderStepInspector(); renderOverlay(); renderAnnotations(); renderClickEffect();
  segment.setPointerCapture(event.pointerId);
  event.preventDefault(); event.stopPropagation();
}

function moveTimelineDrag(event) {
  const drag = state.timelineDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const step = state.steps.find(item => item.id === drag.stepId);
  if (!step) return;
  const previous = state.steps.find(item => item.id === drag.previousId);
  const next = state.steps.find(item => item.id === drag.nextId);
  const delta = (event.clientX - drag.originX) / Math.max(1, drag.trackWidth) * state.duration;
  if (Math.abs(event.clientX - drag.originX) > 2) drag.moved = true;
  if (drag.mode === 'start') {
    step.startSec = clamp(drag.start + delta, previous ? previous.startSec + .1 : 0, step.endSec - .1);
    if (previous) previous.endSec = step.startSec;
  } else if (drag.mode === 'end') {
    step.endSec = clamp(drag.end + delta, step.startSec + .1, next ? next.endSec - .1 : state.duration);
    if (next) next.startSec = step.endSec;
  } else {
    const span = drag.end - drag.start;
    const min = previous ? previous.startSec + .1 : 0;
    const max = (next ? next.endSec : state.duration) - span;
    step.startSec = clamp(drag.start + delta, min, Math.max(min, max));
    step.endSec = step.startSec + span;
    if (previous) previous.endSec = step.startSec;
    if (next) next.startSec = step.endSec;
  }
  state.activeStepId = step.id;
  renderStepList(); renderStepInspector(); renderOverlay(); renderClickEffect(); updateTimelineGeometry();
  event.preventDefault();
}

function finishTimelineDrag(event) {
  const drag = state.timelineDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  state.timelineDrag = null;
  if (!drag.moved) return;
  drag.segment.dataset.dragged = 'true';
  const step = state.steps.find(item => item.id === drag.stepId);
  if (step && state.videoFile) {
    el.videoPlayer.pause();
    const stepLength = Math.max(.001, step.endSec - step.startSec);
    const seekTime = Math.min(step.endSec - .001, step.startSec + Math.min(.08, stepLength / 2));
    el.videoPlayer.currentTime = seekTime;
    state.currentTime = seekTime;
    state.previewMode = 'main'; el.stillPreview.hidden = true;
    state.previewTime = introDuration() + mainOutputAtSource(seekTime);
    updateVideoPlaybackRate();
  }
  renderTimeline(); renderStepList(); renderStepInspector(); renderOverlay(); renderClickEffect(); scheduleSave();
}

function updateTimelineGeometry() {
  const duration = Math.max(.1, state.duration || .1);
  for (const segment of el.timeline.querySelectorAll('.timeline-segment')) {
    const step = state.steps.find(item => item.id === segment.dataset.stepId);
    if (!step) continue;
    const left = clamp(step.startSec / duration * 100, 0, 100);
    segment.style.left = `${left}%`;
    segment.style.width = `${clamp((step.endSec - step.startSec) / duration * 100, 2, 100 - left)}%`;
    segment.title = `${step.title} · ${timeText(step.startSec)}–${timeText(step.endSec)}`;
  }
}

function videoContentRect() {
  if (!state.videoFile) return el.stage.getBoundingClientRect();
  const rect = el.videoPlayer.getBoundingClientRect();
  if (!state.width || !state.height || !rect.width || !rect.height) return rect;
  const fullscreen = el.stage.classList.contains('is-preview-fullscreen') || document.fullscreenElement === el.stage || el.stage.matches(':fullscreen');
  const cover = el.stage.classList.contains('is-cover') && !fullscreen;
  const scale = cover ? Math.max(rect.width / state.width, rect.height / state.height) : Math.min(rect.width / state.width, rect.height / state.height);
  const width = state.width * scale, height = state.height * scale;
  return { left: rect.left + (rect.width - width) / 2, top: rect.top + (rect.height - height) / 2, width, height };
}

function renderOverlay() {
  const step = activeStepAt();
  if (!state.videoFile || !step) { el.stepOverlay.hidden = true; return; }
  const index = state.steps.findIndex(item => item.id === step.id);
  el.stepOverlay.hidden = false;
  el.stepOverlay.className = `step-overlay style-${state.cardStyle}`;
  el.stepOverlay.style.setProperty('--step-accent', state.cardAccent);
  el.stepOverlay.style.setProperty('--step-opacity', String(state.cardOpacity / 100));
  const backgroundOpacity = state.cardOpacity / 100;
  el.stepOverlay.style.setProperty('--step-background', colorWithAlpha(state.cardBackgroundColor, backgroundOpacity));
  const rect = videoContentRect();
  const stageRect = el.stage.getBoundingClientRect();
  const width = rect.width * (step.cardWidth ?? state.cardWidth) / 100;
  const previewCardScale = width / 770;
  step.cardPosition ||= { x: .5, y: state.cardPosition === 'top' ? .06 : .78 };
  const position = step.cardPosition;
  el.stepOverlay.style.width = `${width}px`;
  el.stepOverlay.style.left = `${rect.left - stageRect.left + clamp(position.x, width / 2 / Math.max(1, rect.width), 1 - width / 2 / Math.max(1, rect.width)) * rect.width}px`;
  el.stepOverlay.style.top = `${rect.top - stageRect.top + position.y * rect.height}px`;
  el.stepOverlay.style.setProperty('--step-font', `"${step.fontFamily}", "PingFang SC", Arial, sans-serif`);
  el.stepOverlay.style.setProperty('--step-title-size', `${step.titleSize * previewCardScale}px`);
  el.stepOverlay.style.setProperty('--step-summary-size', `${step.descriptionSize * previewCardScale}px`);
  el.stepOverlay.style.setProperty('--step-badge-size', `${58 * previewCardScale}px`);
  el.stepOverlay.style.setProperty('--step-badge-font-size', `${20 * previewCardScale}px`);
  el.stepOverlay.style.setProperty('--step-count-size', `${22 * previewCardScale}px`);
  el.stepOverlay.style.setProperty('--step-progress-size', `${6 * previewCardScale}px`);
  el.stepOverlay.querySelector('.overlay-number').textContent = `${index + 1}/${state.steps.length}`;
  el.stepOverlay.querySelector('.overlay-title').textContent = step.title || '';
  el.stepOverlay.querySelector('.overlay-summary').textContent = step.summary || step.narration || '';
  el.stepOverlay.querySelector('.overlay-progress').innerHTML = state.steps.map((_, i) => `<i class="${i <= index ? 'done' : ''}"></i>`).join('');
  const cardRect = el.stepOverlay.getBoundingClientRect();
  const maxY = Math.max(0, rect.height - cardRect.height);
  if (position.y * rect.height > maxY) el.stepOverlay.style.top = `${rect.top - stageRect.top + maxY}px`;
}

function beginCardDrag(event) {
  const step = activeStepAt();
  if (!step || event.button !== 0 || state.effectPointMode) return;
  event.preventDefault(); event.stopPropagation();
  state.activeStepId = step.id;
  const card = el.stepOverlay.getBoundingClientRect();
  const video = videoContentRect();
  step.cardPosition ||= { x: .5, y: .78 };
  state.cardDrag = { pointerId: event.pointerId, stepId: step.id, offsetX: event.clientX - card.left, offsetY: event.clientY - card.top, videoWidth: video.width, videoHeight: video.height };
  el.stepOverlay.setPointerCapture(event.pointerId);
  renderStepInspector(); renderStepList();
}

function moveCardDrag(event) {
  const drag = state.cardDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const step = state.steps.find(item => item.id === drag.stepId);
  if (!step) return;
  const video = videoContentRect();
  const stage = el.stage.getBoundingClientRect();
  const cardWidth = video.width * (step.cardWidth ?? state.cardWidth) / 100;
  const cardHeight = el.stepOverlay.getBoundingClientRect().height;
  const left = event.clientX - video.left - drag.offsetX;
  const top = event.clientY - video.top - drag.offsetY;
  step.cardPosition = {
    x: clamp((left + cardWidth / 2) / Math.max(1, video.width), cardWidth / 2 / Math.max(1, video.width), 1 - cardWidth / 2 / Math.max(1, video.width)),
    y: clamp(top / Math.max(1, video.height), 0, Math.max(0, (video.height - cardHeight) / Math.max(1, video.height))),
  };
  renderOverlay();
  $('#position-readout').textContent = `X ${Math.round(step.cardPosition.x * 100)}% · Y ${Math.round(step.cardPosition.y * 100)}%`;
  event.preventDefault();
}

function finishCardDrag(event) {
  if (!state.cardDrag || event.pointerId !== state.cardDrag.pointerId) return;
  state.cardDrag = null; scheduleSave();
}

function renderVideoTextVisibility() {
  const visible = Boolean(state.videoFile && state.previewMode === 'main');
  const time = Number(el.videoPlayer.currentTime || state.currentTime || 0);
  el.videoTextLayer.hidden = !visible || !state.videoTextNotes.length;
  for (const item of el.videoTextLayer.querySelectorAll('[data-video-text-id]')) {
    const note = state.videoTextNotes.find(entry => entry.id === item.dataset.videoTextId);
    item.hidden = !visible || !note || time < note.startSec || time >= note.endSec;
    item.classList.toggle('is-selected', note?.id === state.selectedVideoTextId);
  }
}

function renderVideoTextList() {
  const list = $('#video-text-list');
  list.innerHTML = state.videoTextNotes.map((note, index) => `
    <div class="video-text-row ${note.id === state.selectedVideoTextId ? 'active' : ''}" data-video-text-row="${esc(note.id)}">
      <button class="video-text-row-select" type="button" data-video-text-select="${esc(note.id)}">
        <span class="video-text-row-index">${String(index + 1).padStart(2, '0')}</span>
        <span class="video-text-row-copy"><strong>${esc(note.text || '未填写文字说明')}</strong><small>${timeText(note.startSec)} 起 · 停留 ${(note.endSec - note.startSec).toFixed(1)} 秒</small></span>
      </button>
      <button class="video-text-row-delete" type="button" data-video-text-delete="${esc(note.id)}" aria-label="删除文字说明 ${index + 1}">×</button>
    </div>`).join('');
  $('#video-text-empty-list').hidden = Boolean(state.videoTextNotes.length);
}

function renderVideoTextEditor() {
  const note = state.videoTextNotes.find(item => item.id === state.selectedVideoTextId);
  $('#video-text-empty').hidden = Boolean(note);
  $('#video-text-editor').hidden = !note;
  $('#video-text-add').disabled = !state.videoFile;
  if (!note) return;
  $('#video-text-content').value = note.text;
  $('#video-text-start').value = note.startSec.toFixed(1);
  $('#video-text-duration').value = (note.endSec - note.startSec).toFixed(1);
  $('#video-text-auto-size').checked = note.autoSize;
  $('#video-text-width').value = String(Math.round(note.width));
  $('#video-text-height').value = String(Math.round(note.height));
  $('#video-text-width').disabled = note.autoSize;
  $('#video-text-height').disabled = note.autoSize;
  $('#video-text-font').value = note.fontFamily;
  $('#video-text-size-range').value = String(note.fontSize);
  $('#video-text-size-number').value = String(note.fontSize);
  $('#video-text-bold').checked = note.bold;
  $('#video-text-italic').checked = note.italic;
  $('#video-text-color').value = note.color;
  $('#video-text-background').value = note.backgroundColor;
  $('#video-text-background-opacity').value = String(note.backgroundOpacity);
  $('#video-text-background-opacity-label').textContent = `${note.backgroundOpacity}%`;
  $('#video-text-default-summary').textContent = videoTextStyleDefaultSummary();
}

function videoTextStyleDefaultSummary() {
  const style = state.videoTextStyleDefault;
  const size = style.autoSize ? '文字自适应大小' : `${style.width}% × ${style.height}%`;
  return `新文字默认：${style.fontFamily} · ${style.fontSize}px · ${size} · ${style.bold ? '加粗' : '常规'} · ${style.italic ? '斜体' : '常规'} · 底色透明度 ${style.backgroundOpacity}%`;
}

function renderVideoTextLayer() {
  const layer = el.videoTextLayer;
  layer.innerHTML = '';
  if (state.videoFile) {
    const rect = videoContentRect(), stageRect = el.stage.getBoundingClientRect();
    const scale = rect.width / Math.max(1, state.width || rect.width);
    layer.style.left = `${rect.left - stageRect.left}px`;
    layer.style.top = `${rect.top - stageRect.top}px`;
    layer.style.width = `${rect.width}px`;
    layer.style.height = `${rect.height}px`;
    layer.hidden = state.previewMode !== 'main';
    for (const note of state.videoTextNotes) {
      const item = document.createElement('div');
      item.className = `video-text-item${note.autoSize ? ' is-auto-size' : ''}`;
      item.dataset.videoTextId = note.id;
      item.textContent = note.text || '文字说明';
      item.setAttribute('aria-label', `画面文字说明，可拖动调整位置${note.autoSize ? '' : '和大小'}`);
      item.style.left = `${note.x * 100}%`;
      item.style.top = `${note.y * 100}%`;
      item.style.width = note.autoSize ? 'max-content' : `${note.width}%`;
      item.style.height = note.autoSize ? 'auto' : `${note.height}%`;
      item.style.maxWidth = note.autoSize ? '60%' : 'none';
      item.style.fontFamily = `"${note.fontFamily}", "PingFang SC", Arial, sans-serif`;
      item.style.fontSize = `${note.fontSize * scale}px`;
      item.style.fontWeight = note.bold ? '700' : '400';
      item.style.fontStyle = note.italic ? 'italic' : 'normal';
      item.style.color = note.color;
      item.style.backgroundColor = colorWithAlpha(note.backgroundColor, note.backgroundOpacity / 100);
      const resizeHandle = document.createElement('span');
      resizeHandle.className = 'video-text-resize-handle';
      resizeHandle.dataset.videoTextResize = note.id;
      resizeHandle.setAttribute('aria-label', '调整文字卡片大小');
      item.append(resizeHandle);
      layer.append(item);
      if (note.autoSize) {
        const itemRect = item.getBoundingClientRect(), layerRect = layer.getBoundingClientRect();
        const minX = itemRect.width / Math.max(1, layerRect.width) / 2;
        const minY = itemRect.height / Math.max(1, layerRect.height) / 2;
        note.x = clamp(note.x, minX, 1 - minX);
        note.y = clamp(note.y, minY, 1 - minY);
        item.style.left = `${note.x * 100}%`;
        item.style.top = `${note.y * 100}%`;
      }
    }
  }
  renderVideoTextVisibility();
}

function renderVideoTextNotes() {
  renderVideoTextLayer();
  renderVideoTextList();
  renderVideoTextEditor();
}

function addVideoTextNote() {
  if (!state.videoFile) return toast('先导入视频，再添加画面文字说明。', 'warn');
  el.videoPlayer.pause(); state.outputPlaying = false; setOutputPlaying(false);
  state.previewMode = 'main'; el.stillPreview.hidden = true;
  const startSec = clamp(state.currentTime, 0, Math.max(0, state.duration - .1));
  const endSec = Math.min(state.duration, startSec + Math.min(4, Math.max(.1, state.duration - startSec)));
  const note = normalizeVideoTextNote({ ...state.videoTextStyleDefault, text: '在这里输入说明文字', startSec, endSec, x: .5, y: .5 });
  state.videoTextNotes.push(note);
  state.selectedVideoTextId = note.id;
  renderVideoTextNotes(); scheduleSave();
  $('#video-text-content').focus(); $('#video-text-content').select();
}

function updateSelectedVideoText(field, value) {
  const note = state.videoTextNotes.find(item => item.id === state.selectedVideoTextId);
  if (!note) return;
  if (field === 'text') note.text = String(value).slice(0, 240);
  else if (field === 'autoSize') note.autoSize = Boolean(value);
  else if (field === 'width') { note.autoSize = false; note.width = clamp(value, 8, 95); note.x = clamp(note.x, note.width / 200, 1 - note.width / 200); }
  else if (field === 'height') { note.autoSize = false; note.height = clamp(value, 3, 95); note.y = clamp(note.y, note.height / 200, 1 - note.height / 200); }
  else if (field === 'startSec') {
    note.startSec = clamp(value, 0, Math.max(0, state.duration - .1));
    if (note.endSec <= note.startSec) note.endSec = Math.min(state.duration, note.startSec + .1);
  } else if (field === 'durationSec') {
    note.endSec = Math.min(state.duration, note.startSec + clamp(value, .1, 60));
  } else if (field === 'fontSize') note.fontSize = clamp(value, 16, 120);
  else if (field === 'backgroundOpacity') note.backgroundOpacity = clamp(value, 0, 100);
  else if (field === 'bold' || field === 'italic') note[field] = Boolean(value);
  else if (field === 'fontFamily') note.fontFamily = VIDEO_TEXT_FONT_CHOICES.includes(value) ? value : 'PingFang SC';
  else if (field === 'color' || field === 'backgroundColor') note[field] = /^#[0-9a-fA-F]{6}$/.test(value) ? value : note[field];
  renderVideoTextLayer();
  renderVideoTextList();
  if (field !== 'text') renderVideoTextEditor();
  scheduleSave();
}

function deleteVideoTextNote(id = state.selectedVideoTextId) {
  state.videoTextNotes = state.videoTextNotes.filter(note => note.id !== id);
  if (state.selectedVideoTextId === id) state.selectedVideoTextId = state.videoTextNotes[0]?.id || '';
  renderVideoTextNotes(); scheduleSave();
}

function applyVideoTextBackgroundToAll() {
  const note = state.videoTextNotes.find(item => item.id === state.selectedVideoTextId);
  if (!note) return toast('先添加并选择一条画面文字说明。', 'warn');
  for (const item of state.videoTextNotes) {
    item.backgroundColor = note.backgroundColor;
    item.backgroundOpacity = note.backgroundOpacity;
  }
  state.videoTextStyleDefault.backgroundColor = note.backgroundColor;
  state.videoTextStyleDefault.backgroundOpacity = note.backgroundOpacity;
  let defaultSaved = true;
  try { localStorage.setItem(VIDEO_TEXT_STYLE_DEFAULT_KEY, JSON.stringify(state.videoTextStyleDefault)); }
  catch { defaultSaved = false; }
  renderVideoTextNotes();
  scheduleSave();
  toast(defaultSaved ? '已将当前底色和透明度统一应用到全部文字卡片及新卡片默认值。' : '底色已应用到现有卡片，但无法保存为新卡片默认值。', defaultSaved ? 'success' : 'error');
}

function selectVideoTextNote(id, seek = true) {
  const note = state.videoTextNotes.find(item => item.id === id);
  if (!note) return;
  state.selectedVideoTextId = note.id;
  if (seek && state.videoFile) {
    state.previewMode = 'main'; el.stillPreview.hidden = true;
    seekSourceTime(note.startSec);
  }
  renderVideoTextNotes();
}

function beginVideoTextDrag(event) {
  const item = event.target.closest('[data-video-text-id]');
  if (!item || event.button !== 0) return;
  const note = state.videoTextNotes.find(entry => entry.id === item.dataset.videoTextId);
  if (!note) return;
  const resize = Boolean(event.target.closest('[data-video-text-resize]'));
  if (resize && note.autoSize) {
    const itemRect = item.getBoundingClientRect(), layerRect = el.videoTextLayer.getBoundingClientRect();
    note.width = clamp(itemRect.width / Math.max(1, layerRect.width) * 100, 8, 95);
    note.height = clamp(itemRect.height / Math.max(1, layerRect.height) * 100, 3, 95);
    note.autoSize = false;
    item.classList.remove('is-auto-size');
    item.style.width = `${note.width}%`;
    item.style.height = `${note.height}%`;
    item.style.maxWidth = 'none';
  }
  event.preventDefault(); event.stopPropagation(); state.suppressStageClick = true;
  state.selectedVideoTextId = note.id;
  for (const element of el.videoTextLayer.querySelectorAll('[data-video-text-id]')) element.classList.toggle('is-selected', element === item);
  state.videoTextDrag = {
    id: note.id, pointerId: event.pointerId, resize,
    startX: event.clientX, startY: event.clientY,
    rect: videoContentRect(), layout: { x: note.x, y: note.y, width: note.width, height: note.height },
  };
  item.setPointerCapture(event.pointerId);
  renderVideoTextList(); renderVideoTextEditor();
}

function moveVideoTextDrag(event) {
  const drag = state.videoTextDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const note = state.videoTextNotes.find(item => item.id === drag.id);
  if (!note) return;
  const dx = (event.clientX - drag.startX) / Math.max(1, drag.rect.width);
  const dy = (event.clientY - drag.startY) / Math.max(1, drag.rect.height);
  if (drag.resize) {
    note.width = clamp(drag.layout.width + dx * 100, 8, 95);
    note.height = clamp(drag.layout.height + dy * 100, 3, 95);
    note.x = clamp(note.x, note.width / 200, 1 - note.width / 200);
    note.y = clamp(note.y, note.height / 200, 1 - note.height / 200);
  } else {
    note.x = clamp(drag.layout.x + dx, note.width / 200, 1 - note.width / 200);
    note.y = clamp(drag.layout.y + dy, note.height / 200, 1 - note.height / 200);
  }
  const item = [...el.videoTextLayer.querySelectorAll('[data-video-text-id]')].find(element => element.dataset.videoTextId === note.id);
  if (item) {
    item.style.left = `${note.x * 100}%`; item.style.top = `${note.y * 100}%`;
    item.style.width = `${note.width}%`; item.style.height = `${note.height}%`;
  }
  if (drag.resize) {
    $('#video-text-width').value = String(Math.round(note.width));
    $('#video-text-height').value = String(Math.round(note.height));
  }
  event.preventDefault();
}

function finishVideoTextDrag(event) {
  if (!state.videoTextDrag || (event?.pointerId != null && event.pointerId !== state.videoTextDrag.pointerId)) return;
  state.videoTextDrag = null; scheduleSave();
  setTimeout(() => { state.suppressStageClick = false; }, 0);
}

function renderAnnotations() {
  const step = activeStepAt();
  if (!state.videoFile || !step || !state.highlightsEnabled) { el.annotationShapes.innerHTML = ''; return; }
  const width = state.width || 1000; const height = state.height || 1000;
  const contentRect = videoContentRect(); const stageRect = el.stage.getBoundingClientRect();
  el.annotationLayer.style.left = `${contentRect.left - stageRect.left}px`;
  el.annotationLayer.style.top = `${contentRect.top - stageRect.top}px`;
  el.annotationLayer.style.width = `${contentRect.width}px`;
  el.annotationLayer.style.height = `${contentRect.height}px`;
  el.annotationLayer.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const selected = state.selectedAnnotationId;
  const markup = (step.annotations || []).filter(annotation => annotation.enabled !== false).map(annotation => {
    const x = annotation.x * width, y = annotation.y * height, w = annotation.width * width, h = annotation.height * height;
    const color = /^#[0-9a-fA-F]{6}$/.test(annotation.color || '') ? annotation.color : state.cardAccent;
    const sw = annotation.strokeWidth || 4;
    const id = esc(annotation.id);
    const label = annotation.label ? `<text x="${x + 7}" y="${Math.max(22, y - 8)}" fill="${color}" stroke="#fff" stroke-width="4" paint-order="stroke" font-size="22" font-weight="600">${esc(annotation.label)}</text>` : '';
    const active = annotation.id === selected ? ' selected' : '';
    if (annotation.kind === 'circle') return `<g><ellipse class="annotation-shape${active}" data-annotation-id="${id}" cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${color}" fill-opacity=".035" stroke="${color}" stroke-width="${sw}"/><circle class="annotation-handle" data-annotation-id="${id}" data-handle="resize" cx="${x + w}" cy="${y + h}" r="9"/>${label}</g>`;
    if (annotation.kind === 'arrow') {
      const endX = annotation.endX * width, endY = annotation.endY * height;
      return `<g><defs><marker id="arrowhead-${id}" markerWidth="16" markerHeight="16" refX="12" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1 L13 6 L1 11 z" fill="${color}"/></marker></defs><line class="annotation-hit" data-annotation-id="${id}" x1="${x}" y1="${y}" x2="${endX}" y2="${endY}"/><line class="annotation-line${active}" data-annotation-id="${id}" x1="${x}" y1="${y}" x2="${endX}" y2="${endY}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" marker-end="url(#arrowhead-${id})"/><circle class="annotation-end-handle" data-annotation-id="${id}" data-handle="end" cx="${endX}" cy="${endY}" r="10"/>${label}</g>`;
    }
    return `<g><rect class="annotation-shape${active}" data-annotation-id="${id}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${color}" fill-opacity=".035" stroke="${color}" stroke-width="${sw}"/><rect class="annotation-hit" data-annotation-id="${id}" x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent" stroke="transparent" stroke-width="20"/><circle class="annotation-handle" data-annotation-id="${id}" data-handle="resize" cx="${x + w}" cy="${y + h}" r="9"/>${label}</g>`;
  }).join('');
  el.annotationShapes.innerHTML = markup;
  bindAnnotationPointerEvents();
}

function clickPointCollection() {
  const playbackPoint = activeClickPointAtPlayback();
  if (playbackPoint) {
    const owner = state.steps.find(step => step.clickPoints?.some(point => point.id === playbackPoint.id));
    if (owner) { owner.clickPoints ||= []; return { step: owner, points: owner.clickPoints }; }
    if (state.videoClickPoints.some(point => point.id === playbackPoint.id)) return { step: null, points: state.videoClickPoints };
  }
  const step = selectedStep();
  if (step) { step.clickPoints ||= []; return { step, points: step.clickPoints }; }
  return { step: null, points: state.videoClickPoints };
}

function allClickPoints() {
  return dedupeClickPoints([...state.steps.flatMap(step => step.clickPoints || []), ...state.videoClickPoints]);
}

function currentMainOutputTime() {
  return state.activeFreezePlayback || state.previewFreezeSeek
    ? Math.max(0, state.previewTime - introDuration())
    : mainOutputAtSource(state.currentTime);
}

function clickPointOutputElapsed(point) {
  return currentMainOutputTime() - clickPointMainOutputStart(point);
}

function clickPointMainOutputStart(point) {
  const freeze = point.freezeFrameId && state.freezeFrames.find(frame => frame.id === point.freezeFrameId);
  if (freeze) return freezeOutputStart(freeze.id) + clamp(point.freezeOffsetSec, 0, freeze.durationSec);
  return mainOutputAtSource(Number(point.time || 0));
}

function activeClickPointAtPlayback() {
  if (!state.videoFile || !state.outputPlaying || state.previewMode !== 'main') return null;
  return allClickPoints().filter(point => {
    const elapsed = clickPointOutputElapsed(point);
    return elapsed >= 0 && elapsed <= Math.max(.1, Number(point.durationSec) || 1.5);
  }).sort((a, b) => clickPointMainOutputStart(b) - clickPointMainOutputStart(a))[0] || null;
}

function syncClickPointPlaybackList() {
  const marker = activeClickPointAtPlayback();
  const owner = marker && state.steps.find(step => step.clickPoints?.some(point => point.id === marker.id));
  const key = marker ? `${owner?.id || 'video'}:${marker.id}` : '';
  if (key === state.clickListPlaybackKey) return;
  state.clickListPlaybackKey = key;
  renderClickPointList();
  if (!marker) return;
  const row = [...el.clickPointList.querySelectorAll('[data-click-point-row]')].find(item => item.dataset.clickPointRow === marker.id);
  if (!row) return;
  const listRect = el.clickPointList.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();
  const inset = 8;
  if (rowRect.top < listRect.top + inset) {
    el.clickPointList.scrollTo({ top: el.clickPointList.scrollTop + rowRect.top - listRect.top - inset, behavior: 'smooth' });
  } else if (rowRect.bottom > listRect.bottom - inset) {
    el.clickPointList.scrollTo({ top: el.clickPointList.scrollTop + rowRect.bottom - listRect.bottom + inset, behavior: 'smooth' });
  }
}

function suggestedMaskRegion(point) {
  const width = .34, height = .18;
  return { x: clamp(Number(point.x) - width / 2, 0, 1 - width), y: clamp(Number(point.y) - height / 2, 0, 1 - height), width, height, shape: state.effectThree.shape };
}

function maskPointForDisplay() {
  const points = allClickPoints();
  if (state.maskDrawTargetId && (state.maskDrawMode || state.effectPointMode || state.clickRecordingPausedForMask)) {
    const target = points.find(point => point.id === state.maskDrawTargetId);
    if (target) return target;
  }
  if (!state.effectThree.enabled) return null;
  const outputTime = currentMainOutputTime();
  return points
    .filter(point => {
      const elapsed = outputTime - clickPointMainOutputStart(point);
      return point.maskRegion && elapsed >= 0 && elapsed <= Math.max(.1, Number(point.durationSec) || 1.5);
    })
    .sort((a, b) => clickPointMainOutputStart(b) - clickPointMainOutputStart(a))[0] || null;
}

function renderClickMask() {
  const root = el.clickMaskPreview;
  if (!root) return;
  const clearMask = () => {
    root.hidden = true;
    root.innerHTML = '';
    root.dataset.markup = '';
  };
  if (!state.videoFile) { clearMask(); return; }
  const point = state.effectThree.enabled ? maskPointForDisplay() : null;
  const region = state.maskDrawing?.draft || point?.maskRegion || (point && (state.maskDrawMode || state.effectPointMode) ? suggestedMaskRegion(point) : null);
  if (!point || !region) { clearMask(); return; }
  const video = videoContentRect(), stage = el.stage.getBoundingClientRect();
  if (!video.width || !video.height) { clearMask(); return; }
  root.hidden = false;
  root.style.left = `${video.left - stage.left}px`; root.style.top = `${video.top - stage.top}px`;
  root.style.width = `${video.width}px`; root.style.height = `${video.height}px`;
  root.style.pointerEvents = state.maskDrawMode ? 'auto' : 'none';
  const x = region.x * video.width, y = region.y * video.height;
  const width = region.width * video.width, height = region.height * video.height;
  const radius = region.shape === 'ellipse' ? Math.min(width, height) / 2 : Math.min(width, height) * state.effectThree.maskRadius / 100;
  const opacity = state.effectThree.maskOpacity / 100;
  const shape = region.shape === 'ellipse'
    ? `<ellipse cx="${x + width / 2}" cy="${y + height / 2}" rx="${width / 2}" ry="${height / 2}"/>`
    : `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"/>`;
  const outlineShape = region.shape === 'ellipse'
    ? `<ellipse cx="${x + width / 2}" cy="${y + height / 2}" rx="${width / 2}" ry="${height / 2}"/>`
    : `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"/>`;
  const markup = `<svg width="${video.width}" height="${video.height}" viewBox="0 0 ${video.width} ${video.height}" preserveAspectRatio="none" pointer-events="${state.maskDrawMode ? 'all' : 'none'}"><defs><mask id="click-mask-hole" maskUnits="userSpaceOnUse" x="0" y="0" width="${video.width}" height="${video.height}"><rect width="${video.width}" height="${video.height}" fill="white"/><g fill="black">${shape}</g></mask></defs><rect width="${video.width}" height="${video.height}" fill="rgba(28,30,40,${opacity})" mask="url(#click-mask-hole)" pointer-events="none"/><g fill="none" stroke="#6557dc" stroke-width="1.5" pointer-events="none">${outlineShape}</g></svg>`;
  if (root.dataset.markup !== markup) { root.innerHTML = markup; root.dataset.markup = markup; }
}

function continuousHandPositionAt(points, time) {
  const toOutputTime = sourceTime => mainOutputAtSource(sourceTime);
  const ordered = [...points].map(point => ({ ...point, pathTime: toOutputTime(Number(point.time)) })).sort((a, b) => a.pathTime - b.pathTime);
  if (!ordered.length) return null;
  const pathTime = toOutputTime(time);
  if (pathTime <= ordered[0].pathTime) return ordered[0];
  for (let index = 0; index < ordered.length - 1; index++) {
    const from = ordered[index], to = ordered[index + 1];
    const span = to.pathTime - from.pathTime;
    if (pathTime > to.pathTime || span <= 0) continue;
    const progress = clamp((pathTime - from.pathTime) / span, 0, 1);
    const eased = progress * progress * (3 - 2 * progress);
    return { x: Number(from.x) + (Number(to.x) - Number(from.x)) * eased, y: Number(from.y) + (Number(to.y) - Number(from.y)) * eased };
  }
  return ordered.at(-1);
}

function renderClickEffect() {
  const step = (state.effectPointMode || el.videoPlayer.paused ? selectedStep() : activeStepAt()) || selectedStep() || activeStepAt();
  const points = step?.clickPoints || state.videoClickPoints;
  if (!points.some(point => point.id === state.selectedClickPointId)) state.selectedClickPointId = points[0]?.id || '';
  const selectedPoint = points.find(point => point.id === state.selectedClickPointId) || null;
  const handEffectEnabled = state.effectTwo.enabled || state.persistentHand.enabled || state.effectThree.enabled;
  const visualPoints = handEffectEnabled ? allClickPoints() : [];
  const visible = Boolean(state.videoFile && visualPoints.length > 0);
  el.clickEffectPreview.hidden = !visible;
  el.stage.classList.toggle('is-clickpoint-mode', state.effectPointMode);
  el.stage.classList.toggle('is-mask-draw-mode', state.effectThree.enabled && state.maskDrawMode);
  el.stage.classList.toggle('is-marker-editable', Boolean(selectedPoint && el.videoPlayer.paused && !state.effectPointMode && !state.maskDrawMode));
  if (visible) {
    const rect = videoContentRect(); const stageRect = el.stage.getBoundingClientRect();
    const width = rect.width || 0;
    const offsetX = rect.left - stageRect.left, offsetY = rect.top - stageRect.top;
    const handScale = state.effectTwo.enabled || state.persistentHand.enabled || state.effectThree.enabled ? 1.5 : 1;
    const handSize = width * .05 * handScale;
    const effectColor = state.effectOne.rippleColor || '#87c7f0';
    const continuousMode = state.persistentHand.enabled;
    const signature = `${continuousMode ? 'continuous' : 'points'}:${visualPoints.map(marker => marker.id).join('|')}`;
    if (el.clickEffectPreview.dataset.markerSignature !== signature) {
      const hand = continuousMode ? '<span class="continuous-hand-visual"><img src="./click-hand-effect-one.png" alt=""></span>' : '';
      const markers = visualPoints.map(marker => `<span class="click-marker-visual${continuousMode ? ' is-continuous-keypoint' : ''}" data-click-id="${esc(marker.id)}"><i class="click-wave click-wave-inner"></i><i class="click-wave click-wave-outer"></i>${continuousMode ? '' : '<img src="./click-hand-effect-one.png" alt="">'}</span>`).join('');
      el.clickEffectPreview.innerHTML = `${hand}${markers}`;
      el.clickEffectPreview.dataset.markerSignature = signature;
    }
    if (continuousMode) {
      const cursor = el.clickEffectPreview.querySelector('.continuous-hand-visual');
      const position = continuousHandPositionAt(visualPoints, state.currentTime);
      if (cursor && position) {
        cursor.style.left = `${offsetX + position.x * width}px`;
        cursor.style.top = `${offsetY + position.y * rect.height}px`;
        cursor.style.setProperty('--hand-size', `${handSize}px`);
      }
    }
    const seekJump = Math.abs(state.currentTime - state.clickEffectRenderTime) > .6;
    const activeHandMarker = visualPoints
      .filter(marker => {
        const elapsed = clickPointOutputElapsed(marker);
        return elapsed >= 0 && elapsed <= Math.max(.1, Number(marker.durationSec) || 1.5);
      })
      .sort((a, b) => clickPointMainOutputStart(b) - clickPointMainOutputStart(a))[0];
    visualPoints.forEach(marker => {
      const visual = el.clickEffectPreview.querySelector(`[data-click-id="${marker.id}"]`);
      if (!visual) return;
      visual.style.left = `${offsetX + marker.x * width}px`;
      visual.style.top = `${offsetY + marker.y * rect.height}px`;
      visual.style.setProperty('--hand-size', `${handSize}px`);
      visual.style.setProperty('--wave-inner-size', `${width * 50 / 1080}px`);
      visual.style.setProperty('--wave-outer-size', `${width * 84 / 1080}px`);
      visual.style.setProperty('--click-ripple-color', colorWithAlpha(effectColor, .58));
      visual.dataset.selected = String(marker.id === state.selectedClickPointId);
      visual.classList.toggle('is-continuous-keypoint', continuousMode);
      const duration = Math.max(.1, Number(marker.durationSec) || 1.5);
      const elapsed = clickPointOutputElapsed(marker);
      const markerInTimeRange = elapsed >= 0 && elapsed <= duration;
      const clicking = (state.effectTwo.enabled || state.persistentHand.enabled || state.effectThree.enabled) && markerInTimeRange;
      visual.classList.toggle('is-persistent-hand', state.persistentHand.enabled);
      visual.classList.toggle('is-animated-effect', state.effectTwo.enabled);
      const selectedForEdit = el.videoPlayer.paused && marker.id === selectedPoint?.id && markerInTimeRange;
      const selectedForPlacement = state.effectPointMode && marker.id === state.selectedClickPointId;
      const handVisible = handEffectEnabled && !continuousMode && (marker.id === activeHandMarker?.id || selectedForEdit || selectedForPlacement);
      visual.dataset.handVisible = String(handVisible);
      visual.style.visibility = clicking || selectedForEdit || selectedForPlacement ? 'visible' : 'hidden';
      if (clicking && (!visual.classList.contains('is-clicking') || seekJump)) {
        visual.style.setProperty('--effect-duration', `${duration}s`);
        visual.style.setProperty('--effect-delay', `${-elapsed}s`);
        visual.classList.remove('is-clicking');
        void visual.offsetWidth;
        visual.classList.add('is-clicking');
      } else if (!clicking) visual.classList.remove('is-clicking');
    });
    state.clickEffectRenderTime = state.currentTime;
  } else {
    el.clickEffectPreview.innerHTML = '';
    el.clickEffectPreview.dataset.markerSignature = '';
  }
  renderClickMask();
  const totalMarkers = allClickPoints().length;
  el.effectTwoApply.setAttribute('aria-pressed', String(state.effectTwo.enabled));
  el.effectTwoApply.disabled = !state.videoFile || state.clickRecording;
  el.persistentEffectApply.disabled = !state.videoFile || state.clickRecording;
  $('#effect-two-status').textContent = state.effectTwo.enabled
    ? totalMarkers ? `已应用 · ${totalMarkers} 个标记点` : '已开启 · 添加标记后触发'
    : '未应用';
  el.persistentEffectApply.setAttribute('aria-pressed', String(state.persistentHand.enabled));
  el.effectThreeApply.setAttribute('aria-pressed', String(state.effectThree.enabled));
  el.effectThreeApply.disabled = !state.videoFile || state.clickRecording;
  const maskPoints = allClickPoints();
  const missingMaskCount = maskPoints.filter(point => !point.maskRegion).length;
  $('#effect-three-status').textContent = state.effectThree.enabled ? state.clickRecordingPausedForMask ? '已暂停 · 圈选清晰区域' : missingMaskCount ? `${missingMaskCount} 个点待圈选` : '已应用' : '未应用';
  $('#effect-three-count').textContent = `${maskPoints.length - missingMaskCount} / ${maskPoints.length} 个区域已圈选`;
  $('#effect-three-settings').hidden = !state.effectThree.enabled;
  $('#effect-three-opacity').value = String(state.effectThree.maskOpacity);
  $('#effect-three-opacity-label').value = `${state.effectThree.maskOpacity}%`;
  $('#effect-three-opacity-label').textContent = `${state.effectThree.maskOpacity}%`;
  $('#mask-opacity-default-hint').textContent = `新项目默认 ${state.maskOpacityDefault}%`;
  $$('[data-mask-shape]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.maskShape === state.effectThree.shape)));
  $('#effect-three-radius').value = String(state.effectThree.maskRadius);
  $('#effect-three-radius-label').value = `${state.effectThree.maskRadius}%`;
  $('#effect-three-radius-label').textContent = `${state.effectThree.maskRadius}%`;
  $('#mask-radius-default-hint').textContent = `新项目默认 ${state.maskRadiusDefault}%`;
  $('#effect-three-radius').disabled = state.effectThree.shape !== 'rectangle';
  $('#mask-radius-reset').disabled = state.effectThree.shape !== 'rectangle';
  $('#mask-radius-set-default').disabled = state.effectThree.shape !== 'rectangle';
  $('#mask-redraw').textContent = selectedPoint?.maskRegion ? '重新圈选区域' : '圈选清晰区域';
  $('#mask-redraw').disabled = !state.effectThree.enabled || !selectedPoint;
  const pausedMask = state.clickRecording && state.clickRecordingPausedForMask;
  $('#mask-record-controls').hidden = !pausedMask;
  $('#record-clicks').hidden = state.clickRecording || pausedMask;
  $('#recording-playback-controls').hidden = !state.clickRecording || pausedMask;
  $('#pause-click-recording').textContent = el.videoPlayer.paused ? '▶　继续录制' : 'Ⅱ　暂停录制';
  const recordMaskPoint = allClickPoints().find(point => point.id === state.maskDrawTargetId);
  $('#mask-record-guidance').textContent = state.maskDrawing ? '拖动完成后确认清晰区域' : recordMaskPoint?.maskRegion ? '区域已圈选 · 遮罩与手势同步显示' : '视频已暂停 · 拖动画面圈出清晰区域';
  $('#continue-click-recording').disabled = !recordMaskPoint?.maskRegion || Boolean(state.maskDrawing);
  el.effectOneCount.textContent = state.persistentHand.enabled
    ? totalMarkers ? `已开启 · ${totalMarkers} 个轨迹点` : '已开启 · 暂无轨迹点'
    : '未应用';
  el.clickPointCount.textContent = `${totalMarkers} 个标记点`;
  el.markClickPoint.disabled = !state.videoFile || state.clickRecording;
  const recordButton = $('#record-clicks');
  recordButton.textContent = '▶ 从头播放并录制点击';
  recordButton.classList.remove('is-recording');
  recordButton.setAttribute('aria-pressed', 'false');
  el.stage.classList.toggle('is-click-recording', state.clickRecording);
  el.timeline.classList.toggle('is-recording', state.clickRecording);
  el.stepList.classList.toggle('is-recording', state.clickRecording);
  const pendingMaskPoint = allClickPoints().find(point => point.id === state.effectThreePendingAddId);
  const canCompleteEffectThreeAdd = state.effectThree.enabled && !state.clickRecording && !state.maskDrawing && Boolean(pendingMaskPoint?.maskRegion);
  el.markClickPoint.classList.toggle('is-on', state.effectPointMode || canCompleteEffectThreeAdd);
  el.markClickPoint.textContent = state.effectThree.enabled
    ? canCompleteEffectThreeAdd ? '完成添加标记点' : '在画面添加标记点'
    : state.effectPointMode ? '完成添加标记点' : '在画面添加标记点';
  el.clearClickPoint.disabled = !selectedPoint || state.clickRecording;
  $('#click-point-section-title').textContent = step ? '当前步骤标记点' : '视频标记点';
  el.clearClickPoint.textContent = step ? '清空本步标记点' : '清空标记点';
  if (state.clickRecordingPausedForMask) el.clickPointCoordinates.textContent = '拖动画面圈选清晰区域';
  else if (state.maskDrawMode) el.clickPointCoordinates.textContent = '拖动画面圈选清晰区域';
  else if (state.effectPointMode) el.clickPointCoordinates.textContent = '等待画面点选';
  else if (selectedPoint) el.clickPointCoordinates.textContent = `${Number(selectedPoint.time).toFixed(1)} 秒 · 停留 ${Number(selectedPoint.durationSec).toFixed(1)} 秒`;
  else el.clickPointCoordinates.textContent = '尚未添加';
  if (state.clickRecordingPausedForMask) el.effectPointFeedback.textContent = '视频已暂停；拖动画面圈出清晰区域，再点击继续录制。';
  else if (state.clickRecording) el.effectPointFeedback.textContent = `正在录制点击 · ${Number(state.currentTime).toFixed(1)} 秒`;
  else if (state.effectThree.enabled && state.effectPointMode) el.effectPointFeedback.textContent = '先点击画面添加手势点，再拖动画出清晰区域。';
  else if (state.effectThree.enabled && state.maskDrawMode && state.effectThreePendingAddId) el.effectPointFeedback.textContent = state.maskDrawing ? '拖动完成后确认清晰区域' : '手势点已添加；拖动画出清晰区域，完成后再点击完成添加标记点。';
  else if (state.effectThree.enabled && state.maskDrawMode) el.effectPointFeedback.textContent = '拖动画面重新圈选清晰区域。';
  else if (state.effectPointMode) el.effectPointFeedback.textContent = step ? `正在为「${step.title}」添加标记点；完成后再点一次按钮。` : '正在为整个视频添加标记点；完成后再点一次按钮。';
  else if (selectedPoint) el.effectPointFeedback.textContent = '可编辑出现时间和停留时长；拖动画面上的标记调整位置。';
  else el.effectPointFeedback.textContent = step ? '可在画面直接添加本步骤标记点。' : '不需要识别步骤，可直接在画面添加视频标记点。';
}

function renderClickPointList() {
  const { step, points } = clickPointCollection();
  const activePlaybackPoint = activeClickPointAtPlayback();
  const orderedPoints = [...points].sort((a, b) => Number(a.time) - Number(b.time));
  if (!points.some(point => point.id === state.selectedClickPointId) && !activePlaybackPoint) state.selectedClickPointId = orderedPoints[0]?.id || '';
  if (!points.length) {
    el.clickPointList.innerHTML = step
      ? '<div class="click-point-empty">还没有标记点。</div>'
      : '<div class="click-point-empty">尚无步骤，可直接在视频画面添加标记点。</div>';
    return;
  }
  const minTime = step?.startSec ?? 0;
  const maxTime = step?.endSec ?? state.duration;
  const playbackActiveId = activePlaybackPoint && points.some(point => point.id === activePlaybackPoint.id) ? activePlaybackPoint.id : '';
  el.clickPointList.innerHTML = orderedPoints.map((point, index) => `
    <div class="click-point-row${point.id === state.selectedClickPointId ? ' selected' : ''}${point.id === playbackActiveId ? ' playback-active' : ''}" data-click-point-row="${esc(point.id)}">
      <button class="click-point-name" type="button" data-select-click-point="${esc(point.id)}">标记点${index + 1}</button>
      <label class="click-point-number"><span>第几秒</span><input type="number" min="${minTime}" max="${maxTime || state.duration}" step="0.1" value="${Number(point.time).toFixed(1)}" data-click-point-field="time" data-click-point-id="${esc(point.id)}" aria-label="标记点${index + 1}出现秒数"></label>
      <label class="click-point-number"><span>停留秒数</span><input type="number" min="0.1" max="10" step="0.1" value="${Number(point.durationSec || 1.5).toFixed(1)}" data-click-point-field="durationSec" data-click-point-id="${esc(point.id)}" aria-label="标记点${index + 1}停留秒数"></label>
      <button class="click-point-delete" type="button" data-delete-click-point="${esc(point.id)}" aria-label="删除标记点${index + 1}" title="删除标记点">×</button>
    </div>`).join('');
  $$('[data-select-click-point]').forEach(button => button.addEventListener('click', () => {
    state.selectedClickPointId = button.dataset.selectClickPoint;
    const marker = points.find(item => item.id === state.selectedClickPointId);
    if (marker && state.videoFile) { el.videoPlayer.pause(); seekSourceTime(marker.time); }
    if (state.effectThree.enabled && marker) { state.maskDrawMode = true; state.maskDrawTargetId = marker.id; }
    renderClickPointList(); renderClickEffect();
  }));
  $$('[data-click-point-field]').forEach(input => input.addEventListener('input', () => {
    const marker = points.find(point => point.id === input.dataset.clickPointId);
    if (!marker || input.value === '') return;
    if (input.dataset.clickPointField === 'time') {
      marker.time = clamp(input.value, minTime, Math.max(minTime, (maxTime || state.duration) - .05));
      marker.freezeFrameId = ''; marker.freezeOffsetSec = 0;
    }
    else marker.durationSec = clamp(input.value, .1, 10);
    if (input.dataset.clickPointField === 'time' && state.videoFile) { el.videoPlayer.pause(); seekSourceTime(marker.time); }
    renderClickEffect(); scheduleSave();
  }));
  $$('.click-point-row [data-click-point-field]').forEach(input => input.addEventListener('change', () => {
    dedupeProjectClickPoints();
    renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave();
  }));
  $$('[data-delete-click-point]').forEach(button => button.addEventListener('click', () => {
    const remaining = points.filter(point => point.id !== button.dataset.deleteClickPoint);
    if (step) step.clickPoints = remaining;
    else state.videoClickPoints = remaining;
    if (state.selectedClickPointId === button.dataset.deleteClickPoint) state.selectedClickPointId = remaining[0]?.id || '';
    if (state.maskDrawTargetId === button.dataset.deleteClickPoint) { state.maskDrawTargetId = ''; state.maskDrawing = null; state.maskDrawMode = false; }
    if (state.effectThreePendingAddId === button.dataset.deleteClickPoint) state.effectThreePendingAddId = '';
    if (state.clickPointPreviewId === button.dataset.deleteClickPoint) state.clickPointPreviewId = '';
    renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave();
  }));
}

function applyClickEffect() {
  if (!state.videoFile) return toast('先选择视频。', 'warn');
  state.persistentHand.enabled = !state.persistentHand.enabled;
  if (state.persistentHand.enabled) { state.effectTwo.enabled = false; state.effectThree.enabled = false; state.maskDrawMode = false; state.maskDrawTargetId = ''; state.effectThreePendingAddId = ''; state.maskDrawing = null; }
  state.effectOne.enabled = false;
  if (!state.persistentHand.enabled && !state.effectTwo.enabled) state.effectPointMode = false;
  renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave();
  const pointCount = allClickPoints().length;
  toast(state.persistentHand.enabled ? pointCount ? `连续手势已开启，单个手势会沿 ${pointCount} 个轨迹点移动。` : '连续手势已开启，添加轨迹点后会按顺序移动。' : '连续手势已关闭；标记点保留。');
}

function applyEffectTwo() {
  if (!state.videoFile) return toast('先选择视频。', 'warn');
  state.effectTwo.enabled = !state.effectTwo.enabled;
  if (state.effectTwo.enabled) { state.persistentHand.enabled = false; state.effectThree.enabled = false; state.maskDrawMode = false; state.maskDrawTargetId = ''; state.effectThreePendingAddId = ''; state.maskDrawing = null; }
  state.effectOne.enabled = false;
  if (!state.persistentHand.enabled && !state.effectTwo.enabled) state.effectPointMode = false;
  renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave();
  const total = allClickPoints().length;
  toast(state.effectTwo.enabled ? total ? `单点手势已应用到 ${total} 个标记点。` : '单点手势已开启，标记点会显示放大的手势和水波。' : '单点手势已关闭；标记点保留。');
}

function applyEffectThree() {
  if (!state.videoFile) return toast('先选择视频。', 'warn');
  state.effectThree.enabled = !state.effectThree.enabled;
  if (state.effectThree.enabled) {
    state.effectTwo.enabled = false;
    state.persistentHand.enabled = false;
    state.effectPointMode = false;
    state.maskDrawMode = false;
    state.maskDrawTargetId = '';
    state.effectThreePendingAddId = '';
  } else {
    state.maskDrawMode = false;
    state.maskDrawTargetId = '';
    state.effectThreePendingAddId = '';
    state.maskDrawing = null;
  }
  if (!state.effectThree.enabled && !state.effectTwo.enabled && !state.persistentHand.enabled) state.effectPointMode = false;
  renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave();
  const count = allClickPoints().filter(point => point.maskRegion).length;
  toast(state.effectThree.enabled ? `遮罩手势已开启${count ? `，${count} 个点击点已有清晰区域` : ''}。` : '遮罩手势已关闭；点击标记保留。');
}

function captureClickPoint(event) {
  if (state.suppressStageClick) { state.suppressStageClick = false; return; }
  if (state.maskDrawing || state.clickRecordingPausedForMask) return;
  if ((!state.effectPointMode && !state.clickRecording) || event.target.closest?.('.step-overlay, .video-text-item, .click-effect-preview, .fullscreen-media-controls, .fullscreen-exit, button, input, select, textarea')) return;
  const step = state.clickRecording ? activeStepAt() : selectedStep();
  if (!state.videoFile) return;
  event.preventDefault(); event.stopPropagation();
  const rect = videoContentRect();
  const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  const time = state.clickRecording
    ? clamp(el.videoPlayer.currentTime || 0, 0, Math.max(0, state.duration - .05))
    : step
    ? clamp(el.videoPlayer.currentTime || step.startSec, step.startSec, Math.max(step.startSec, step.endSec - .05))
    : clamp(el.videoPlayer.currentTime || 0, 0, Math.max(0, state.duration - .05));
  const freezeFrame = state.freezeFrames.find(frame => frame.id === state.activeFreezePlayback || frame.id === state.previewFreezeSeek?.id);
  const freezeOffsetSec = freezeFrame
    ? clamp(state.previewTime - introDuration() - freezeOutputStart(freezeFrame.id), 0, freezeFrame.durationSec)
    : null;
  const marker = {
    id: uid(), x, y, time, durationSec: 1.5, maskRegion: null, source: 'manual',
    ...(freezeFrame ? { freezeFrameId: freezeFrame.id, freezeOffsetSec } : {}),
  };
  const targetPoints = step ? step.clickPoints : state.videoClickPoints;
  const duplicate = allClickPoints().find(item => clickPointsShareTime(item, marker));
  let selectedMarker = marker;
  if (duplicate) {
    duplicate.x = x; duplicate.y = y; duplicate.durationSec = marker.durationSec;
    if (state.effectThree.enabled) duplicate.maskRegion = null;
    selectedMarker = duplicate;
    state.selectedClickPointId = duplicate.id;
    state.clickPointPreviewId = duplicate.id;
  } else {
    targetPoints.push(marker);
    state.selectedClickPointId = marker.id;
    state.clickPointPreviewId = marker.id;
  }
  dedupeProjectClickPoints();
  state.currentTime = el.videoPlayer.currentTime;
  if (state.clickRecording) {
    if (step && state.activeStepId !== step.id) { state.activeStepId = step.id; renderStepList(); }
    if (state.effectThree.enabled) {
      el.videoPlayer.pause();
      state.currentTime = time;
      state.clickRecordingPausedForMask = true;
      state.maskDrawMode = true;
      state.maskDrawTargetId = selectedMarker.id;
      state.maskDrawing = null;
    }
  } else {
    el.videoPlayer.pause();
    if (state.effectThree.enabled) {
      state.effectPointMode = false;
      state.maskDrawMode = true;
      state.maskDrawTargetId = selectedMarker.id;
      state.effectThreePendingAddId = selectedMarker.id;
      state.maskDrawing = null;
    }
  }
  renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave();
  saveProjectImmediately();
  if (!state.clickRecording) toast(step ? `已添加「${step.title}」的标记点 ${step.clickPoints.length}。` : `已添加视频标记点 ${state.videoClickPoints.length}。`);
}

async function toggleClickRecording() {
  if (state.clickRecording) { finishClickRecording(true); return; }
  if (!state.videoFile) return toast('先选择视频。', 'warn');
  state.effectPointMode = false;
  state.clickPointPreviewId = '';
  state.clickRecordingPausedForMask = false;
  state.maskDrawMode = false;
  state.maskDrawTargetId = '';
  state.effectThreePendingAddId = '';
  state.maskDrawing = null;
  if (!state.effectTwo.enabled && !state.persistentHand.enabled && !state.effectThree.enabled) state.effectTwo.enabled = true;
  state.clickRecording = true;
  el.videoPlayer.pause();
  const startTime = state.trimRanges[0]?.startSec ?? 0;
  clearStillTimer(); state.previewMode = 'main'; el.stillPreview.hidden = true;
  el.videoPlayer.currentTime = startTime;
  state.currentTime = startTime; state.previewTime = introDuration();
  const firstStep = activeStepAt(startTime) || state.steps[0];
  state.activeStepId = firstStep?.id || '';
  renderStepList(); renderStepInspector();
  renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave(); saveProjectImmediately();
  try { await el.videoPlayer.play(); }
  catch {
    finishClickRecording(false);
    toast('无法播放录屏，请检查视频文件。', 'error');
  }
}

function finishClickRecording(pause = true) {
  if (!state.clickRecording) return;
  state.clickRecording = false;
  state.clickRecordingPausedForMask = false;
  state.maskDrawMode = false;
  state.maskDrawTargetId = '';
  state.effectThreePendingAddId = '';
  state.maskDrawing = null;
  state.clickPointPreviewId = '';
  if (pause) el.videoPlayer.pause();
  renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave(); saveProjectImmediately();
  toast(`录制完成，共 ${allClickPoints().length} 个点击标记。`);
}

async function continueClickRecording() {
  if (!state.clickRecording || !state.clickRecordingPausedForMask) return;
  const marker = allClickPoints().find(point => point.id === state.maskDrawTargetId);
  if (!marker?.maskRegion) return toast('先在画面圈出清晰区域。', 'warn');
  state.clickRecordingPausedForMask = false;
  state.maskDrawMode = false;
  state.maskDrawing = null;
  state.maskDrawTargetId = '';
  renderClickEffect(); updateActions(); scheduleSave(); saveProjectImmediately();
  try { await el.videoPlayer.play(); }
  catch { finishClickRecording(false); toast('无法继续播放录屏，请检查视频文件。', 'error'); }
}

async function toggleClickRecordingPlayback() {
  if (!state.clickRecording || state.clickRecordingPausedForMask || state.maskDrawing) return;
  if (el.videoPlayer.paused) {
    state.previewMode = 'main';
    state.currentTime = clamp(el.videoPlayer.currentTime || state.currentTime, 0, Math.max(0, state.duration - .02));
    state.previewTime = introDuration() + mainOutputAtSource(state.currentTime);
    state.lastPlaybackSourceTime = state.currentTime;
    try { await el.videoPlayer.play(); }
    catch { toast('无法继续播放录屏，请检查视频文件。', 'error'); }
  } else {
    state.outputPlaying = false;
    setOutputPlaying(false);
    el.videoPlayer.pause();
  }
  renderClickEffect(); updateActions(); saveProjectImmediately();
}

function restartClickRecording() {
  if (!state.videoFile) return;
  state.clickRecording = false;
  state.clickRecordingPausedForMask = false;
  state.maskDrawMode = false;
  state.maskDrawing = null;
  state.maskDrawTargetId = '';
  el.videoPlayer.pause();
  state.previewMode = 'main'; el.stillPreview.hidden = true;
  el.videoPlayer.currentTime = state.trimRanges[0]?.startSec ?? 0;
  state.currentTime = el.videoPlayer.currentTime; state.previewTime = introDuration();
  renderClickEffect(); updateActions();
  void toggleClickRecording();
}

function beginMaskDrawing(event) {
  if (!state.effectThree.enabled || !state.maskDrawMode || !state.maskDrawTargetId || event.button !== 0) return;
  if (event.target.closest?.('.step-overlay, .video-text-item, .click-effect-preview, .fullscreen-media-controls, .fullscreen-exit, button, input, select, textarea')) return;
  const rect = videoContentRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return;
  const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  state.maskDrawing = {
    pointerId: event.pointerId,
    startX: x, startY: y, endX: x, endY: y, draft: null,
  };
  state.suppressStageClick = true;
  el.stage.setPointerCapture(event.pointerId);
  event.preventDefault(); event.stopPropagation();
}

function moveMaskDrawing(event) {
  const drawing = state.maskDrawing;
  if (!drawing || event.pointerId !== drawing.pointerId) return;
  const rect = videoContentRect();
  drawing.endX = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  drawing.endY = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  const x = Math.min(drawing.startX, drawing.endX), y = Math.min(drawing.startY, drawing.endY);
  drawing.draft = normalizeMaskRegion({ x, y, width: Math.abs(drawing.endX - drawing.startX), height: Math.abs(drawing.endY - drawing.startY), shape: state.effectThree.shape });
  renderClickMask();
  event.preventDefault();
}

function finishMaskDrawing(event) {
  const drawing = state.maskDrawing;
  if (!drawing || event.pointerId !== drawing.pointerId) return;
  const point = allClickPoints().find(item => item.id === state.maskDrawTargetId);
  const dragged = Math.abs(drawing.endX - drawing.startX) >= .008 || Math.abs(drawing.endY - drawing.startY) >= .008;
  const validDraw = Math.abs(drawing.endX - drawing.startX) >= .025 && Math.abs(drawing.endY - drawing.startY) >= .025;
  if (point && dragged && validDraw && drawing.draft) {
    point.maskRegion = drawing.draft;
    state.selectedClickPointId = point.id;
  }
  state.maskDrawing = null;
  state.suppressStageClick = true;
  renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave(); saveProjectImmediately();
  setTimeout(() => { state.suppressStageClick = false; }, 0);
}

async function toggleVideoPlayback() {
  if (!state.videoFile && !state.intro.file && !state.outro.file) return toast('请先导入片头图片或操作视频。', 'warn');
  if (state.outputPlaying) {
    state.outputPlaying = false; clearStillTimer(); el.videoPlayer.pause(); setOutputPlaying(false); return;
  }
  let target = state.previewTime;
  if (target >= totalOutputDuration() - .02) target = 0;
  state.previewTime = target;
  if (state.intro.name && target < introDuration()) {
    el.videoPlayer.pause(); renderStillPreview('intro', target); startStillPlayback('intro'); return;
  }
  const mainEnd = introDuration() + mainOutputDuration();
  if (state.outro.name && target >= mainEnd) {
    el.videoPlayer.pause(); renderStillPreview('outro', target); startStillPlayback('outro'); return;
  }
  const mainTime = Math.max(0, target - introDuration());
  syncPlayedFreezeFrames(mainTime);
  const freeze = freezeAtMainOutput(mainTime);
  if (freeze) { startFreezePlayback(freeze, freeze.elapsedSec); return; }
  const sourceTime = nextRetainedTime(sourceAtMainOutput(mainTime));
  startMainPlayback(sourceTime);
}

function beginClickPointDrag(event) {
  if (state.effectPointMode || event.button !== 0) return;
  const visual = event.target.closest?.('[data-click-id]');
  const markerId = visual?.dataset.clickId;
  const owner = markerId ? state.steps.find(item => item.clickPoints?.some(point => point.id === markerId)) : null;
  const isVideoPoint = markerId ? state.videoClickPoints.some(point => point.id === markerId) : false;
  const step = owner || (isVideoPoint ? null : selectedStep() || activeStepAt());
  const points = step?.clickPoints || state.videoClickPoints;
  const marker = points.find(point => point.id === visual?.dataset.clickId) || points.find(point => point.id === state.selectedClickPointId);
  if (!marker) return;
  event.preventDefault(); event.stopPropagation();
  state.selectedClickPointId = marker.id;
  if (step) state.activeStepId = step.id;
  state.clickPointDrag = { pointerId: event.pointerId, stepId: step?.id || '', videoPoint: !step, pointId: marker.id };
  (visual || el.clickEffectPreview).setPointerCapture(event.pointerId);
}

function moveClickPointDrag(event) {
  const drag = state.clickPointDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const step = state.steps.find(item => item.id === drag.stepId);
  const points = drag.videoPoint ? state.videoClickPoints : step?.clickPoints || [];
  const marker = points.find(point => point.id === drag.pointId);
  if (!marker) return;
  const rect = videoContentRect();
  marker.x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  marker.y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  const content = videoContentRect(); const stageRect = el.stage.getBoundingClientRect();
  const visual = el.clickEffectPreview.querySelector(`[data-click-id="${marker.id}"]`);
  if (visual) {
    visual.style.left = `${content.left - stageRect.left + marker.x * content.width}px`;
    visual.style.top = `${content.top - stageRect.top + marker.y * content.height}px`;
  }
  event.preventDefault();
}

function finishClickPointDrag(event) {
  if (!state.clickPointDrag || event.pointerId !== state.clickPointDrag.pointerId) return;
  state.clickPointDrag = null; renderClickPointList(); renderClickEffect(); scheduleSave();
}

function renderAnnotationEditor() {
  const annotation = selectedStep()?.annotations?.find(item => item.id === state.selectedAnnotationId);
  if (!annotation) { el.annotationEditor.hidden = true; return; }
  el.annotationEditor.hidden = false;
  el.annotationEditorTitle.textContent = ({ rectangle: '框选标识', circle: '圆圈标识', arrow: '箭头标识' })[annotation.kind] || '操作标识';
  el.annotationLabel.value = annotation.label || '';
  el.annotationColor.value = annotation.color || state.cardAccent;
  el.annotationStroke.value = String(annotation.strokeWidth || 4);
  el.annotationX.value = Math.round(annotation.x * 100);
  el.annotationY.value = Math.round(annotation.y * 100);
  el.annotationW.value = Math.round(annotation.width * 100);
  el.annotationH.value = Math.round(annotation.height * 100);
  el.annotationEndX.value = Math.round(annotation.endX * 100);
  el.annotationEndY.value = Math.round(annotation.endY * 100);
  const arrow = annotation.kind === 'arrow';
  el.annotationEndXWrap.hidden = !arrow; el.annotationEndYWrap.hidden = !arrow;
  el.annotationConfidence.textContent = annotation.confidence === 'low' ? 'AI 对位置不确定，建议拖动校准。' : annotation.confidence === 'high' ? 'AI 定位较明确，可在预览中微调。' : '手动添加的标识。';
}

function renderAnnotationList() {
  const annotations = selectedStep()?.annotations || [];
  el.annotationCount.textContent = `${annotations.length} 个`;
  if (!annotations.length) {
    el.annotationList.innerHTML = '<div class="annotation-empty">AI 标识建议会列在这里，也可手动添加。</div>';
    el.annotationEditor.hidden = true; state.selectedAnnotationId = ''; return;
  }
  if (!annotations.some(annotation => annotation.id === state.selectedAnnotationId)) state.selectedAnnotationId = annotations[0].id;
  el.annotationList.innerHTML = annotations.map(annotation => {
    const icon = annotation.kind === 'circle' ? '○' : annotation.kind === 'arrow' ? '↗' : '□';
    const label = annotation.label || ({ rectangle: '框选区域', circle: '圈选位置', arrow: '方向箭头' })[annotation.kind];
    return `<button class="annotation-row ${annotation.id === state.selectedAnnotationId ? 'active' : ''}" type="button" data-select-annotation="${esc(annotation.id)}"><span class="annotation-glyph">${icon}</span><span class="annotation-row-name">${esc(label)}</span><span class="annotation-row-meta">${annotation.confidence === 'high' ? '较准' : annotation.confidence === 'low' ? '待调' : '手动'}</span></button>`;
  }).join('');
  $$('[data-select-annotation]').forEach(button => button.addEventListener('click', () => {
    state.selectedAnnotationId = button.dataset.selectAnnotation;
    renderAnnotationList(); renderAnnotations(); renderAnnotationEditor();
  }));
  renderAnnotationEditor();
}

function bindAnnotationPointerEvents() {
  el.annotationShapes.querySelectorAll('.annotation-shape, .annotation-line, .annotation-hit, .annotation-handle, .annotation-end-handle').forEach(node => {
    node.addEventListener('pointerdown', event => {
      const ownerStep = activeStepAt();
      const annotation = ownerStep?.annotations?.find(item => item.id === node.dataset.annotationId);
      if (!annotation) return;
      event.preventDefault();
      state.activeStepId = ownerStep.id;
      state.selectedAnnotationId = annotation.id;
      const rect = videoContentRect();
      state.targetDrag = {
        id: annotation.id, handle: node.dataset.handle || 'move',
        startNorm: { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height },
        before: { x: annotation.x, y: annotation.y, width: annotation.width, height: annotation.height, endX: annotation.endX, endY: annotation.endY },
      };
      renderStepList(); renderStepInspector(); renderAnnotationList(); renderAnnotations();
    });
  });
}

function updateAnnotationDrag(event) {
  if (!state.targetDrag) return;
  const annotation = selectedStep()?.annotations?.find(item => item.id === state.targetDrag.id);
  if (!annotation) return;
  const rect = videoContentRect();
  const point = { x: clamp((event.clientX - rect.left) / rect.width, 0, 1), y: clamp((event.clientY - rect.top) / rect.height, 0, 1) };
  const drag = state.targetDrag, dx = point.x - drag.startNorm.x, dy = point.y - drag.startNorm.y;
  if (drag.handle === 'end' && annotation.kind === 'arrow') { annotation.endX = point.x; annotation.endY = point.y; }
  else if (drag.handle === 'resize') {
    annotation.width = clamp(drag.before.width + dx, .025, 1 - annotation.x);
    annotation.height = clamp(drag.before.height + dy, .025, 1 - annotation.y);
    if (annotation.kind === 'arrow') { annotation.endX = clamp(drag.before.endX + dx, 0, 1); annotation.endY = clamp(drag.before.endY + dy, 0, 1); }
  } else {
    annotation.x = clamp(drag.before.x + dx, 0, 1 - annotation.width);
    annotation.y = clamp(drag.before.y + dy, 0, 1 - annotation.height);
    if (annotation.kind === 'arrow') { annotation.endX = clamp(drag.before.endX + dx, 0, 1); annotation.endY = clamp(drag.before.endY + dy, 0, 1); }
  }
  renderAnnotations(); renderAnnotationEditor(); scheduleSave();
}

function renderStepInspector() {
  const step = selectedStep();
  el.stepEmpty.hidden = Boolean(step); el.stepFields.hidden = !step;
  if (!step) { renderAnnotationList(); renderClickPointList(); return; }
  el.stepTitle.value = step.title; el.stepSummary.value = step.summary;
  el.stepStart.value = Number(step.startSec).toFixed(1); el.stepEnd.value = Number(step.endSec).toFixed(1);
  const knownFont = FONT_CHOICES.has(step.fontFamily);
  el.stepFont.value = knownFont ? step.fontFamily : 'custom';
  el.customFontWrap.hidden = knownFont; el.customFont.value = knownFont ? '' : step.fontFamily;
  el.titleSizeRange.value = String(step.titleSize); el.titleSize.value = String(step.titleSize);
  el.descriptionSizeRange.value = String(step.descriptionSize); el.descriptionSize.value = String(step.descriptionSize);
  $('#position-readout').textContent = `X ${Math.round(step.cardPosition.x * 100)}% · Y ${Math.round(step.cardPosition.y * 100)}%`;
  const stepCardWidth = step.cardWidth ?? state.cardWidth;
  $('#step-card-width').value = String(stepCardWidth);
  $('#step-card-width-label').value = step.cardWidth == null ? `默认 ${state.cardWidth}%` : `${step.cardWidth}%`;
  $('#step-card-width-label').textContent = $('#step-card-width-label').value;
  $('#step-card-width-reset').disabled = step.cardWidth == null;
  $('#step-card-width-hint').textContent = step.cardWidth == null ? `跟随默认宽度 ${state.cardWidth}%` : `当前卡片独立设置；默认宽度 ${state.cardWidth}%`;
  renderAnnotationList(); renderTypographySummary(); renderClickPointList();
}

function renderCardGallery() {
  $$('.style-choice').forEach(button => {
    const active = button.dataset.style === state.cardStyle;
    button.classList.toggle('selected', active); button.setAttribute('aria-pressed', String(active));
  });
  $('#card-position').value = state.cardPosition;
  $('#card-width').value = String(state.cardWidth);
  $('#card-width-number').value = String(state.cardWidth);
  $('#card-width-label').value = `${state.cardWidth}%`; $('#card-width-label').textContent = `${state.cardWidth}%`;
  $('#card-width-default-hint').textContent = `本机默认值 ${state.cardWidthDefault}% · 重置项目时保留`;
  $('#apply-card-width-default').disabled = !state.steps.length;
  $('#card-opacity').value = String(state.cardOpacity);
  $('#card-opacity').disabled = false;
  $('#opacity-label').value = `${state.cardOpacity}%`; $('#opacity-label').textContent = `${state.cardOpacity}%`;
  $$('.style-preview').forEach(preview => preview.style.setProperty('--style-preview-opacity', String(state.cardOpacity / 100)));
  $('#card-background').value = state.cardBackgroundColor;
  $('#card-background').disabled = !['card', 'compact'].includes(state.cardStyle);
  const previewBackground = colorWithAlpha(state.cardBackgroundColor, state.cardOpacity / 100);
  $$('.style-preview-card, .style-preview-compact').forEach(preview => preview.style.setProperty('--style-preview-background', previewBackground));
  $$('.background-swatch').forEach(button => {
    const active = button.dataset.background.toLowerCase() === state.cardBackgroundColor.toLowerCase();
    button.classList.toggle('selected', active); button.setAttribute('aria-pressed', String(active));
  });
  $('#card-accent').value = state.cardAccent;
  $('#keep-source-audio').checked = state.keepSourceAudio;
  renderTypographySummary();
  $$('.color-swatch').forEach(button => {
    const active = button.dataset.color.toLowerCase() === state.cardAccent.toLowerCase();
    button.classList.toggle('selected', active); button.setAttribute('aria-pressed', String(active));
  });
}

function updateDefaultCardWidth(value, source = 'range') {
  if (value === '') { $('#card-width-number').value = String(state.cardWidth); return; }
  state.cardWidth = clamp(value, 50, 100);
  state.cardWidthDefault = state.cardWidth;
  try { localStorage.setItem(CARD_WIDTH_DEFAULT_KEY, String(state.cardWidthDefault)); }
  catch { toast('默认卡片宽度无法保存到本机。', 'error'); }
  $('#card-width').value = String(state.cardWidth);
  $('#card-width-label').value = `${state.cardWidth}%`; $('#card-width-label').textContent = `${state.cardWidth}%`;
  $('#card-width-default-hint').textContent = `本机默认值 ${state.cardWidthDefault}% · 重置项目时保留`;
  if (source !== 'number') $('#card-width-number').value = String(state.cardWidth);
  renderStepInspector(); renderOverlay(); scheduleSave();
}

function renderFrames() {
  const frames = state.frames || [];
  el.frameStrip.hidden = !frames.length;
  el.frameStrip.innerHTML = frames.map(frame => `<button class="frame-thumb" type="button" data-frame-time="${frame.second}"><img src="${frame.dataUrl}" alt="${timeText(frame.second)} 关键帧"><span>${timeText(frame.second)}</span></button>`).join('');
  $$('.frame-thumb').forEach(button => button.addEventListener('click', () => { if (state.videoFile) seekSourceTime(Number(button.dataset.frameTime)); }));
}

function renderAll() {
  el.projectTitle.value = state.title; el.manualGuide.value = state.manualGuide; el.guideCount.textContent = `${state.manualGuide.length} 字`;
  renderStepList(); renderSuggestions(); renderTimeline(); renderOverlay(); renderAnnotations(); renderClickEffect(); renderVideoTextNotes(); renderStepInspector(); renderCardGallery(); renderFrames(); renderSpeedSegments(); updateActions();
}

function selectStep(id, seek = false) {
  if (state.clickRecording) return;
  state.activeStepId = id;
  const step = selectedStep();
  if (seek && step && state.videoFile) {
    el.videoPlayer.pause();
    const stepLength = Math.max(.001, step.endSec - step.startSec);
    const seekTime = Math.min(step.endSec - .001, step.startSec + Math.min(.08, stepLength / 2));
    el.videoPlayer.currentTime = seekTime;
    state.currentTime = seekTime;
    state.previewMode = 'main'; el.stillPreview.hidden = true;
    state.previewTime = introDuration() + mainOutputAtSource(seekTime);
    updateTransportReadout();
    updateVideoPlaybackRate();
  }
  renderStepList(); renderTimeline(); renderStepInspector(); renderOverlay(); renderAnnotations(); renderClickEffect(); scheduleSave();
}

function addStep(source = null) {
  const duration = state.duration || Math.max(6, (state.steps.at(-1)?.endSec || 0) + 6);
  const proposedTime = state.currentTime || state.steps.at(-1)?.endSec || 0;
  const time = clamp(proposedTime, 0, Math.max(0, duration - .5));
  const fallback = { title: `步骤 ${state.steps.length + 1}`, summary: '', narration: '', startSec: time, endSec: Math.min(duration, time + 6), confidence: 'manual', evidence: '手动添加', annotations: [] };
  const step = normalizeStep(source || fallback, duration, state.steps.length);
  state.steps.push(step); state.activeStepId = step.id;
  attachVideoClickPointsToSteps();
  renderAll(); scheduleSave();
}

function updateStep(field, value) {
  const step = selectedStep(); if (!step) return;
  if (field === 'startSec' || field === 'endSec') {
    const ordered = [...state.steps].sort((a, b) => a.startSec - b.startSec);
    const index = ordered.findIndex(item => item.id === step.id);
    const previous = ordered[index - 1], next = ordered[index + 1], max = state.duration || 86400;
    if (field === 'startSec') {
      step.startSec = clamp(value, previous ? previous.startSec + .1 : 0, step.endSec - .1);
      if (previous) previous.endSec = step.startSec;
    } else {
      step.endSec = clamp(value, step.startSec + .1, next ? next.endSec - .1 : max);
      if (next) next.startSec = step.endSec;
    }
    renderStepInspector();
  } else step[field] = String(value).slice(0, field === 'narration' ? 500 : field === 'summary' ? 100 : 40);
  renderStepList(); renderTimeline(); renderOverlay(); renderClickEffect(); scheduleSave();
}

function setStepCardWidth(value) {
  const step = selectedStep();
  if (!step) return;
  step.cardWidth = clamp(value, 50, 100);
  renderStepInspector(); renderOverlay(); scheduleSave();
}

function resetStepCardWidth() {
  const step = selectedStep();
  if (!step) return;
  step.cardWidth = null;
  renderStepInspector(); renderOverlay(); scheduleSave();
}

function applyDefaultCardWidthToAll() {
  state.steps.forEach(step => { step.cardWidth = state.cardWidth; });
  renderStepInspector(); renderOverlay(); renderStepList(); scheduleSave();
  toast(`默认宽度 ${state.cardWidth}% 已应用到全部 ${state.steps.length} 张卡片。`);
}

function updateTypography(field, value, source = null) {
  const step = selectedStep(); if (!step) return;
  step[field] = field === 'fontFamily'
    ? String(value).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 80) || DEFAULT_TYPOGRAPHY.fontFamily
    : clamp(value, field === 'titleSize' ? 14 : 10, field === 'titleSize' ? 40 : 28);
  if (field === 'titleSize') { el.titleSizeRange.value = String(step.titleSize); el.titleSize.value = String(step.titleSize); }
  if (field === 'descriptionSize') { el.descriptionSizeRange.value = String(step.descriptionSize); el.descriptionSize.value = String(step.descriptionSize); }
  if (field === 'fontFamily') { const known = FONT_CHOICES.has(step.fontFamily); el.stepFont.value = known ? step.fontFamily : 'custom'; el.customFontWrap.hidden = known; if (source !== el.customFont) el.customFont.value = known ? '' : step.fontFamily; }
  renderOverlay(); scheduleSave();
}

function fontDisplayName(family) { return FONT_CHOICES.get(family) || family || '苹方'; }

function renderTypographySummary() {
  const defaults = state.typographyDefaults;
  $('#typography-default-summary').textContent = `新卡默认：${fontDisplayName(defaults.fontFamily)} · 标题 ${defaults.titleSize}px · 说明 ${defaults.descriptionSize}px`;
}

function saveTypographyDefaults() {
  const step = selectedStep(); if (!step) return toast('先选择一个步骤。', 'warn');
  state.typographyDefaults = { fontFamily: step.fontFamily, titleSize: step.titleSize, descriptionSize: step.descriptionSize };
  try { localStorage.setItem(TYPOGRAPHY_KEY, JSON.stringify(state.typographyDefaults)); } catch {}
  renderTypographySummary(); scheduleSave(); toast('已保存为新步骤卡默认字体样式。');
}

function resetTypography() {
  const step = selectedStep(); if (!step) return;
  Object.assign(step, state.typographyDefaults);
  renderOverlay(); renderStepInspector(); scheduleSave();
}

function applyDefaultFontToAllSteps() {
  const source = selectedStep();
  if (!source) return toast('请先选择一个步骤。', 'warn');
  const typography = {
    fontFamily: source.fontFamily,
    titleSize: source.titleSize,
    descriptionSize: source.descriptionSize,
  };
  state.steps.forEach(step => Object.assign(step, typography));
  renderStepInspector(); renderOverlay(); scheduleSave();
  toast(`已将“${fontDisplayName(typography.fontFamily)}”及标题、说明字号应用到全部 ${state.steps.length} 个步骤。`);
}

function resetCardPosition() {
  const step = selectedStep(); if (!step) return;
  step.cardPosition = { x: .5, y: state.cardPosition === 'top' ? .06 : .78 };
  renderOverlay(); renderStepInspector(); scheduleSave();
}

function addAnnotation(kind) {
  const step = selectedStep();
  if (!step) return toast('先选择一个步骤。', 'warn');
  const annotation = normalizeAnnotation({
    kind, x: .16, y: .24, width: .48, height: .12, endX: .68, endY: .42,
    label: kind === 'rectangle' ? '重点区域' : kind === 'circle' ? '重点位置' : '点击方向', color: state.cardAccent,
    strokeWidth: 4, confidence: 'manual',
  });
  step.annotations.push(annotation); state.selectedAnnotationId = annotation.id;
  renderStepList(); renderAnnotationList(); renderAnnotations(); scheduleSave();
}

function updateAnnotation(field, value) {
  const annotation = selectedStep()?.annotations?.find(item => item.id === state.selectedAnnotationId);
  if (!annotation) return;
  if (field === 'label') annotation.label = String(value).slice(0, 50);
  else if (field === 'color') annotation.color = value;
  else if (field === 'strokeWidth') annotation.strokeWidth = clamp(value, 1, 18);
  else annotation[field] = clamp(Number(value) / 100, 0, 1);
  renderAnnotations(); renderAnnotationList(); renderStepList(); scheduleSave();
}

function moveStep(direction) {
  const index = state.steps.findIndex(step => step.id === state.activeStepId), next = index + direction;
  if (index < 0 || next < 0 || next >= state.steps.length) return;
  [state.steps[index], state.steps[next]] = [state.steps[next], state.steps[index]];
  renderStepList(); renderTimeline(); renderOverlay(); scheduleSave();
}

function safeName(name) { return String(name || '教程').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 60); }
function firstImportedVideoName(clips = state.videoClips) {
  const first = (clips || []).reduce((earliest, clip, index) => {
    const order = Number.isFinite(Number(clip.importOrder)) ? Number(clip.importOrder) : index;
    return !earliest || order < earliest.order ? { clip, order } : earliest;
  }, null)?.clip;
  return safeName(String(first?.name || '').replace(/\.(mp4|mov|m4v)$/i, '').trim());
}
function isGeneratedProjectTitle(title) {
  const value = String(title || '').trim();
  if (!value.startsWith('新项目 ')) return false;
  const suffix = value.slice('新项目 '.length).trim();
  return /^\d{4}[/-]\d{1,2}[/-]\d{1,2}(?:\b|\s)/.test(suffix)
    || /^\d{1,2}[/-]\d{1,2}[/-]\d{4}(?:\b|\s|,)/.test(suffix);
}
function defaultExportName() {
  const projectName = safeName(String(state.title || '').trim());
  if (projectName && projectName !== '未命名教程') return projectName;
  return firstImportedVideoName() || safeName(state.videoFile?.name || state.videoName || '教程');
}

function openExportNameDialog() {
  $('#export-name-input').value = defaultExportName();
  $('#export-name-dialog').showModal();
  $('#export-name-input').focus();
  $('#export-name-input').select();
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1200);
}

async function loadVoiceOptions() {
  const list = $('#voice-choice-list');
  if (!list) return;
  try {
    const result = await requestApi('/api/tts/voices');
    state.voiceVoices = Array.isArray(result.voices) ? result.voices : [];
    const available = state.voiceVoices;
    if (!available.length) throw new Error('没有可用的中文音色。');
    let selected = available.find(voice => voice.id === state.voiceId);
    if (!selected) selected = available.find(voice => voice.id === 'Tingting@@zh_CN') || available[0];
    state.voiceId = selected.id; state.voiceEngine = selected.engine || 'macos';
    renderVoiceChoices();
    $('#voice-engine-note').textContent = '免费使用本机 macOS 中文女声合成，不需要配置 API，也不会调用在线配音服务。';
    $('#voice-preview-sample').disabled = false;
    $('#voice-apply-all').disabled = !state.voiceSegments.length;
    $('#voice-generate-all').disabled = !state.voiceSegments.some(segment => segment.text.trim()) || state.voiceGenerating;
    renderVoiceSegments(); scheduleSave();
  } catch (error) {
    list.innerHTML = `<div class="voice-segment-empty">${esc(error.message || '无法读取可用音色。')}</div>`;
    $('#voice-engine-note').textContent = error.message || '无法读取可用音色。';
    $('#voice-preview-sample').disabled = true;
    $('#voice-generate-all').disabled = true;
  }
}

function renderVoiceChoices() {
  const list = $('#voice-choice-list');
  if (!list) return;
  list.innerHTML = state.voiceVoices.map(voice => `<button class="voice-choice-card${voice.id === state.voiceId ? ' is-selected' : ''}" type="button" role="radio" aria-checked="${voice.id === state.voiceId}" data-voice-choice="${esc(voice.id)}"><span class="voice-choice-avatar" aria-hidden="true">♫</span><span class="voice-choice-copy"><strong>${esc(voice.name)}</strong><small>${esc(voice.group || '')}</small><small>${esc(voice.description || '免费本机音色')}</small></span><span class="voice-choice-check" aria-hidden="true">${voice.id === state.voiceId ? '✓' : ''}</span></button>`).join('');
}

function setVoiceTimelineOpen(open) {
  state.voiceTimelineOpen = Boolean(open);
  el.voiceTimeline.hidden = !state.voiceTimelineOpen;
  $('#voice-timeline-toggle').textContent = state.voiceTimelineOpen ? '隐藏文字/配音轨' : '显示文字/配音轨';
  renderVoiceTimeline();
}

function addVoiceSegment() {
  if (!state.videoFile || !state.duration) return toast('请先导入视频，再添加朗读文字。', 'warn');
  const start = clamp(el.videoPlayer.currentTime || state.currentTime, 0, state.duration);
  const segment = { id: uid(), text: '', textStartSec: start, audioStartSec: start, audioDurationSec: 0, audioName: '', voiceId: state.voiceId, engine: state.voiceEngine };
  state.voiceSegments.push(segment);
  setVoiceTimelineOpen(true);
  renderVoiceSegments();
  scheduleSave();
  requestAnimationFrame(() => {
    const field = $(`[data-voice-text="${CSS.escape(segment.id)}"]`);
    field?.focus();
  });
}

function getVoiceSegment(id) { return state.voiceSegments.find(segment => segment.id === id); }

function getVoiceSegmentPreviewUrl(segmentId, file) {
  const existing = state.voiceSegmentPreviewUrls.get(segmentId);
  if (existing?.file === file) return existing.url;
  if (existing) URL.revokeObjectURL(existing.url);
  const url = URL.createObjectURL(file);
  state.voiceSegmentPreviewUrls.set(segmentId, { file, url });
  return url;
}

function renderVoiceSegments() {
  const list = $('#voice-segment-list');
  if (!list) return;
  const selectedVoice = state.voiceVoices.find(voice => voice.id === state.voiceId);
  if (!state.voiceSegments.length) {
    list.innerHTML = '<div class="voice-segment-empty">还没有朗读文字。点击“添加朗读文字”，输入内容后即可生成配音。</div>';
  } else {
    list.innerHTML = state.voiceSegments.map((segment, index) => {
      const file = state.voiceSegmentFiles.get(segment.id);
      const voiceName = (file && segment.audioVoiceName) || state.voiceVoices.find(voice => voice.id === (file ? segment.audioVoiceId || segment.voiceId : segment.voiceId || state.voiceId))?.name || selectedVoice?.name || '未选择音色';
      const fresh = voiceSegmentIsCurrent(segment);
      const status = file ? Number(segment.audioDurationSec) < .1 ? '音频时长异常，请重新生成' : `${voiceName} · ${timeText(segment.audioDurationSec)} · ${fresh ? '已生成' : '文字或音色已改动，请重新生成'}` : '尚未生成配音';
      const previewPlayer = file && Number(segment.audioDurationSec) >= .1 ? `<audio class="voice-segment-audio" controls preload="none" src="${getVoiceSegmentPreviewUrl(segment.id, file)}" aria-label="试听朗读文字 ${index + 1} 的配音"></audio>` : '';
      return `<article class="voice-segment-card${segment.id === state.selectedVoiceSegmentId ? ' is-selected' : ''}" data-voice-card="${esc(segment.id)}">
        <div class="voice-segment-card-heading"><strong>朗读文字 ${index + 1}</strong><button class="danger-text-button voice-delete-segment" type="button" data-voice-delete="${esc(segment.id)}" aria-label="删除朗读文字">删除</button></div>
        <textarea data-voice-text="${esc(segment.id)}" maxlength="1200" rows="3" placeholder="输入这一段要朗读的文字">${esc(segment.text)}</textarea>
        <div class="voice-segment-fields"><label>文字位置（秒）<input data-voice-text-start="${esc(segment.id)}" type="number" min="0" max="${state.duration.toFixed(1)}" step="0.1" value="${Number(segment.textStartSec).toFixed(1)}"></label><label>配音位置（秒）<input data-voice-audio-start="${esc(segment.id)}" type="number" min="0" max="${state.duration.toFixed(1)}" step="0.1" value="${Number(segment.audioStartSec).toFixed(1)}"></label></div>
        <div class="voice-segment-actions"><span class="voice-segment-status${fresh ? ' is-ready' : file && Number(segment.audioDurationSec) < .1 ? ' is-invalid' : ''}" title="${esc(status)}">${esc(status)}</span><button class="secondary-button" type="button" data-voice-generate="${esc(segment.id)}" ${!segment.text.trim() || state.voiceGenerating || !state.voiceVoices.length ? 'disabled' : ''}>${file ? '重新生成' : '生成配音'}</button></div>
        ${previewPlayer}
      </article>`;
    }).join('');
  }
  $('#voice-apply-all').disabled = !state.voiceSegments.length || !state.voiceVoices.length;
  $('#voice-generate-all').disabled = !state.voiceSegments.some(segment => segment.text.trim()) || state.voiceGenerating || !state.voiceVoices.length;
  renderVoiceTimeline();
}

function renderVoiceTimeline() {
  if (!el.voiceTimeline) return;
  el.voiceTimeline.hidden = !state.voiceTimelineOpen || !state.duration;
  if (!state.voiceTimelineOpen || !state.duration) return;
  const scrollWidth = el.voiceTimelineScroll.clientWidth || 700;
  const seconds = Math.max(1, state.duration);
  const canvasWidth = Math.max(640, seconds * 24, scrollWidth - 70);
  el.voiceTimelineContent.style.width = `${canvasWidth + 72}px`;
  const tickStep = seconds > 180 ? 30 : seconds > 90 ? 15 : 5;
  const ticks = [];
  for (let time = 0; time <= seconds; time += tickStep) ticks.push(`<i class="voice-timeline-tick" style="left:${time / seconds * 100}%"><span>${timeText(time)}</span></i>`);
  el.voiceTimelineRuler.innerHTML = ticks.join('');
  const playhead = clamp(state.currentTime / seconds * 100, 0, 100);
  el.voiceTextTrack.innerHTML = `${state.voiceSegments.map(segment => {
    const duration = segment.audioDurationSec || Math.max(1.8, Math.min(8, String(segment.text || '').length / 5));
    const width = Math.max(1.2, duration / seconds * 100);
    const left = clamp(segment.textStartSec / seconds * 100, 0, 100 - width);
    return `<button class="voice-track-clip voice-text-clip${segment.id === state.selectedVoiceSegmentId ? ' is-selected' : ''}" type="button" data-voice-track-clip="${esc(segment.id)}" data-voice-track-kind="text" style="left:${left}%;width:${width}%" title="文字轨：${esc(segment.text || '未填写文字')} · 拖动调整文字位置">${esc(segment.text || '未填写文字')}</button>`;
  }).join('')}<i class="voice-track-playhead" style="left:${playhead}%"></i>`;
  el.voiceAudioTrack.innerHTML = `${state.voiceSegments.filter(segment => segment.audioDurationSec >= .1 && state.voiceSegmentFiles.has(segment.id)).map(segment => {
    const width = Math.max(1.5, segment.audioDurationSec / seconds * 100);
    const left = clamp(segment.audioStartSec / seconds * 100, 0, 100 - width);
    const fresh = voiceSegmentIsCurrent(segment);
    return `<button class="voice-track-clip voice-audio-clip${fresh ? '' : ' is-stale'}${segment.id === state.selectedVoiceSegmentId ? ' is-selected' : ''}" type="button" data-voice-track-clip="${esc(segment.id)}" data-voice-track-kind="audio" style="left:${left}%;width:${width}%" title="配音：${esc(segment.audioName || '已生成')}, ${timeText(segment.audioDurationSec)}${fresh ? '' : ' · 文案或音色已更改，请重新生成'} · 拖动调整配音位置">♫ ${esc(segment.audioName || '配音')}</button>`;
  }).join('')}<i class="voice-track-playhead" style="left:${playhead}%"></i>`;
  $('#voice-timeline-hide').textContent = '收起';
}

function renderVoicePlayheads() {
  if (!state.voiceTimelineOpen || !state.duration) return;
  const left = `${clamp(state.currentTime / state.duration * 100, 0, 100)}%`;
  el.voiceTextTrack?.querySelector('.voice-track-playhead')?.style.setProperty('left', left);
  el.voiceAudioTrack?.querySelector('.voice-track-playhead')?.style.setProperty('left', left);
}

function beginVoiceTrackDrag(event) {
  const clip = event.target.closest('[data-voice-track-clip]');
  if (!clip || event.button !== 0 || !state.duration) return;
  const segment = getVoiceSegment(clip.dataset.voiceTrackClip);
  const canvas = clip.closest('.voice-track-canvas');
  if (!segment || !canvas) return;
  state.selectedVoiceSegmentId = segment.id;
  state.voiceTrackDrag = { pointerId: event.pointerId, segmentId: segment.id, kind: clip.dataset.voiceTrackKind, startX: event.clientX, startTime: segment[clip.dataset.voiceTrackKind === 'audio' ? 'audioStartSec' : 'textStartSec'], width: canvas.getBoundingClientRect().width };
  el.voiceTimeline.setPointerCapture(event.pointerId);
  clip.classList.add('is-selected');
  event.preventDefault();
}

function moveVoiceTrackDrag(event) {
  const drag = state.voiceTrackDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const segment = getVoiceSegment(drag.segmentId);
  if (!segment) return;
  const key = drag.kind === 'audio' ? 'audioStartSec' : 'textStartSec';
  const delta = (event.clientX - drag.startX) / Math.max(1, drag.width) * state.duration;
  segment[key] = clamp(drag.startTime + delta, 0, Math.max(0, state.duration - (drag.kind === 'audio' ? segment.audioDurationSec : 0)));
  const input = $(`[data-voice-${drag.kind === 'audio' ? 'audio' : 'text'}-start="${CSS.escape(segment.id)}"]`);
  if (input) input.value = segment[key].toFixed(1);
  renderVoiceTimeline(); scheduleSave();
  event.preventDefault();
}

function finishVoiceTrackDrag(event) {
  if (!state.voiceTrackDrag || (event?.pointerId != null && event.pointerId !== state.voiceTrackDrag.pointerId)) return;
  state.voiceTrackDrag = null;
  renderVoiceSegments(); saveProjectImmediately();
}

function clearVoicePreviewPlayers() {
  for (const player of state.voicePreviewPlayers.values()) {
    player.audio.pause(); player.audio.removeAttribute('src'); player.audio.load(); URL.revokeObjectURL(player.url);
  }
  state.voicePreviewPlayers.clear();
  for (const player of state.voiceSegmentPreviewUrls.values()) URL.revokeObjectURL(player.url);
  state.voiceSegmentPreviewUrls.clear();
  if (state.voiceSampleUrl) URL.revokeObjectURL(state.voiceSampleUrl);
  state.voiceSampleUrl = '';
  const samplePlayer = $('#voice-sample-audio');
  if (samplePlayer) { samplePlayer.pause(); samplePlayer.removeAttribute('src'); samplePlayer.hidden = true; samplePlayer.load(); }
}

function syncVoiceTrackPlayback() {
  const canPlay = state.outputPlaying && state.previewMode === 'main' && (!el.videoPlayer.paused || Boolean(state.activeFreezePlayback));
  const time = Number(el.videoPlayer.currentTime || state.currentTime || 0);
  const outputTime = state.activeFreezePlayback ? Math.max(0, state.previewTime - introDuration()) : mainOutputAtSource(time);
  for (const segment of state.voiceSegments) {
    const file = state.voiceSegmentFiles.get(segment.id);
    let player = state.voicePreviewPlayers.get(segment.id);
    if (!file || !voiceSegmentIsCurrent(segment) || !(segment.audioDurationSec > 0)) { if (player && !player.audio.paused) player.audio.pause(); continue; }
    if (!player) {
      const url = URL.createObjectURL(file), audio = new Audio();
      audio.preload = 'auto'; audio.src = url;
      player = { audio, url }; state.voicePreviewPlayers.set(segment.id, player);
      audio.addEventListener('loadedmetadata', syncVoiceTrackPlayback, { once: true });
    }
    let audioStartSource = segment.audioStartSec;
    if (!trimRangeAt(audioStartSource)) audioStartSource = nextRetainedTime(audioStartSource);
    const offset = outputTime - mainOutputAtSource(audioStartSource);
    const active = canPlay && offset >= 0 && offset < segment.audioDurationSec;
    if (!active) { if (!player.audio.paused) player.audio.pause(); continue; }
    player.audio.playbackRate = 1;
    if (player.audio.paused) {
      if (player.audio.readyState === 0) continue;
      player.audio.currentTime = offset;
      player.audio.play().catch(() => {});
    } else if (Math.abs(player.audio.currentTime - offset) > .35) player.audio.currentTime = offset;
  }
}

async function getAudioDuration(file) {
  const url = URL.createObjectURL(file), audio = new Audio();
  audio.preload = 'metadata'; audio.src = url;
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('读取生成音频时长超时。')), 12000);
      audio.addEventListener('loadedmetadata', () => { clearTimeout(timer); resolve(Number(audio.duration) || 0); }, { once: true });
      audio.addEventListener('error', () => { clearTimeout(timer); reject(new Error('无法读取生成音频。')); }, { once: true });
      audio.load();
    });
  } finally { audio.removeAttribute('src'); audio.load(); URL.revokeObjectURL(url); }
}

async function synthesizeVoiceSegment(segment, voice = null) {
  const projectId = state.projectId;
  const generationRevision = state.voiceGenerationRevision;
  const text = String(segment.text || '').trim();
  if (!text) throw new Error('先填写这一段要朗读的文字。');
  const selected = voice || state.voiceVoices.find(item => item.id === state.voiceId);
  if (!selected) throw new Error('先选择一个配音音色。');
  if (selected.available === false) throw new Error('请先配置对应的语音服务 API Key。');
  const response = await requestApi('/api/tts/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voiceId: selected.id, engine: selected.engine || state.voiceEngine }),
  });
  const audioBlob = await response.blob();
  const audioFile = new File([audioBlob], `${safeName(state.title)}-${segment.id.slice(0, 8)}.mp3`, { type: 'audio/mpeg' });
  const duration = await getAudioDuration(audioFile);
  if (!Number.isFinite(duration) || duration < .1) throw new Error('生成的配音没有有效声音，请更换音色后重试。');
  if (state.projectId !== projectId || state.voiceGenerationRevision !== generationRevision || getVoiceSegment(segment.id) !== segment) throw new Error('项目已切换；这段配音没有应用到新项目。');
  const oldPlayer = state.voicePreviewPlayers.get(segment.id);
  if (oldPlayer) { oldPlayer.audio.pause(); oldPlayer.audio.removeAttribute('src'); oldPlayer.audio.load(); URL.revokeObjectURL(oldPlayer.url); state.voicePreviewPlayers.delete(segment.id); }
  segment.voiceId = selected.id; segment.audioVoiceId = selected.id; segment.audioVoiceName = selected.name; segment.engine = selected.engine || state.voiceEngine;
  segment.audioEngine = selected.engine || state.voiceEngine; segment.audioText = text;
  segment.audioDurationSec = duration; segment.audioName = audioFile.name;
  state.voiceSegmentFiles.set(segment.id, audioFile);
  void writeProjectAsset(state.projectId, 'voice-segment', segment.id, audioFile, audioFile.name)
    .catch(() => toast('配音已生成，但本机素材暂存失败；请先保存或导出项目。', 'warn'));
  scheduleSave(); renderVoiceSegments();
  return audioFile;
}

async function generateVoiceSegmentById(id) {
  const segment = getVoiceSegment(id);
  if (!segment || state.voiceGenerating) return;
  const generationRevision = state.voiceGenerationRevision;
  state.voiceGenerating = true; renderVoiceSegments();
  $('#voice-generation-status').textContent = `正在生成朗读文字 ${state.voiceSegments.indexOf(segment) + 1}…`;
  try {
    await synthesizeVoiceSegment(segment);
    $('#voice-generation-status').textContent = '配音已生成，可试听或拖动配音轨调整起始位置。';
    renderVoiceTimeline();
  } catch (error) { $('#voice-generation-status').textContent = error.message || '配音生成失败。'; }
  finally { if (generationRevision === state.voiceGenerationRevision) { state.voiceGenerating = false; renderVoiceSegments(); } }
}

async function generateAllVoiceSegments() {
  if (state.voiceGenerating) return;
  const projectId = state.projectId;
  const segments = state.voiceSegments.filter(segment => segment.text.trim());
  if (!segments.length) return toast('先添加并填写朗读文字。', 'warn');
  const generationRevision = state.voiceGenerationRevision;
  state.voiceGenerating = true; renderVoiceSegments();
  let completed = 0, failed = 0;
  for (const segment of segments) {
    if (state.projectId !== projectId || generationRevision !== state.voiceGenerationRevision) break;
    $('#voice-generation-status').textContent = `正在生成配音 ${completed + failed + 1}/${segments.length}…`;
    try { await synthesizeVoiceSegment(segment); completed += 1; }
    catch (error) { failed += 1; $('#voice-generation-status').textContent = `第 ${state.voiceSegments.indexOf(segment) + 1} 段失败：${error.message}`; }
  }
  if (generationRevision !== state.voiceGenerationRevision) return;
  state.voiceGenerating = false; renderVoiceSegments(); renderVoiceTimeline();
  $('#voice-generation-status').textContent = failed ? `完成 ${completed} 段，失败 ${failed} 段；可单独重新生成。` : `已生成 ${completed} 段配音。`;
}

function renderVoiceTrackEditors() {
  renderVoiceSegments();
  renderVoiceTimeline();
}

function resetProject({ silent = false } = {}) {
  clearTimeout(saveTimer);
  state.introCardDrag = null;
  state.introTitleDrag = null;
  const removedProjectMedia = !silent ? { projectId: state.projectId, clips: [...state.videoClips] } : null;
  state.videoRestoreRevision += 1;
  state.clipThumbnailRevision += 1; state.clipTimelineThumbnails = []; state.clipTimelineDrag = null;
  void writeVideoCache([]).catch(() => {});
  if (removedProjectMedia) void deleteProjectAssetsAndClips(removedProjectMedia.projectId, removedProjectMedia.clips).catch(() => {});
  document.documentElement.classList.remove('restoring-video');
  clearStillTimer();
  for (const still of [state.intro, state.outro]) if (still.url) URL.revokeObjectURL(still.url);
  state.intro = { file: null, url: '', name: '', durationSec: DEFAULT_INTRO_DURATION_SEC, text: '', textColorRanges: [], pointsText: '', sections: [], ...state.introTextStyleDefault, defaultImageApplied: false };
  state.outro = { file: null, url: '', name: '', durationSec: 3, defaultImageApplied: false };
  state.stillImagesExplicitlyApplied = false;
  state.previewTime = 0; state.previewMode = 'main'; state.outputPlaying = false;
  el.stillPreview.hidden = true; syncStillSettingsDialog();
  state.title = '未命名教程';
  state.titleManuallyEdited = false;
  state.manualGuide = '';
  state.transcript = '';
  state.visualSteps = [];
  state.visualStepsSource = '';
  state.reviewNotes = [];
  state.frames = [];
  state.steps = [];
  state.activeStepId = '';
  state.videoClickPoints = [];
  state.videoTextNotes = []; state.selectedVideoTextId = ''; state.videoTextDrag = null;
  state.clickPointPreviewId = '';
  state.clickRecording = false;
  state.clickRecordingPausedForMask = false;
  state.maskDrawMode = false;
  state.maskDrawTargetId = '';
  state.maskDrawing = null;
  state.suppressStageClick = false;
  state.currentTime = 0;
  state.selectedAnnotationId = '';
  state.selectedClickPointId = '';
  state.clickListPlaybackKey = '';
  state.targetDrag = null;
  state.timelineDrag = null;
  state.cardDrag = null;
  state.clickPointDrag = null;
  state.speedSegments = [];
  state.freezeFrames = []; state.playedFreezeIds.clear();
  state.effectPointMode = false;
  state.effectOne = { enabled: false, handScale: 1.5, rippleColor: '#87c7f0', rippleOpacity: 78 };
  state.effectTwo = { enabled: false, handScale: 2.25 };
  state.persistentHand = { enabled: false };
  state.effectThree = { enabled: false, maskOpacity: state.maskOpacityDefault, shape: 'rectangle', maskRadius: state.maskRadiusDefault };
  state.cardStyle = 'card';
  state.cardPosition = 'bottom';
  state.cardWidth = state.cardWidthDefault;
  state.cardOpacity = 100;
  state.cardAccent = '#6254d8';
  state.cardBackgroundColor = '#ffffff';
  state.highlightsEnabled = true;
  state.keepSourceAudio = true;
  state.stepAudioFiles.clear();
  state.stepAudioNames.clear();
  clearVoicePreviewPlayers();
  state.voiceSegments = []; state.voiceSegmentFiles.clear(); state.selectedVoiceSegmentId = ''; state.voiceTimelineOpen = false; state.voiceTrackDrag = null;
  state.voiceGenerationRevision += 1; state.voiceGenerating = false;
  state.globalAudioFile = null;
  state.globalAudioName = '';
  if (el.voiceTimeline) el.voiceTimeline.hidden = true;
  $('#voice-timeline-toggle').textContent = '显示文字/配音轨';
  renderVoiceSegments();
  if (state.videoUrl) URL.revokeObjectURL(state.videoUrl);
  state.videoFile = null; state.videoUrl = ''; state.videoName = ''; state.videoClips = []; state.clipReorderId = '';
  state.duration = 0; state.width = 0; state.height = 0;
  state.trimStartSec = 0; state.trimEndSec = 0; state.trimRanges = []; state.selectedTrimRangeId = '';
  state.trimUndoStack = [];
  renderClipTimeline();
  $('#video-file').value = '';
  el.videoPlayer.pause(); el.videoPlayer.removeAttribute('src'); el.videoPlayer.load();
  el.videoPlayer.hidden = true; el.videoEmpty.hidden = false; el.videoMeta.hidden = true;
  el.videoTrim.hidden = true;
  renderVideoClipList();
  el.previewResolution.textContent = '等待导入视频';
  el.seekBar.min = '0'; el.seekBar.max = '100'; el.fullscreenSeek.min = '0'; el.fullscreenSeek.max = '100';
  el.timelineDuration.textContent = '--:--'; el.timelineEnd.textContent = '00:00'; el.timelineMid.textContent = '00:00';
  statusText(el.analysisStatus, '');
  statusText(el.renderStatus, '');
  renderAll();
  scheduleSave();
  void loadDefaultStillImages();
  if (!silent) toast('项目和视频已清空，可以重新开始。');
}

function exportVoiceSheet(format = 'txt') {
  if (!state.steps.length) return;
  if (format === 'csv') {
    const q = value => `"${String(value || '').replaceAll('"', '""')}"`;
    const rows = [['序号', '开始秒', '结束秒', '步骤', '朗读稿', '音色'], ...state.steps.map((step, index) => [index + 1, step.startSec, step.endSec, step.title, stepReadAloudText(step), '小姐姐（剪映）'])];
    downloadBlob(new Blob(['\uFEFF', rows.map(row => row.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), `${safeName(state.title)}-小姐姐朗读稿.csv`);
  } else {
    const lines = state.steps.map((step, index) => `${index + 1}. ${timeText(step.startSec)}–${timeText(step.endSec)}  ${step.title}\n音色：小姐姐（剪映）\n${stepReadAloudText(step)}`);
    downloadBlob(new Blob([`${state.title}\n\n${lines.join('\n\n')}`], { type: 'text/plain;charset=utf-8' }), `${safeName(state.title)}-小姐姐朗读稿.txt`);
  }
}

function stepReadAloudText(step) {
  const narration = String(step.narration || '').trim();
  if (narration) return narration;
  return [step.title, step.summary].map(value => String(value || '').trim()).filter(Boolean).join('。');
}

function normalizeApiSteps(rawSteps) {
  return (rawSteps || []).map((step, index) => normalizeStep(step, state.duration, index));
}

function parseReferenceSteps() {
  return parseGuide(state.manualGuide);
}

function distributeSteps(items) {
  return distributeTimes(items);
}

async function checkStatus() {
  try {
    const result = await requestApi('/api/status');
    applyAIStatus(result);
    if (!result.ffmpegAvailable) statusText(el.renderStatus, '未找到 FFmpeg，无法导出视频。', 'error');
  } catch { setAiStatus(false, '本地服务不可用'); }
  updateActions();
}

async function apiAnalyze() {
  if (!state.videoFile) return toast('请先导入录屏。', 'warn');
  setLeftWorkflowTab('steps');
  await runLocalAnalyze();
}

function setProcessingProgress(progress, detail) {
  const value = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
  el.processingProgress.value = value;
  el.processingPercent.textContent = `${value}%`;
  el.processingDetail.textContent = detail || '正在处理素材';
}

function uploadLocalParse(form) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}/api/parse-local`);
    setXhrAccessHeader(xhr);
    xhr.responseType = 'json';
    xhr.upload.onprogress = event => {
      if (event.lengthComputable) setProcessingProgress(event.loaded / event.total * 8, '正在上传视频到本机处理');
    };
    xhr.onload = () => {
      const result = xhr.response || {};
      if (xhr.status >= 200 && xhr.status < 300) resolve(result);
      else reject(new Error(result.error || '无法开始素材解析。'));
    };
    xhr.onerror = () => reject(new Error('视频上传失败，请检查本地服务。'));
    xhr.send(form);
  });
}

async function waitForLocalParse(jobId) {
  while (true) {
    const job = await requestApi(`/api/parse-local/${encodeURIComponent(jobId)}`);
    setProcessingProgress(job.progress, job.detail);
    if (job.state === 'complete') return job.result;
    if (job.state === 'failed') throw new Error(job.error || '本机解析失败。');
    await new Promise(resolve => setTimeout(resolve, 350));
  }
}

async function runLocalAnalyze() {
  el.stageLoading.hidden = false;
  setProcessingProgress(0, '准备处理视频');
  statusText(el.analysisStatus, '正在本机抽取画面并识别文字…');
  const form = new FormData(); form.append('video', state.videoFile, state.videoFile.name);
  form.append('trimStartSec', String(state.trimStartSec)); form.append('trimEndSec', String(state.trimEndSec));
  try {
    const task = await uploadLocalParse(form);
    setProcessingProgress(task.progress, task.detail);
    const response = await waitForLocalParse(task.jobId);
    state.visualSteps = normalizeApiSteps(response.steps);
    state.visualStepsSource = 'ocr';
    state.transcript = '';
    state.frames = [];
    state.reviewNotes = [];
    if (state.manualGuide.trim()) {
      renderAll(); scheduleSave();
      await mergeFinalSteps();
      return;
    }
    state.steps = [];
    state.activeStepId = '';
    statusText(el.analysisStatus, `本机已识别 ${state.visualSteps.length} 组画面文字和时间线索。请写下或导入操作步骤，再点“生成可编辑稿”，AI 会结合这些画面线索整理标题、说明和时间。`, 'success');
    renderAll(); scheduleSave();
  } catch (error) { statusText(el.analysisStatus, `本机解析失败：${error.message}`, 'error'); }
  finally { el.stageLoading.hidden = true; }
}

async function runAnalyze() {
  $('#privacy-dialog').close();
  setLeftWorkflowTab('steps');
  el.stageLoading.hidden = false;
  statusText(el.analysisStatus, '本机正在抽取关键帧和检测语音…');
  const form = new FormData(); form.append('video', state.videoFile, state.videoFile.name); form.append('manualGuide', state.manualGuide); form.append('trimStartSec', String(state.trimStartSec)); form.append('trimEndSec', String(state.trimEndSec));
  try {
    statusText(el.analysisStatus, '正在分析屏幕步骤…');
    const response = await requestApi('/api/analyze', { method: 'POST', body: form });
    state.visualSteps = normalizeApiSteps(response.steps);
    state.visualStepsSource = 'ai';
    state.transcript = response.transcript || '';
    state.frames = response.frames || [];
    state.reviewNotes = response.reviewNotes || [];
    if (!state.manualGuide.trim()) {
      state.steps = state.visualSteps.map((step, index) => normalizeStep(step, state.duration, index));
      attachVideoClickPointsToSteps();
      state.activeStepId = state.steps[0]?.id || '';
      const audioNote = state.transcript ? '，并识别到语音' : response.audioStatus === 'too_long'
        ? '，语音超过百炼单次识别的 5 分钟限制' : response.audioStatus === 'too_large'
          ? '，语音文件超过识别大小限制' : response.audioStatus === 'unavailable'
            ? '，语音识别未成功' : '，未识别到配音';
      statusText(el.analysisStatus, `已解析 ${state.steps.length} 步${audioNote}`, 'success');
    } else statusText(el.analysisStatus, `已得到 ${state.visualSteps.length} 条画面步骤建议；结合你的步骤稿后生成最终版。`, 'success');
    renderAll(); scheduleSave();
  } catch (error) { statusText(el.analysisStatus, `解析失败：${error.message}`, 'error'); }
  finally { el.stageLoading.hidden = true; }
}

async function mergeFinalSteps() {
  const manual = parseReferenceSteps();
  const manualHasCompleteCardFields = manual.length > 0 && manual.every(step =>
    step.title && step.summary && Number.isFinite(step.startSec) && Number.isFinite(step.endSec) && step.endSec > step.startSec
  );
  if (manualHasCompleteCardFields) {
    state.steps = distributeSteps(manual); attachVideoClickPointsToSteps(); state.activeStepId = state.steps[0]?.id || '';
    renderAll(); scheduleSave(); statusText(el.analysisStatus, `已按完整四列步骤稿生成 ${state.steps.length} 步，可逐项调整。`, 'success'); return;
  }
  if (state.visualSteps.length && !manual.length && state.visualStepsSource === 'ai') {
    state.steps = state.visualSteps.map((step, index) => normalizeStep(step, state.duration, index));
    attachVideoClickPointsToSteps();
    state.activeStepId = state.steps[0]?.id || '';
    renderAll(); scheduleSave(); statusText(el.analysisStatus, '已应用画面解析步骤，可逐项调整。', 'success'); return;
  }
  if (!state.sessionApiKey) {
    $('#api-feedback').textContent = '要把零散步骤归纳成“标题 | 卡片说明 | 开始秒 | 结束秒”，需要配置 AI；本机 OCR 只能识字和估算时间，不能可靠理解步骤语义。';
    $('#api-dialog').showModal();
    statusText(el.analysisStatus, '请配置 AI，将人工参考步骤与本机识别的画面/时间整理成四列步骤卡。', 'warn');
    return;
  }
  statusText(el.analysisStatus, '正在按参考稿整理并合并画面建议…');
  try {
    const result = await requestApi('/api/merge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ manualGuide: state.manualGuide, transcript: state.transcript, visualSteps: state.visualSteps }) });
    if (result.title) { state.title = result.title; state.titleManuallyEdited = true; }
    state.steps = normalizeApiSteps(result.steps);
    state.visualSteps = state.steps.map(step => ({ ...step }));
    state.visualStepsSource = 'ai';
    attachVideoClickPointsToSteps();
    state.reviewNotes = result.reviewNotes || [];
    state.activeStepId = state.steps[0]?.id || '';
    renderAll(); scheduleSave();
    statusText(el.analysisStatus, `AI 已归纳为 ${state.steps.length} 步四列步骤稿，可复制或继续编辑${state.reviewNotes.length ? ` · ${state.reviewNotes.length} 项待核对` : ''}`, 'success');
  } catch (error) { statusText(el.analysisStatus, `合并失败：${error.message}`, 'error'); }
}

async function exportVideo(outputName = defaultExportName()) {
  if (state.clickRecording) finishClickRecording(true);
  if (!state.videoFile) return;
  await loadDefaultExportDirectory();
  const normalizedName = safeName(String(outputName || defaultExportName()).trim().replace(/\.(mp4|mov|m4v)$/i, ''));
  let exportName = normalizedName;
  const projectTitle = String(state.title || '未命名教程');
  const exportDirectory = state.exportDirectory ? { ...state.exportDirectory } : null;
  let replaceExisting = false;
  if (exportDirectory?.path) {
    try {
      const check = await requestApi('/api/export-directory/check-name', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: exportDirectory.path, outputName: exportName }),
      });
      if (check.exists) {
        const choice = await askExportConflictChoice(check.filename || `${exportName}.mp4`);
        if (choice === 'cancel') return;
        if (choice === 'replace') replaceExisting = true;
        else {
          const renamed = await requestApi('/api/export-directory/check-name', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: exportDirectory.path, outputName: exportName, mode: 'rename' }),
          });
          exportName = renamed.outputName;
        }
      }
    } catch (error) { return toast(`检查导出文件夹失败：${error.message || '未知错误'}`, 'error'); }
  }
  const exportLocation = exportDirectory?.name ? `所选文件夹：${exportDirectory.name}` : '浏览器默认下载位置';
  let exportStatus = 'failure', exportDetail = '';
  state.exportCancelRequested = false;
  state.exportJobId = '';
  el.stageLoading.hidden = false;
  $('#export-modal').hidden = false;
  $('.export-box').classList.remove('is-success');
  $('#export-success-mark').hidden = true;
  $('#export-label').firstChild.textContent = '正在导出视频 ';
  $('#cancel-export').hidden = false;
  $('#close-export-result').hidden = true;
  setExportProgress(0, '正在准备视频');
  $('#export-video').disabled = true;
  const form = new FormData();
  form.append('outputName', exportName);
  form.append('replaceExisting', String(replaceExisting));
  if (exportDirectory?.path) form.append('exportDirectoryPath', exportDirectory.path);
  form.append('video', state.videoFile, state.videoFile.name);
  if (state.intro.file) form.append('introImage', state.intro.file, state.intro.file.name);
  if (state.outro.file) form.append('outroImage', state.outro.file, state.outro.file.name);
  const renderRect = videoContentRect();
  const renderProject = {
    ...snapshot(),
    renderLayout: {
      width: renderRect.width,
      height: renderRect.height,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    },
  };
  form.append('project', JSON.stringify(renderProject));
  if (state.globalAudioFile) form.append('voiceTrack', state.globalAudioFile, state.globalAudioFile.name);
  for (const step of state.steps) {
    const audio = state.stepAudioFiles.get(step.id);
    if (audio) form.append(`stepAudio-${step.id}`, audio, audio.name);
  }
  for (const segment of state.voiceSegments) {
    const audio = state.voiceSegmentFiles.get(segment.id);
    if (audio && voiceSegmentIsCurrent(segment)) form.append(`voiceSegment-${segment.id}`, audio, audio.name);
  }
  try {
    state.exportJobId = await uploadRenderWithProgress(form);
    const job = await pollRenderProgress(state.exportJobId);
    const filename = `${exportName}.mp4`;
    if (exportDirectory) toast(`视频已保存到“${exportDirectory.name}”。`);
    else {
      const blob = await downloadRenderWithProgress(state.exportJobId);
      downloadBlob(blob, filename);
    }
    setExportProgress(100, '导出完成');
    $('#export-label').firstChild.textContent = '导出成功 ';
    $('#export-detail').textContent = `视频“${filename}”已保存，可关闭此提示继续操作。`;
    $('#export-success-mark').hidden = false;
    $('.export-box').classList.add('is-success');
    $('#cancel-export').hidden = true;
    $('#close-export-result').hidden = false;
    exportStatus = 'success';
    statusText(el.renderStatus, 'MP4 已导出。', 'success');
  } catch (error) {
    $('.export-box').classList.remove('is-success');
    $('#export-success-mark').hidden = true;
    if (error.name === 'AbortError' || state.exportCancelRequested) {
      exportStatus = 'cancelled'; exportDetail = '导出任务已取消。';
      $('#export-label').firstChild.textContent = '导出已取消 ';
      $('#export-detail').textContent = exportDetail;
      $('#cancel-export').hidden = true;
      $('#close-export-result').hidden = false;
      statusText(el.renderStatus, '已取消导出。', '');
    } else {
      exportStatus = 'failure'; exportDetail = String(error.message || '导出失败。');
      $('#export-label').firstChild.textContent = '导出失败 ';
      $('#export-detail').textContent = `${exportDetail}。请查看导出记录中的错误详情。`;
      $('#cancel-export').hidden = true;
      $('#close-export-result').hidden = false;
      statusText(el.renderStatus, `导出失败：${error.message}`, 'error');
    }
  } finally {
    state.exportXhr = null; state.exportJobId = ''; state.exportCancelRequested = false;
    saveExportHistoryRecord({ id: uid(), exportedAt: Date.now(), projectTitle, fileName: `${exportName}.mp4`, location: exportLocation, locationPath: exportDirectory?.path || '', status: exportStatus, detail: exportDetail });
    el.stageLoading.hidden = true; updateActions();
  }
}

function setExportProgress(value, detail) {
  const percent = clamp(Math.round(value), 0, 100);
  $('#export-percent').textContent = `${percent}%`;
  $('#export-progress-bar').style.width = `${percent}%`;
  if (detail) $('#export-detail').textContent = detail;
}

function uploadRenderWithProgress(form) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    state.exportXhr = xhr; xhr.open('POST', `${API_BASE_URL}/api/render`); xhr.responseType = 'json'; setXhrAccessHeader(xhr);
    xhr.upload.onprogress = event => { if (event.lengthComputable) setExportProgress(event.loaded / event.total * 12, '正在上传原视频'); };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response?.jobId) resolve(xhr.response.jobId);
      else reject(new Error(xhr.response?.error || '无法创建导出任务。'));
    };
    xhr.onerror = () => reject(new Error('本地导出服务连接失败'));
    xhr.onabort = () => reject(new DOMException('Export aborted', 'AbortError'));
    xhr.send(form);
  });
}

async function pollRenderProgress(jobId) {
  let lastProgress = 0;
  let reconnectAttempts = 0;
  while (!state.exportCancelRequested) {
    let job;
    try {
      job = await requestApi(`/api/render/${encodeURIComponent(jobId)}`);
      reconnectAttempts = 0;
    } catch (error) {
      const transientNetworkError = error instanceof TypeError || /Failed to fetch|NetworkError|Load failed/i.test(error.message || '');
      if (!transientNetworkError) throw error;
      reconnectAttempts += 1;
      if (reconnectAttempts > 20) throw new Error('连续无法连接本机导出服务，后台任务可能仍在运行。请先检查服务状态，再重试导出。');
      setExportProgress(lastProgress, `本机导出服务暂时无响应，正在重连 ${reconnectAttempts}/20`);
      await new Promise(resolve => setTimeout(resolve, Math.min(1800, 300 * reconnectAttempts)));
      continue;
    }
    lastProgress = Number(job.progress) || lastProgress;
    setExportProgress(job.progress, job.detail);
    if (job.state === 'complete') return job;
    if (job.state === 'failed') throw new Error(job.error || '导出失败。');
    if (job.state === 'cancelled') throw new DOMException('Export aborted', 'AbortError');
    await new Promise(resolve => setTimeout(resolve, 400));
  }
  throw new DOMException('Export aborted', 'AbortError');
}

function downloadRenderWithProgress(jobId) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    state.exportXhr = xhr;
    xhr.open('GET', `${API_BASE_URL}/api/render/${encodeURIComponent(jobId)}/file`);
    setXhrAccessHeader(xhr);
    xhr.responseType = 'blob';
    xhr.onprogress = event => {
      if (event.lengthComputable) setExportProgress(96 + event.loaded / event.total * 3, '正在下载导出视频');
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response);
      else xhr.response.text().then(text => { try { reject(new Error(JSON.parse(text).error || '下载导出视频失败。')); } catch { reject(new Error(text || '下载导出视频失败。')); } });
    };
    xhr.onerror = () => reject(new Error('下载导出视频失败。'));
    xhr.onabort = () => reject(new DOMException('Export aborted', 'AbortError'));
    xhr.send();
  });
}

async function cancelExport() {
  state.exportCancelRequested = true;
  state.exportXhr?.abort();
  if (state.exportJobId) {
    await requestApi(`/api/render/${encodeURIComponent(state.exportJobId)}`, { method: 'DELETE' }).catch(() => {});
  }
}

async function chooseExportDirectory() {
  try {
    const selected = await requestApi('/api/export-directory/choose', { method: 'POST' });
    if (selected.cancelled) return;
    state.exportDirectory = { path: selected.path, name: selected.name || '所选目录' };
    try { localStorage.setItem(EXPORT_DIRECTORY_KEY, JSON.stringify(state.exportDirectory)); }
    catch { toast('已选择导出目录，但无法记住该位置。', 'warn'); }
    $('#choose-export-directory').textContent = `保存到：${state.exportDirectory.name}`;
    toast(`已选择导出目录：${state.exportDirectory.name}`);
  } catch (error) { toast(error.message || '无法访问所选目录。', 'error'); }
}

async function loadDefaultExportDirectory() {
  if (state.exportDirectory) return state.exportDirectory;
  try {
    const selected = await requestApi('/api/export-directory/default');
    if (!selected.path || state.exportDirectory) return state.exportDirectory;
    state.exportDirectory = { path: selected.path, name: selected.name || '视频制作台产出（添加效果版）' };
    try { localStorage.setItem(EXPORT_DIRECTORY_KEY, JSON.stringify(state.exportDirectory)); } catch {}
    const button = $('#choose-export-directory');
    if (button) button.textContent = `保存到：${state.exportDirectory.name}`;
  } catch {}
  return state.exportDirectory;
}

async function exitPreviewFullscreen() {
  el.stage.classList.remove('is-preview-fullscreen');
  requestAnimationFrame(() => requestAnimationFrame(() => { positionStillPreview(); syncIntroTextPreviewScale(); renderOverlay(); renderAnnotations(); renderClickEffect(); renderVideoTextLayer(); }));
}

async function togglePreviewFullscreen() {
  if (document.fullscreenElement === el.stage || el.stage.classList.contains('is-preview-fullscreen')) return exitPreviewFullscreen();
  el.stage.classList.add('is-preview-fullscreen');
  requestAnimationFrame(() => requestAnimationFrame(() => { positionStillPreview(); syncIntroTextPreviewScale(); renderOverlay(); renderAnnotations(); renderClickEffect(); renderVideoTextLayer(); }));
}

function exportGuide(format = 'txt') {
  if (!state.steps.length) return;
  if (format === 'csv') {
    const q = value => `"${String(value || '').replaceAll('"', '""')}"`;
    const rows = [['序号', '开始秒', '结束秒', '步骤', '朗读稿', '音色'], ...state.steps.map((step, index) => [index + 1, step.startSec, step.endSec, step.title, stepReadAloudText(step), '小姐姐（剪映）'])];
    downloadBlob(new Blob(['\uFEFF', rows.map(row => row.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), `${safeName(state.title)}-小姐姐朗读稿.csv`);
  } else {
    const lines = state.steps.map((step, index) => `${index + 1}. ${timeText(step.startSec)}–${timeText(step.endSec)}  ${step.title}\n音色：小姐姐（剪映）\n${stepReadAloudText(step)}`);
    downloadBlob(new Blob([`${state.title}\n\n${lines.join('\n\n')}`], { type: 'text/plain;charset=utf-8' }), `${safeName(state.title)}-小姐姐朗读稿.txt`);
  }
}

function loadProject(project, { showRestore = false } = {}) {
  const restoreRevision = ++state.videoRestoreRevision;
  state.introCardDrag = null;
  state.introTitleDrag = null;
  document.documentElement.classList.toggle('restoring-video', showRestore && Boolean(project.videoName || project.videoClips?.length));
  clearStillTimer(); state.playedFreezeIds.clear();
  clearVoicePreviewPlayers();
  el.videoPlayer.pause();
  if (state.videoUrl) URL.revokeObjectURL(state.videoUrl);
  state.videoUrl = ''; state.videoFile = null;
  el.videoPlayer.removeAttribute('src'); el.videoPlayer.load(); el.videoPlayer.hidden = true;
  state.stepAudioFiles.clear(); state.stepAudioNames = new Map(Object.entries(project.stepAudioNames || {})); state.globalAudioFile = null; state.globalAudioName = String(project.globalAudioName || '');
  state.voiceSegments = normalizeVoiceSegments(project.voiceSegments, Number(project.duration || 0));
  state.voiceSegmentFiles.clear(); state.selectedVoiceSegmentId = state.voiceSegments[0]?.id || '';
  state.voiceTimelineOpen = false; state.voiceTrackDrag = null;
  state.voiceGenerationRevision += 1; state.voiceGenerating = false;
  const voiceSettings = project.voiceSettings || {};
  state.voiceId = String(voiceSettings.voiceId || '');
  if (state.voiceVoices.length && !state.voiceVoices.some(voice => voice.id === state.voiceId)) state.voiceId = state.voiceVoices[0].id;
  renderVoiceChoices();
  if (el.voiceTimeline) el.voiceTimeline.hidden = true;
  $('#voice-timeline-toggle').textContent = '显示文字/配音轨';
  state.clickRecording = false; state.clickRecordingPausedForMask = false; state.maskDrawMode = false; state.maskDrawTargetId = ''; state.effectThreePendingAddId = ''; state.maskDrawing = null; state.suppressStageClick = false;
  state.title = String(project.title || '未命名教程');
  state.videoName = String(project.videoName || '');
  state.videoClips = Array.isArray(project.videoClips) && project.videoClips.length
    ? project.videoClips.map((clip, index) => ({ id: clip.id || uid(), name: String(clip.name || ''), size: Number(clip.size || 0), durationSec: Number(clip.durationSec || 0), width: Number(clip.width || 0), height: Number(clip.height || 0), importOrder: Number.isFinite(Number(clip.importOrder)) ? Number(clip.importOrder) : index, file: null }))
    : state.videoName ? [{ id: uid(), name: state.videoName, size: 0, durationSec: Number(project.duration || 0), width: Number(project.width || 0), height: Number(project.height || 0), file: null }] : [];
  state.titleManuallyEdited = !isGeneratedProjectTitle(state.title) && (project.titleManuallyEdited === true || (project.titleManuallyEdited == null && state.title !== '未命名教程'));
  if (!state.titleManuallyEdited && state.videoClips.length) state.title = firstImportedVideoName(state.videoClips) || state.title;
  state.clipReorderId = '';
  renderVideoClipList();
  state.duration = Number(project.duration || 0); state.width = Number(project.width || 0); state.height = Number(project.height || 0);
  for (const still of [state.intro, state.outro]) if (still.url) URL.revokeObjectURL(still.url);
  state.intro = {
    file: null, url: '', name: String(project.intro?.name || ''), defaultImageApplied: project.intro?.defaultImageApplied === true,
    durationSec: clamp(project.intro?.durationSec ?? DEFAULT_INTRO_DURATION_SEC, .1, 60), text: String(project.intro?.text || '').slice(0, 80), textColorRanges: normalizeIntroTitleColorRanges(project.intro?.textColorRanges, String(project.intro?.text || '').slice(0, 80)), pointsText: '', sections: normalizeIntroSections(project.intro?.sections, project.intro?.pointsText, Math.max(46, Number(project.intro?.textY ?? state.introTextStyleDefault.textY) + 8), { ...state.introTextStyleDefault, pointsTextSize: project.intro?.pointsTextSize ?? state.introTextStyleDefault.pointsTextSize, pointsColor: project.intro?.pointsColor || state.introTextStyleDefault.pointsColor, pointsFontFamily: normalizeIntroContentFont(project.intro?.pointsFontFamily ?? state.introTextStyleDefault.pointsFontFamily, project.intro?.pointsFontVersion) }),
    textSize: clamp(project.intro?.textSize ?? state.introTextStyleDefault.textSize, 12, 160),
    textItalic: project.intro?.textItalic ?? state.introTextStyleDefault.textItalic,
    textBold: project.intro?.textBold ?? state.introTextStyleDefault.textBold,
    textColor: /^#[0-9a-fA-F]{6}$/.test(project.intro?.textColor || '') ? project.intro.textColor : state.introTextStyleDefault.textColor,
    textFontFamily: normalizeIntroFontFamily(project.intro?.textFontFamily ?? state.introTextStyleDefault.textFontFamily),
    textX: clamp(project.intro?.textX ?? state.introTextStyleDefault.textX, 10, 90), textY: clamp(project.intro?.textY ?? state.introTextStyleDefault.textY, 8, 92),
    pointsTextSize: clamp(project.intro?.pointsTextSize ?? state.introTextStyleDefault.pointsTextSize, 14, 80),
    pointsFontFamily: normalizeIntroContentFont(project.intro?.pointsFontFamily ?? state.introTextStyleDefault.pointsFontFamily, project.intro?.pointsFontVersion),
    pointsFontVersion: INTRO_CONTENT_FONT_VERSION,
    pointsColor: /^#[0-9a-fA-F]{6}$/.test(project.intro?.pointsColor || '') ? project.intro.pointsColor : state.introTextStyleDefault.pointsColor,
    pointsX: clamp(project.intro?.pointsX ?? state.introTextStyleDefault.pointsX, 10, 90),
    pointsY: clamp(project.intro?.pointsY ?? state.introTextStyleDefault.pointsY, 42, 88),
  };
  state.outro = { file: null, url: '', name: String(project.outro?.name || ''), durationSec: clamp(project.outro?.durationSec ?? 3, .1, 60), defaultImageApplied: project.outro?.defaultImageApplied === true };
  state.stillImagesExplicitlyApplied = project.stillImagesExplicitlyApplied === true;
  state.currentTime = clamp(project.currentTime ?? project.trimRanges?.[0]?.startSec ?? 0, 0, Math.max(0, state.duration - .02));
  state.previewMode = project.previewMode === 'intro' && state.intro.name ? 'intro' : project.previewMode === 'outro' && state.outro.name ? 'outro' : 'main';
  state.previewTime = clamp(project.previewTime ?? (introDuration() + mainOutputAtSource(state.currentTime)), 0, totalOutputDuration());
  state.outputPlaying = false; clearStillTimer();
  syncStillSettingsDialog();
  state.trimStartSec = clamp(project.trimStartSec ?? 0, 0, Math.max(0, state.duration - .1));
  state.trimEndSec = state.duration ? clamp(project.trimEndSec ?? state.duration, state.trimStartSec + .1, state.duration) : 0;
  state.trimRanges = state.duration ? normalizeTrimRanges(project.trimRanges, state.duration, state.trimStartSec, state.trimEndSec) : [];
  state.trimUndoStack = state.duration && Array.isArray(project.trimUndoStack)
    ? project.trimUndoStack.map(entry => ({ ranges: normalizeTrimRanges(entry?.ranges, state.duration), selectedRangeId: String(entry?.selectedRangeId || '') }))
    : [];
  state.selectedTrimRangeId = state.trimRanges[0]?.id || '';
  state.cardPosition = project.cardPosition === 'top' ? 'top' : 'bottom';
  const defaults = project.typographyDefaults || state.typographyDefaults;
  state.typographyDefaults = {
    fontFamily: String(defaults.fontFamily || DEFAULT_TYPOGRAPHY.fontFamily).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 80) || DEFAULT_TYPOGRAPHY.fontFamily,
    titleSize: clamp(defaults.titleSize ?? DEFAULT_TYPOGRAPHY.titleSize, 14, 40),
    descriptionSize: clamp(defaults.descriptionSize ?? DEFAULT_TYPOGRAPHY.descriptionSize, 10, 28),
  };
  try { localStorage.setItem(TYPOGRAPHY_KEY, JSON.stringify(state.typographyDefaults)); } catch {}
  state.manualGuide = String(project.manualGuide || ''); state.transcript = String(project.transcript || '');
  state.visualSteps = normalizeApiSteps(project.visualSteps || []);
  state.visualStepsSource = project.visualStepsSource || '';
  state.reviewNotes = project.reviewNotes || [];
  state.videoClickPoints = normalizeVideoClickPoints(project.videoClickPoints || [], state.duration);
  state.clickListPlaybackKey = '';
  state.videoTextNotes = normalizeVideoTextNotes(project.videoTextNotes || [], state.duration);
  state.selectedVideoTextId = state.videoTextNotes[0]?.id || '';
  state.steps = normalizeApiSteps(project.steps || []); attachVideoClickPointsToSteps(); state.activeStepId = state.steps[0]?.id || '';
  state.speedSegments = normalizeSpeedSegments(project.speedSegments || [], state.duration || Infinity);
  state.freezeFrames = normalizeFreezeFrames(project.freezeFrames || [], state.duration || Infinity);
  state.playedFreezeIds.clear();
  state.cardStyle = ['card', 'transparent', 'dark', 'compact'].includes(project.cardStyle) ? project.cardStyle : 'card';
  state.cardWidth = clamp(project.cardWidth ?? state.cardWidthDefault, 50, 100);
  state.cardOpacity = Number(project.version || 1) < 2 ? 100 : clamp(project.cardOpacity ?? 100, 50, 100);
  state.cardAccent = /^#[0-9a-fA-F]{6}$/.test(project.cardAccent || '') ? project.cardAccent : '#6254d8';
  const savedBackground = /^#[0-9a-fA-F]{6}$/.test(project.cardBackgroundColor || '') ? project.cardBackgroundColor.toLowerCase() : '#ffffff';
  state.cardBackgroundColor = LIGHTER_BACKGROUND_PRESETS.get(savedBackground) || savedBackground;
  state.highlightsEnabled = project.highlightsEnabled !== false;
  state.effectOne = {
    enabled: Boolean(project.effectOne?.enabled),
    handScale: clamp(project.effectOne?.handScale ?? 1.5, 1, 2.5),
    rippleColor: /^#[0-9a-fA-F]{6}$/.test(project.effectOne?.rippleColor || '') ? project.effectOne.rippleColor : '#87c7f0',
    rippleOpacity: clamp(project.effectOne?.rippleOpacity ?? 78, 30, 100),
  };
  state.effectTwo = {
    enabled: Boolean(project.effectTwo?.enabled),
    handScale: 2.25,
  };
  state.persistentHand = {
    enabled: Boolean(project.persistentHand?.enabled) && !state.effectTwo.enabled,
  };
  state.effectThree = {
    enabled: Boolean(project.effectThree?.enabled) && !state.effectTwo.enabled && !state.persistentHand.enabled,
    maskOpacity: clamp(project.effectThree?.maskOpacity ?? state.maskOpacityDefault, 10, 80),
    shape: project.effectThree?.shape === 'ellipse' ? 'ellipse' : 'rectangle',
    maskRadius: clamp(project.effectThree?.maskRadius ?? state.maskRadiusDefault, 0, 50),
  };
  state.effectOne.enabled = false;
  state.effectPointMode = false;
  state.keepSourceAudio = project.keepSourceAudio !== false;
  state.currentTime = clamp(project.currentTime ?? state.trimRanges[0]?.startSec ?? 0, 0, Math.max(0, state.duration - .02));
  state.previewTime = clamp(project.previewTime ?? (introDuration() + mainOutputAtSource(state.currentTime)), 0, totalOutputDuration());
  if (project.previewMode === 'intro' && state.intro.name) state.previewMode = 'intro';
  else if (project.previewMode === 'outro' && state.outro.name) state.previewMode = 'outro';
  else state.previewMode = 'main';
  renderAll(); renderVideoTrim(); updateVideoPlaybackRate(); renderVoiceSegments(); scheduleSave();
  void restoreCachedVideoClips(state.videoClips.map(clip => clip.id), restoreRevision);
  void restoreDefaultImagesForProject();
}

function setLeftWorkflowTab(tabName) {
  const activeTab = tabName === 'steps' ? 'steps' : 'video';
  const tabs = [
    { name: 'video', button: $('#left-tab-video'), panel: $('#left-panel-video') },
    { name: 'steps', button: $('#left-tab-steps'), panel: $('#left-panel-steps') },
  ];
  for (const tab of tabs) {
    const active = tab.name === activeTab;
    tab.button.classList.toggle('is-active', active);
    tab.button.setAttribute('aria-selected', String(active));
    tab.button.tabIndex = active ? 0 : -1;
    tab.panel.hidden = !active;
  }
}

function inspectorTabs() { return $$('.inspector-tab'); }

function saveInspectorTabOrder() {
  try { localStorage.setItem(INSPECTOR_TAB_ORDER_KEY, JSON.stringify(inspectorTabs().map(tab => tab.id))); }
  catch { toast('选项卡顺序无法保存到本机。', 'error'); }
}

function restoreInspectorTabOrder() {
  const tablist = $('.inspector-tabs');
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(INSPECTOR_TAB_ORDER_KEY) || '[]'); }
  catch {}
  if (!Array.isArray(saved)) return;
  const tabs = new Map(inspectorTabs().map(tab => [tab.id, tab]));
  const order = [...saved.filter(id => tabs.has(id)), ...[...tabs.keys()].filter(id => !saved.includes(id))];
  for (const id of order) tablist.append(tabs.get(id));
}

function moveInspectorTab(tab, direction) {
  const tabs = inspectorTabs(), index = tabs.indexOf(tab);
  const neighbor = tabs[index + direction];
  if (!neighbor) return;
  const tablist = tab.parentElement;
  if (direction < 0) tablist.insertBefore(tab, neighbor);
  else tablist.insertBefore(neighbor, tab);
  saveInspectorTabOrder();
}

function registerEvents() {
  restoreInspectorTabOrder();
  const projectDialog = $('#project-manager-dialog');
  const projectStatusMenu = $('#project-status-menu');
  $('#project-manager-open').addEventListener('click', () => {
    if (window.APP_CONFIG?.localLifecycleAuth) sessionStorage.removeItem(LOCAL_EDITOR_SESSION_KEY);
    setProjectLibrarySelectionMode(false);
    projectDialog.classList.add('is-launcher');
    renderProjectLibrary(); setProjectStatsVisible(true);
    if (!projectDialog.open) projectDialog.showModal();
  });
  $('#project-manager-close').addEventListener('click', () => projectDialog.close());
  projectDialog.addEventListener('cancel', event => {
    if (!projectDialog.classList.contains('is-launcher')) return;
    event.preventDefault();
  });
  projectDialog.addEventListener('click', event => {
    if (!projectStatusMenu.hidden && !event.target.closest('#project-status-menu')) projectStatusMenu.hidden = true;
  });
  projectDialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || projectStatusMenu.hidden) return;
    event.preventDefault(); event.stopPropagation(); projectStatusMenu.hidden = true;
  });
  $('#project-create').addEventListener('click', () => { void createProject(); });
  $('#project-manager-logout').addEventListener('click', () => { void logoutLocalVideoStudio(); });
  $('#project-stats-toggle').addEventListener('click', () => setProjectStatsVisible($('#project-stats-dashboard').hidden));
  $('#project-bulk-select-mode').addEventListener('change', event => setProjectLibrarySelectionMode(event.target.checked));
  $('#project-bulk-select-all').addEventListener('change', event => {
    const visible = [...$('#project-library-list').querySelectorAll('[data-project-select]:not(:disabled)')]
      .filter(input => !input.closest('[data-library-project]')?.hidden);
    for (const input of visible) {
      if (event.target.checked) selectedProjectLibraryIds.add(input.dataset.projectSelect);
      else selectedProjectLibraryIds.delete(input.dataset.projectSelect);
    }
    updateProjectBulkControls();
  });
  $('#project-bulk-copy').addEventListener('click', () => { void copySelectedProjects(); });
  $('#project-bulk-delete').addEventListener('click', () => { void deleteSelectedProjects(); });
  const projectStatsDashboard = $('#project-stats-dashboard');
  projectStatsDashboard.addEventListener('click', event => {
    if (event.target.closest('.project-stats-back')) {
      selectedProjectStatsMonth = null;
      selectedProjectStatsBar = null;
      renderProjectStats(readProjectIndex());
      return;
    }
    const monthBar = event.target.closest('[data-stat-month]');
    if (!monthBar) return;
    const [year, month] = monthBar.dataset.statMonth.split('-').map(Number);
    selectedProjectStatsMonth = { year, month };
    selectedProjectStatsBar = null;
    renderProjectStats(readProjectIndex());
    return;
  });
  projectStatsDashboard.addEventListener('click', event => {
    if (event.target.closest('[data-stat-month]')) return;
    const point = event.target.closest('[data-stat-point]');
    if (!point) return;
    selectedProjectStatsBar = point.dataset.statPoint;
    renderProjectStats(readProjectIndex());
  });
  projectStatsDashboard.addEventListener('keydown', event => {
    if (!['Enter', ' '].includes(event.key)) return;
    const monthBar = event.target.closest('[data-stat-month]');
    if (!monthBar) return;
    event.preventDefault();
    const [year, month] = monthBar.dataset.statMonth.split('-').map(Number);
    selectedProjectStatsMonth = { year, month };
    selectedProjectStatsBar = null;
    renderProjectStats(readProjectIndex());
  });
  $('#project-search').addEventListener('input', () => applyProjectLibraryFilters());
  $('#project-status-filter').addEventListener('change', () => applyProjectLibraryFilters());
  $('#project-time-toggle').addEventListener('change', event => {
    try { localStorage.setItem(PROJECT_LIBRARY_TIME_KEY, String(event.target.checked)); } catch {}
    applyProjectLibraryFilters();
  });
  $$('#project-manager-dialog [data-project-view]').forEach(button => button.addEventListener('click', () => {
    try { localStorage.setItem(PROJECT_LIBRARY_VIEW_KEY, button.dataset.projectView); } catch {}
    applyProjectLibraryFilters();
  }));
  $('#project-library-list').addEventListener('click', event => {
    if (event.target.closest('[data-project-select]')) return;
    const open = event.target.closest('[data-project-open]');
    if (open) { void switchProject(open.dataset.projectOpen); return; }
  });
  $('#project-library-list').addEventListener('change', event => {
    const checkbox = event.target.closest('[data-project-select]');
    if (!checkbox || checkbox.disabled) return;
    if (checkbox.checked) selectedProjectLibraryIds.add(checkbox.dataset.projectSelect);
    else selectedProjectLibraryIds.delete(checkbox.dataset.projectSelect);
    updateProjectBulkControls();
  });
  $('#project-library-list').addEventListener('contextmenu', event => {
    const card = event.target.closest('[data-library-project]');
    if (!card) return;
    const project = readProjectIndex().find(item => item.id === card.dataset.libraryProject);
    if (!project) return;
    event.preventDefault();
    projectStatusMenuProjectId = project.id;
    const status = normalizeProjectStatus(project.status);
    for (const button of projectStatusMenu.querySelectorAll('[data-project-status-choice]')) {
      const active = button.dataset.projectStatusChoice === status;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-checked', String(active));
    }
    projectStatusMenu.hidden = false;
    const bounds = projectStatusMenu.getBoundingClientRect();
    projectStatusMenu.style.left = `${Math.max(8, Math.min(event.clientX, window.innerWidth - bounds.width - 8))}px`;
    projectStatusMenu.style.top = `${Math.max(8, Math.min(event.clientY, window.innerHeight - bounds.height - 8))}px`;
  });
  projectStatusMenu.addEventListener('click', event => {
    const choice = event.target.closest('[data-project-status-choice]');
    if (!choice || !projectStatusMenuProjectId) return;
    const projects = readProjectIndex();
    const project = projects.find(item => item.id === projectStatusMenuProjectId);
    if (!project) return;
    const nextStatus = normalizeProjectStatus(choice.dataset.projectStatusChoice);
    if (project.status === nextStatus) {
      projectStatusMenu.hidden = true;
      projectStatusMenuProjectId = '';
      return;
    }
    project.status = nextStatus;
    project.updatedAt = Date.now();
    if (!writeProjectIndex(projects)) return;
    projectStatusMenu.hidden = true;
    projectStatusMenuProjectId = '';
    renderProjectLibrary();
    const statusLabel = PROJECT_STATUS_OPTIONS.find(([status]) => status === nextStatus)?.[1] || '待剪辑';
    toast(`项目已标记为“${statusLabel}”。`, 'success');
  });
  let videoPickerMode = 'append';
  $('#left-tab-video').addEventListener('click', () => setLeftWorkflowTab('video'));
  $('#left-tab-steps').addEventListener('click', () => setLeftWorkflowTab('steps'));
  $('.left-workflow-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const nextTab = event.key === 'Home' || event.key === 'ArrowLeft' ? 'video' : 'steps';
    setLeftWorkflowTab(nextTab);
    $(`#left-tab-${nextTab}`).focus();
  });
  const chooseVideo = (mode = (state.videoClips.length ? 'append' : 'replace')) => {
    videoPickerMode = mode;
    $('#video-file').click();
  };
  el.chooseVideo.addEventListener('click', event => { event.stopPropagation(); chooseVideo(); });
  el.emptyChooseVideo.addEventListener('click', event => { event.stopPropagation(); chooseVideo(); });
  el.fileDrop.addEventListener('click', event => {
    if (event.target.closest('button, input')) return;
    chooseVideo();
  });
  el.fileDrop.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      chooseVideo();
    }
  });
  el.fileDrop.addEventListener('dragover', event => { event.preventDefault(); el.fileDrop.classList.add('is-dragover'); });
  el.fileDrop.addEventListener('dragleave', () => el.fileDrop.classList.remove('is-dragover'));
  el.fileDrop.addEventListener('drop', event => { event.preventDefault(); el.fileDrop.classList.remove('is-dragover'); void importVideoFiles(event.dataTransfer.files, { append: state.videoClips.length > 0 }); });
  $('#video-file').addEventListener('change', () => {
    const files = [...($('#video-file').files || [])];
    $('#video-file').value = '';
    if (files.length) void importVideoFiles(files, { append: videoPickerMode === 'append' && state.videoClips.length > 0 });
    videoPickerMode = 'append';
  });
  $('#add-video-clips').addEventListener('click', () => $('#video-clips-file').click());
  $('#video-clips-file').addEventListener('change', () => {
    const files = [...($('#video-clips-file').files || [])];
    $('#video-clips-file').value = '';
    if (files.length) void importVideoFiles(files, { append: state.videoClips.length > 0 && state.videoClips.every(clip => clip.file) });
  });
  el.videoClipList.addEventListener('click', event => {
    const button = event.target.closest('[data-video-clip-up], [data-video-clip-down], [data-video-clip-delete]');
    if (!button || button.disabled) return;
    const id = button.dataset.videoClipUp || button.dataset.videoClipDown || button.dataset.videoClipDelete;
    const from = state.videoClips.findIndex(clip => clip.id === id);
    if (from < 0) return;
    if (button.dataset.videoClipDelete) {
      void updateVideoClipSequence(state.videoClips.filter(clip => clip.id !== id), '已删除视频片段。');
      return;
    }
    const to = from + (button.dataset.videoClipUp ? -1 : 1);
    if (to < 0 || to >= state.videoClips.length) return;
    const next = [...state.videoClips]; [next[from], next[to]] = [next[to], next[from]];
    void updateVideoClipSequence(next, '已调整视频片段顺序。');
  });
  el.videoClipList.addEventListener('dragstart', event => {
    const handle = event.target.closest('[data-video-clip-drag]');
    if (!handle || !state.videoClips.every(clip => clip.file)) return event.preventDefault();
    state.clipReorderId = handle.dataset.videoClipDrag;
    event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', state.clipReorderId);
    handle.closest('[data-video-clip-row]')?.classList.add('is-dragging');
  });
  el.videoClipList.addEventListener('dragover', event => {
    const row = event.target.closest('[data-video-clip-row]');
    if (!row || !state.clipReorderId) return;
    event.preventDefault(); row.classList.add('is-drop-target');
  });
  el.videoClipList.addEventListener('dragleave', event => event.target.closest('[data-video-clip-row]')?.classList.remove('is-drop-target'));
  el.videoClipList.addEventListener('drop', event => {
    event.preventDefault();
    const row = event.target.closest('[data-video-clip-row]');
    const from = state.videoClips.findIndex(clip => clip.id === state.clipReorderId);
    const to = state.videoClips.findIndex(clip => clip.id === row?.dataset.videoClipRow);
    if (from >= 0 && to >= 0 && from !== to) {
      const next = [...state.videoClips], [item] = next.splice(from, 1); next.splice(to, 0, item);
      void updateVideoClipSequence(next, '已调整视频片段顺序。');
    }
    state.clipReorderId = '';
    $$('.video-clip-row').forEach(item => item.classList.remove('is-dragging', 'is-drop-target'));
  });
  el.videoClipList.addEventListener('dragend', () => {
    state.clipReorderId = '';
    $$('.video-clip-row').forEach(item => item.classList.remove('is-dragging', 'is-drop-target'));
  });
  $('#still-apply').addEventListener('click', () => { void applySelectedDefaultStillImages(); });
  $('#still-remove').addEventListener('click', removeAppliedStillImages);
  $('#still-settings-open').addEventListener('click', () => { syncStillSettingsDialog(); $('#still-settings-dialog').showModal(); });
  $('#still-settings-close').addEventListener('click', () => $('#still-settings-dialog').close());
  $('#still-settings-form').addEventListener('submit', event => { event.preventDefault(); $('#still-settings-dialog').close(); scheduleSave(); });
  bindStillDefaultImageEvents();
  for (const mode of ['intro', 'outro']) {
    const picker = $(`#${mode}-image-file`), drop = $(`#${mode}-image-drop`);
    drop.addEventListener('click', () => picker.click());
    picker.addEventListener('change', () => { const file = picker.files?.[0]; picker.value = ''; if (file) setStillImage(mode, file); });
    drop.addEventListener('dragover', event => { event.preventDefault(); drop.classList.add('is-dragover'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('is-dragover'));
    drop.addEventListener('drop', event => { event.preventDefault(); drop.classList.remove('is-dragover'); const file = [...event.dataTransfer.files].find(item => item.type.startsWith('image/')); if (file) setStillImage(mode, file); });
    $(`#${mode}-image-clear`).addEventListener('click', () => clearStillImage(mode));
    $(`#${mode}-duration`).addEventListener('change', event => updateStillDuration(mode, event.target.value));
  }
  $('#intro-text').addEventListener('input', event => {
    const nextText = event.target.value.slice(0, 80);
    state.intro.textColorRanges = updateIntroTitleColorRangesAfterEdit(state.intro.text, nextText, state.intro.textColorRanges);
    state.intro.text = nextText;
    if (state.previewMode === 'intro') renderStillPreview('intro', state.previewTime);
    scheduleSave();
  });
  $('#intro-title-apply-video-name').addEventListener('click', () => {
    if (!state.videoClips.length) return toast('请先导入视频，再应用视频标题。', 'warn');
    const title = firstImportedVideoName();
    if (!title) return toast('无法读取已导入的视频文件名。', 'warn');
    state.intro.text = title.slice(0, 80);
    state.intro.textColorRanges = [];
    $('#intro-text').value = state.intro.text;
    if (state.previewMode === 'intro') renderStillPreview('intro', state.previewTime);
    scheduleSave();
  });
  $('#intro-text-range-apply').addEventListener('click', () => {
    const editor = $('#intro-text'), start = editor.selectionStart, end = editor.selectionEnd;
    if (start == null || end == null || start === end) {
      $('#intro-text-range-hint').textContent = '先在标题文字中选中需要变色的文字。';
      editor.focus(); return;
    }
    const color = /^#[0-9a-fA-F]{6}$/.test($('#intro-text-range-color').value) ? $('#intro-text-range-color').value : '#2867d9';
    state.intro.textColorRanges = applyIntroTitleColorRange(state.intro.textColorRanges, start, end, color, state.intro.text);
    $('#intro-text-range-hint').textContent = `已将选中的 ${end - start} 个字符设为 ${color}。`;
    if (state.previewMode === 'intro') renderStillPreview('intro', state.previewTime);
    scheduleSave();
    editor.focus(); editor.setSelectionRange(start, end);
  });
  el.stillPreviewText.addEventListener('pointerdown', event => {
    if (state.previewMode !== 'intro' || !state.intro.text.trim()) return;
    const rect = el.stillPreview.getBoundingClientRect();
    state.introTitleDrag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: state.intro.textX, y: state.intro.textY, rect };
    el.stillPreviewText.classList.add('is-being-dragged');
    el.stillPreviewText.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  el.stillPreviewText.addEventListener('pointermove', event => {
    const drag = state.introTitleDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    state.intro.textX = clamp(drag.x + (event.clientX - drag.startX) / Math.max(1, drag.rect.width) * 100, 10, 90);
    state.intro.textY = clamp(drag.y + (event.clientY - drag.startY) / Math.max(1, drag.rect.height) * 100, 8, 92);
    $('#intro-text-x').value = String(Math.round(state.intro.textX)); $('#intro-text-x-label').textContent = `${Math.round(state.intro.textX)}%`;
    $('#intro-text-y').value = String(Math.round(state.intro.textY)); $('#intro-text-y-label').textContent = `${Math.round(state.intro.textY)}%`;
    styleIntroPreviewText();
  });
  const finishIntroTitleDrag = event => {
    const drag = state.introTitleDrag;
    if (!drag || (event?.pointerId != null && drag.pointerId !== event.pointerId)) return;
    el.stillPreviewText.classList.remove('is-being-dragged');
    state.introTitleDrag = null; scheduleSave();
  };
  el.stillPreviewText.addEventListener('pointerup', finishIntroTitleDrag);
  el.stillPreviewText.addEventListener('pointercancel', finishIntroTitleDrag);
  $('#intro-text-size').addEventListener('input', event => {
    state.intro.textSize = clamp(event.target.value, 12, 160);
    if (state.previewMode === 'intro') styleIntroPreviewText();
    scheduleSave();
  });
  $('#intro-text-style-default').addEventListener('click', () => {
    state.introTextStyleDefault = {
      ...state.introTextStyleDefault,
      textSize: clamp($('#intro-text-size').value, 12, 160),
      textFontFamily: normalizeIntroFontFamily($('#intro-text-font').value),
      textItalic: $('#intro-text-italic').checked,
      textBold: $('#intro-text-bold').checked,
      textColor: /^#[0-9a-fA-F]{6}$/.test($('#intro-text-color').value) ? $('#intro-text-color').value : '#5b4bb7',
      textX: clamp($('#intro-text-x').value, 10, 90),
      textY: clamp($('#intro-text-y').value, 8, 92),
    };
    try {
      localStorage.setItem(INTRO_TEXT_STYLE_DEFAULT_KEY, JSON.stringify(state.introTextStyleDefault));
      localStorage.setItem(INTRO_TEXT_SIZE_DEFAULT_KEY, String(state.introTextStyleDefault.textSize));
    } catch { toast('片头文字默认样式无法保存到本机。', 'error'); return; }
    syncStillSettingsDialog();
    toast('已将当前片头标题样式设为默认值。', 'success');
  });
  $('#intro-text-font').addEventListener('change', event => {
    state.intro.textFontFamily = normalizeIntroFontFamily(event.target.value);
    if (state.previewMode === 'intro') styleIntroPreviewText();
    scheduleSave();
  });
  $('#intro-text-italic').addEventListener('change', event => {
    state.intro.textItalic = event.target.checked;
    if (state.previewMode === 'intro') styleIntroPreviewText();
    scheduleSave();
  });
  $('#intro-text-bold').addEventListener('change', event => {
    state.intro.textBold = event.target.checked;
    if (state.previewMode === 'intro') styleIntroPreviewText();
    scheduleSave();
  });
  $('#intro-text-color').addEventListener('input', event => {
    state.intro.textColor = /^#[0-9a-fA-F]{6}$/.test(event.target.value) ? event.target.value : '#5b4bb7';
    if (state.previewMode === 'intro') styleIntroPreviewText();
    scheduleSave();
  });
  $('#intro-text-color-save-default').addEventListener('click', () => {
    const color = /^#[0-9a-fA-F]{6}$/.test(state.intro.textColor || '') ? state.intro.textColor : '#5b4bb7';
    state.introTextStyleDefault = { ...state.introTextStyleDefault, textColor: color };
    try { localStorage.setItem(INTRO_TEXT_STYLE_DEFAULT_KEY, JSON.stringify(state.introTextStyleDefault)); }
    catch { toast('标题默认颜色无法保存到本机。', 'error'); return; }
    toast('已将当前标题颜色设为新项目默认颜色。', 'success');
  });
  $('#intro-text-x-default').addEventListener('click', () => {
    const textX = clamp($('#intro-text-x').value, 10, 90);
    state.introTextStyleDefault = { ...state.introTextStyleDefault, textX };
    try { localStorage.setItem(INTRO_TEXT_STYLE_DEFAULT_KEY, JSON.stringify(state.introTextStyleDefault)); }
    catch { toast('标题水平位置默认值无法保存到本机。', 'error'); return; }
    toast(`已将标题水平位置 ${textX}% 设为默认值。`, 'success');
  });
  $('#intro-text-y-default').addEventListener('click', () => {
    const textY = clamp($('#intro-text-y').value, 8, 92);
    state.introTextStyleDefault = { ...state.introTextStyleDefault, textY };
    try { localStorage.setItem(INTRO_TEXT_STYLE_DEFAULT_KEY, JSON.stringify(state.introTextStyleDefault)); }
    catch { toast('标题垂直位置默认值无法保存到本机。', 'error'); return; }
    toast(`已将标题垂直位置 ${textY}% 设为默认值。`, 'success');
  });
  $('#intro-section-add-actions').addEventListener('click', event => {
    const button = event.target.closest('[data-add-intro-section]');
    if (!button || state.intro.sections.length >= 12) return;
    state.intro.sections.push(createIntroSection(button.dataset.addIntroSection));
    renderIntroSectionEditor(); refreshIntroContent();
  });
  $('#intro-section-list').addEventListener('input', event => {
    if (event.target.dataset.introFlowStyle) { updateIntroFlowStyleControl(event.target); return; }
    if (event.target.dataset.introFlowLayout) { updateIntroFlowLayoutControl(event.target); return; }
    const stepGapId = event.target.dataset.introFlowStepGap;
    if (stepGapId) {
      const section = state.intro.sections.find(item => item.type === 'flow' && item.steps.some(step => step.id === stepGapId));
      const step = section?.steps.find(item => item.id === stepGapId);
      if (!step) return;
      step.textGap = event.target.value === '' ? null : clamp(event.target.value, 0, 200);
      updateIntroCardPreview(stepGapId); scheduleSave(); return;
    }
    const cardId = event.target.dataset.introCardId;
    const cardField = event.target.dataset.introCardField;
    if (cardId && cardField) {
      if (event.target.value === '') return;
      const model = findIntroCardLayout(cardId);
      if (!model) return;
      const value = cardField === 'color' ? event.target.value : Number(event.target.value);
      if (['x', 'y', 'width', 'height'].includes(cardField)) {
        const layout = model.layout;
        if (cardField === 'x') layout.x = clamp(value, 0, 100 - layout.width);
        else if (cardField === 'y') layout.y = clamp(value, 0, 100 - layout.height);
        else if (cardField === 'width') layout.width = clamp(value, 5, 100 - layout.x);
        else layout.height = clamp(value, 3, 100 - layout.y);
      } else if (cardField === 'fontSize') model.style.fontSize = clamp(value, 12, 80);
      else if (cardField === 'color' && /^#[0-9a-fA-F]{6}$/.test(value)) model.style.color = value;
      updateIntroCardPreview(cardId); scheduleSave(); return;
    }
    const headingId = event.target.dataset.introSectionHeading;
    if (headingId) {
      const section = state.intro.sections.find(item => item.id === headingId);
      if (section) section.heading = event.target.value.slice(0, 24);
      refreshIntroContent(); return;
    }
    const sectionId = event.target.dataset.introSectionBody;
    if (sectionId) {
      const section = state.intro.sections.find(item => item.id === sectionId);
      if (section) section.body = event.target.value.slice(0, 1600);
      refreshIntroContent(); return;
    }
    const field = event.target.dataset.introFlowField;
    if (!field) return;
    const section = state.intro.sections.find(item => item.id === event.target.dataset.introSectionId);
    const step = section?.steps.find(item => item.id === event.target.dataset.introStepId);
    if (step) step[field] = event.target.value.slice(0, field === 'title' ? 80 : 240);
    refreshIntroContent();
  });
  $('#intro-section-list').addEventListener('change', event => {
    if (event.target.dataset.introFlowLayout === 'textAlign') updateIntroFlowLayoutControl(event.target);
    if (event.target.dataset.introFlowStyle === 'fontFamily') updateIntroFlowStyleControl(event.target);
  });
  $('#intro-section-list').addEventListener('change', event => {
    const backgroundSectionId = event.target.dataset.introSectionShowBackground;
    if (backgroundSectionId) {
      const section = state.intro.sections.find(item => item.id === backgroundSectionId);
      if (section) section.showBackground = event.target.checked;
      refreshIntroContent();
      return;
    }
    const sectionId = event.target.dataset.introSectionShowHeading;
    if (sectionId) {
      const section = state.intro.sections.find(item => item.id === sectionId);
      if (section) section.showHeading = event.target.checked;
      refreshIntroContent();
      return;
    }
    const indentSectionId = event.target.dataset.introSectionIndent;
    if (indentSectionId) {
      const section = state.intro.sections.find(item => item.id === indentSectionId && item.type === 'scene');
      if (section) section.indentStart = event.target.checked;
      refreshIntroContent();
      return;
    }
    const dividerSectionId = event.target.dataset.introSectionShowDivider;
    if (!dividerSectionId) return;
    const section = state.intro.sections.find(item => item.id === dividerSectionId && item.type === 'reminder');
    if (section) section.showDivider = event.target.checked;
    refreshIntroContent();
  });
  $('#intro-section-list').addEventListener('click', event => {
    const centerFlow = event.target.closest('[data-intro-flow-center]');
    if (centerFlow) {
      const section = state.intro.sections.find(item => item.id === centerFlow.dataset.introFlowCenter && item.type === 'flow');
      if (!section) return;
      section.flowLayoutSettings.x = clamp((100 - section.flowLayoutSettings.width) / 2, 0, 95);
      for (const step of section.steps) {
        step.layout.x = clamp((100 - step.layout.width) / 2, 0, 100 - step.layout.width);
        const input = $(`#intro-card-${CSS.escape(step.id)}-x`);
        if (input) input.value = String(Math.round(step.layout.x));
        updateIntroCardPreview(step.id);
      }
      const sharedInput = $(`#intro-flow-${CSS.escape(section.id)}-x`);
      if (sharedInput) sharedInput.value = String(Math.round(section.flowLayoutSettings.x));
      scheduleSave();
      return;
    }
    const saveReminderFlagDefault = event.target.closest('[data-intro-section-flag-default]');
    if (saveReminderFlagDefault) {
      const section = state.intro.sections.find(item => item.id === saveReminderFlagDefault.dataset.introSectionId && item.type === 'reminder');
      const field = saveReminderFlagDefault.dataset.introSectionFlagDefault;
      if (!section || !['showBackground', 'showHeading', 'showDivider'].includes(field)) return;
      state.introTextStyleDefault = {
        ...state.introTextStyleDefault,
        reminderCardFieldDefaults: { ...state.introTextStyleDefault.reminderCardFieldDefaults, [field]: section[field] },
      };
      try { localStorage.setItem(INTRO_TEXT_STYLE_DEFAULT_KEY, JSON.stringify(state.introTextStyleDefault)); }
      catch { toast('该关键提醒默认选项无法保存到本机。', 'error'); return; }
      const labels = { showBackground: '背景框', showHeading: '封面名称', showDivider: '上方分割线' };
      toast(`已将关键提醒${labels[field]}选项设为新模块默认值。`, 'success');
      return;
    }
    const saveFlowFieldDefault = event.target.closest('[data-intro-flow-field-default]');
    if (saveFlowFieldDefault) {
      const section = state.intro.sections.find(item => item.id === saveFlowFieldDefault.dataset.introSectionId && item.type === 'flow');
      const field = saveFlowFieldDefault.dataset.introFlowFieldDefault;
      if (!section || !['fontSize', 'fontFamily', 'color', 'x', 'firstY', 'cardGap', 'width', 'height', 'textGap', 'textAlign'].includes(field)) return;
      const value = ['fontSize', 'fontFamily', 'color'].includes(field) ? section.style[field]
        : ['x', 'firstY', 'cardGap', 'width', 'height'].includes(field) ? section.flowLayoutSettings[field]
          : field === 'textGap' ? section.textGap : section.textAlign;
      const currentTemplate = state.introTextStyleDefault.flowCardTemplate || {
        style: { fontSize: state.introTextStyleDefault.pointsTextSize, fontFamily: state.introTextStyleDefault.pointsFontFamily, color: state.introTextStyleDefault.pointsColor },
        textGap: 12, textAlign: 'left', layoutSettings: { x: 22, firstY: 36, cardGap: 9, width: 50, height: 5 },
        stepCount: 1, stepLayouts: [], stepTextGaps: [],
        fieldDefaults: {
          fontSize: state.introTextStyleDefault.pointsTextSize, fontFamily: state.introTextStyleDefault.pointsFontFamily, color: state.introTextStyleDefault.pointsColor,
          x: 22, firstY: 36, cardGap: 9, width: 50, height: 5, textGap: 12, textAlign: 'left',
        },
      };
      state.introTextStyleDefault = {
        ...state.introTextStyleDefault,
        flowCardTemplate: { ...currentTemplate, fieldDefaults: { ...currentTemplate.fieldDefaults, [field]: value } },
      };
      try { localStorage.setItem(INTRO_TEXT_STYLE_DEFAULT_KEY, JSON.stringify(state.introTextStyleDefault)); }
      catch { toast('该流程设置默认值无法保存到本机。', 'error'); return; }
      const labels = { fontSize: '字号', fontFamily: '字体', color: '内容颜色', x: '水平位置', firstY: '首张卡片垂直位置', cardGap: '每张卡片间距', width: '宽度', height: '高度', textGap: '统一文字间距', textAlign: '文字对齐' };
      toast(`已将流程步骤${labels[field]}设为新模块默认值。`, 'success');
      return;
    }
    const saveSceneFieldDefault = event.target.closest('[data-intro-card-default]');
    if (saveSceneFieldDefault) {
      const model = findIntroCardLayout(saveSceneFieldDefault.dataset.introCardDefaultId);
      const type = saveSceneFieldDefault.dataset.introCardDefaultType;
      const section = state.intro.sections.find(item => item.id === saveSceneFieldDefault.dataset.introCardDefaultId && item.type === type && ['scene', 'reminder'].includes(type));
      const field = saveSceneFieldDefault.dataset.introCardDefault;
      if (!model || !section || !['x', 'y', 'width', 'height', 'fontSize', 'fontFamily', 'color'].includes(field)) return;
      const value = field in model.layout ? model.layout[field] : model.style[field];
      const defaultsKey = `${type}CardFieldDefaults`;
      state.introTextStyleDefault = {
        ...state.introTextStyleDefault,
        [defaultsKey]: { ...state.introTextStyleDefault[defaultsKey], [field]: value },
      };
      try { localStorage.setItem(INTRO_TEXT_STYLE_DEFAULT_KEY, JSON.stringify(state.introTextStyleDefault)); }
      catch { toast('该项默认值无法保存到本机。', 'error'); return; }
      toast(`已将${type === 'scene' ? '功能场景' : '关键提醒'}${({ x: '水平位置', y: '垂直位置', width: '宽度', height: '高度', fontSize: '字号', fontFamily: '字体', color: '字体颜色' })[field]}设为新模块默认值。`, 'success');
      return;
    }
    const removeSection = event.target.closest('[data-intro-section-remove]');
    if (removeSection) {
      state.intro.sections = state.intro.sections.filter(section => section.id !== removeSection.dataset.introSectionRemove);
      renderIntroSectionEditor(); refreshIntroContent(); return;
    }
    const addStep = event.target.closest('[data-intro-flow-add]');
    if (addStep) {
      const section = state.intro.sections.find(item => item.id === addStep.dataset.introFlowAdd);
      if (section && section.steps.length < 8) {
        const index = section.steps.length;
        const template = state.introTextStyleDefault.flowCardTemplate;
        const layout = section.flowLayoutSettings;
        section.steps.push({
          id: uid(), title: '', detail: '', textGap: template?.stepTextGaps?.[index] ?? null,
          layout: normalizeIntroCardLayout(null, { x: layout.x, y: layout.firstY + index * (layout.height + layout.cardGap), width: layout.width, height: layout.height }),
          style: normalizeIntroCardStyle(section.style, { pointsTextSize: state.intro.pointsTextSize, pointsColor: state.intro.pointsColor, pointsFontFamily: state.intro.pointsFontFamily }),
        });
      }
      renderIntroSectionEditor(); refreshIntroContent(); return;
    }
    const removeStep = event.target.closest('[data-intro-flow-remove]');
    if (removeStep) {
      const section = state.intro.sections.find(item => item.id === removeStep.dataset.introFlowRemove);
      if (section) section.steps = section.steps.filter(step => step.id !== removeStep.dataset.introStepId);
      renderIntroSectionEditor(); refreshIntroContent();
    }
  });
  el.stillPreviewSections.addEventListener('pointerdown', event => {
    const card = event.target.closest('[data-intro-layout-id]');
    if (!card || !state.intro.name || state.previewMode !== 'intro') return;
    const model = findIntroCardLayout(card.dataset.introLayoutId);
    if (!model) return;
    const rect = el.stillPreviewSections.getBoundingClientRect();
    state.introCardDrag = {
      id: card.dataset.introLayoutId, pointerId: event.pointerId,
      resize: Boolean(event.target.closest('[data-intro-resize]')),
      startX: event.clientX, startY: event.clientY, rect,
      layout: { ...model.layout }, card,
    };
    card.classList.add('is-being-dragged');
    card.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  el.stillPreviewSections.addEventListener('pointermove', event => {
    const drag = state.introCardDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const model = findIntroCardLayout(drag.id);
    if (!model) return;
    const dx = (event.clientX - drag.startX) / Math.max(1, drag.rect.width) * 100;
    const dy = (event.clientY - drag.startY) / Math.max(1, drag.rect.height) * 100;
    const layout = model.layout, origin = drag.layout;
    if (drag.resize) {
      layout.width = clamp(origin.width + dx, 5, 100 - origin.x);
      layout.height = clamp(origin.height + dy, 3, 100 - origin.y);
      if (model.section?.type === 'flow' && model.step) {
        const commonWidth = Math.min(layout.width, ...model.section.steps.map(step => 100 - step.layout.x));
        model.section.flowLayoutSettings.width = commonWidth;
        const sharedWidthInput = $(`#intro-flow-${CSS.escape(model.section.id)}-width`);
        if (sharedWidthInput) sharedWidthInput.value = String(Math.round(commonWidth));
        model.section.steps.forEach(step => {
          step.layout.width = commonWidth;
          updateIntroCardPreview(step.id);
          const widthInput = $(`#intro-card-${CSS.escape(step.id)}-width`);
          if (widthInput) widthInput.value = String(Math.round(commonWidth));
        });
      }
    } else {
      layout.x = clamp(origin.x + dx, 0, 100 - origin.width);
      layout.y = clamp(origin.y + dy, 0, 100 - origin.height);
    }
    if (!(drag.resize && model.section?.type === 'flow' && model.step)) updateIntroCardPreview(drag.id);
    for (const input of $$('#intro-section-list [data-intro-card-id]')) {
      if (input.dataset.introCardId === drag.id && input.dataset.introCardField in layout) input.value = String(Math.round(layout[input.dataset.introCardField]));
    }
  });
  const finishIntroCardDrag = event => {
    const drag = state.introCardDrag;
    if (!drag || (event?.pointerId != null && drag.pointerId !== event.pointerId)) return;
    drag.card.classList.remove('is-being-dragged');
    state.introCardDrag = null; scheduleSave();
  };
  el.stillPreviewSections.addEventListener('pointerup', finishIntroCardDrag);
  el.stillPreviewSections.addEventListener('pointercancel', finishIntroCardDrag);
  for (const axis of ['x', 'y']) {
    $(`#intro-text-${axis}`).addEventListener('input', event => {
      state.intro[`text${axis.toUpperCase()}`] = Number(event.target.value);
      $(`#intro-text-${axis}-label`).textContent = `${event.target.value}%`;
      if (state.previewMode === 'intro') styleIntroPreviewText();
      scheduleSave();
    });
  }
  el.trimTrack.addEventListener('click', event => {
    const button = event.target.closest('[data-trim-id]');
    if (!button) return;
    const range = state.trimRanges.find(item => item.id === button.dataset.trimId);
    if (!range) return;
    state.selectedTrimRangeId = range.id;
    seekSourceTime(range.startSec);
    renderVideoTrim(); renderClipTimeline(); renderOverlay(); renderClickEffect();
  });
  el.trimRangeList.addEventListener('click', event => {
    const remove = event.target.closest('[data-trim-remove]');
    if (remove) { state.selectedTrimRangeId = remove.dataset.trimRemove; deleteSelectedTrimRange(); return; }
    const row = event.target.closest('[data-trim-row]');
    if (row && !event.target.matches('input')) { state.selectedTrimRangeId = row.dataset.trimRow; renderVideoTrim(); renderClipTimeline(); }
  });
  el.trimRangeList.addEventListener('change', event => {
    const input = event.target.closest('[data-trim-bound]');
    const row = input?.closest('[data-trim-row]');
    if (input && row) updateTrimBound(row.dataset.trimRow, input.dataset.trimBound, input.value);
  });
  $('#trim-split').addEventListener('click', splitTrimAtPlayhead);
  $('#trim-delete').addEventListener('click', deleteSelectedTrimRange);
  $('#trim-undo').addEventListener('click', undoTrimEdit);
  $('#trim-reset').addEventListener('click', resetVideoTrim);
  $('#clip-timeline-split').addEventListener('click', splitTrimAtPlayhead);
  $('#clip-timeline-delete').addEventListener('click', deleteSelectedTrimRange);
  el.clipTimelineTrack.addEventListener('pointerdown', beginClipTimelineDrag);
  el.clipTimelineTrack.addEventListener('pointermove', moveClipTimelineDrag);
  el.clipTimelineTrack.addEventListener('pointerup', finishClipTimelineDrag);
  el.clipTimelineTrack.addEventListener('pointercancel', finishClipTimelineDrag);
  el.clipTimelineTrack.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || !state.duration) return;
    event.preventDefault();
    const current = el.videoPlayer.currentTime || state.currentTime;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? state.duration - .02 : current + (event.key === 'ArrowLeft' ? -.5 : .5);
    seekSourceTime(nextRetainedFreezeTime(clamp(next, 0, state.duration - .02)));
  });
  window.addEventListener('pointermove', moveClipTimelineDrag);
  window.addEventListener('pointerup', finishClipTimelineDrag);
  window.addEventListener('pointercancel', finishClipTimelineDrag);
  el.projectTitle.addEventListener('input', () => { state.title = el.projectTitle.value; state.titleManuallyEdited = true; scheduleSave(); });
  el.manualGuide.addEventListener('input', () => { state.manualGuide = el.manualGuide.value; el.guideCount.textContent = `${state.manualGuide.length} 字`; updateActions(); scheduleSave(); });
  $('#import-guide').addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return toast('剪贴板里没有可粘贴的文字。', 'warn');
      state.manualGuide = text;
      el.manualGuide.value = text;
      el.guideCount.textContent = `${text.length} 字`;
      updateActions(); scheduleSave();
      el.manualGuide.focus();
      toast(`已粘贴 ${text.length} 字。`, 'success');
    } catch {
      toast('读取剪贴板失败，请检查浏览器的剪贴板访问权限。', 'warn');
    }
  });
  $('#copy-parsed-guide').addEventListener('click', async () => {
    const text = el.parsedGuideOutput?.value || '';
    if (!text) return toast('还没有视频解析结果。', 'warn');
    try { await navigator.clipboard.writeText(text); toast('步骤稿已复制。', 'success'); }
    catch { toast('浏览器不允许访问剪贴板，请手动复制。', 'warn'); }
  });
  $('#use-parsed-guide').addEventListener('click', () => {
    const text = el.parsedGuideOutput?.value || '';
    if (!text) return toast('还没有视频解析结果。', 'warn');
    state.manualGuide = text; el.manualGuide.value = text; el.guideCount.textContent = `${text.length} 字`; updateActions(); scheduleSave();
    toast('已填入“我的步骤稿”，可继续按步骤稿起草。', 'success');
  });
  $('#parse-guide').addEventListener('click', () => {
    const parsed = parseGuide(state.manualGuide);
    if (!parsed.length) return toast('先粘贴或导入步骤稿。', 'warn');
    const completeFourColumnGuide = parsed.every(step => step.title && step.summary && Number.isFinite(step.startSec) && Number.isFinite(step.endSec) && step.endSec > step.startSec);
    if (completeFourColumnGuide) {
      state.steps = distributeSteps(parsed); attachVideoClickPointsToSteps(); state.activeStepId = state.steps[0]?.id || '';
      renderAll(); scheduleSave(); statusText(el.analysisStatus, `已按完整四列步骤稿生成 ${state.steps.length} 步，可逐项调整。`, 'success');
      return;
    }
    mergeFinalSteps();
  });
  $('#analyze-video').addEventListener('click', apiAnalyze);
  $('#confirm-analysis').addEventListener('click', event => { event.preventDefault(); runAnalysis(); });
  $('#merge-steps').addEventListener('click', mergeFinalSteps);
  $('#add-final-step').addEventListener('click', () => {
    if (state.steps.length >= 40) return toast('步骤卡最多 40 步。', 'warn');
    addStep();
    toast('已添加步骤，可直接填写标题、卡片说明和时间。', 'success');
  });
  el.stepTitle.addEventListener('input', () => updateStep('title', el.stepTitle.value));
  el.stepSummary.addEventListener('input', () => updateStep('summary', el.stepSummary.value));
  el.stepStart.addEventListener('change', () => updateStep('startSec', el.stepStart.value));
  el.stepEnd.addEventListener('change', () => updateStep('endSec', el.stepEnd.value));
  el.stepFont.addEventListener('change', () => {
    if (el.stepFont.value === 'custom') { el.customFontWrap.hidden = false; el.customFont.focus(); }
    else updateTypography('fontFamily', el.stepFont.value);
  });
  el.customFont.addEventListener('input', () => updateTypography('fontFamily', el.customFont.value, el.customFont));
  el.titleSizeRange.addEventListener('input', () => updateTypography('titleSize', el.titleSizeRange.value));
  el.titleSize.addEventListener('input', () => updateTypography('titleSize', el.titleSize.value));
  el.descriptionSizeRange.addEventListener('input', () => updateTypography('descriptionSize', el.descriptionSizeRange.value));
  el.descriptionSize.addEventListener('input', () => updateTypography('descriptionSize', el.descriptionSize.value));
  $('#set-typography-default').addEventListener('click', saveTypographyDefaults);
  $('#reset-typography').addEventListener('click', resetTypography);
  $('#apply-default-font').addEventListener('click', applyDefaultFontToAllSteps);
  $('#reset-position').addEventListener('click', resetCardPosition);
  $('#keep-source-audio').addEventListener('change', () => { state.keepSourceAudio = $('#keep-source-audio').checked; scheduleSave(); });
  $('#step-delete').addEventListener('click', () => { const index = state.steps.findIndex(step => step.id === state.activeStepId); if (index < 0) return; state.stepAudioFiles.delete(state.activeStepId); state.stepAudioNames.delete(state.activeStepId); void deleteProjectAsset(state.projectId, 'step-audio', state.activeStepId).catch(() => {}); state.steps.splice(index, 1); state.activeStepId = state.steps[Math.min(index, state.steps.length - 1)]?.id || ''; renderAll(); scheduleSave(); });
  $('#step-up').addEventListener('click', () => moveStep(-1)); $('#step-down').addEventListener('click', () => moveStep(1));
  $('#voice-choice-list').addEventListener('click', event => {
    const choice = event.target.closest('[data-voice-choice]');
    if (!choice) return;
    const voice = state.voiceVoices.find(item => item.id === choice.dataset.voiceChoice);
    if (!voice) return;
    state.voiceId = voice.id; state.voiceEngine = voice.engine || 'macos';
    renderVoiceChoices(); renderVoiceSegments(); scheduleSave();
  });
  $('#voice-preview-sample').addEventListener('click', async () => {
    const voice = state.voiceVoices.find(item => item.id === state.voiceId);
    if (!voice || state.voiceGenerating) return;
    const button = $('#voice-preview-sample'); button.disabled = true; state.voiceGenerating = true; renderVoiceSegments();
    try {
      el.videoPlayer.pause();
      const response = await requestApi('/api/tts/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: '你好，这是一段音色试听。', voiceId: voice.id, engine: voice.engine || state.voiceEngine }) });
      const player = $('#voice-sample-audio');
      if (state.voiceSampleUrl) URL.revokeObjectURL(state.voiceSampleUrl);
      state.voiceSampleUrl = URL.createObjectURL(await response.blob());
      player.src = state.voiceSampleUrl; player.hidden = false; player.load();
      player.play().catch(() => toast('试听音频已准备好，请点击播放器上的播放键。', 'warn'));
    } catch (error) { $('#voice-generation-status').textContent = error.message || '音色试听失败。'; }
    finally { state.voiceGenerating = false; button.disabled = !state.voiceVoices.length; renderVoiceSegments(); }
  });
  $('#voice-apply-all').addEventListener('click', () => {
    state.voiceSegments = state.voiceSegments.map(segment => ({ ...segment, voiceId: state.voiceId, engine: state.voiceEngine }));
    renderVoiceSegments(); scheduleSave();
    $('#voice-generation-status').textContent = '已将所选音色应用到全部文字；重新生成后音频会使用新音色。';
  });
  $('#voice-add-segment').addEventListener('click', addVoiceSegment);
  $('#voice-timeline-toggle').addEventListener('click', () => setVoiceTimelineOpen(!state.voiceTimelineOpen));
  $('#voice-timeline-hide').addEventListener('click', () => setVoiceTimelineOpen(false));
  $('#voice-generate-all').addEventListener('click', () => { void generateAllVoiceSegments(); });
  $('#voice-segment-list').addEventListener('input', event => {
    const field = event.target.closest('[data-voice-text]');
    if (!field) return;
    const segment = getVoiceSegment(field.dataset.voiceText);
    if (!segment) return;
    state.selectedVoiceSegmentId = segment.id; segment.text = field.value.slice(0, 1200);
    const generate = field.closest('[data-voice-card]')?.querySelector('[data-voice-generate]');
    if (generate) generate.disabled = !segment.text.trim() || state.voiceGenerating || !state.voiceVoices.length;
    const fresh = voiceSegmentIsCurrent(segment);
    const status = field.closest('[data-voice-card]')?.querySelector('.voice-segment-status');
    const preview = field.closest('[data-voice-card]')?.querySelector('[data-voice-preview]');
    if (status && state.voiceSegmentFiles.has(segment.id)) {
      status.textContent = Number(segment.audioDurationSec) < .1 ? '音频时长异常，请重新生成' : fresh ? `${segment.audioVoiceName || state.voiceVoices.find(voice => voice.id === segment.audioVoiceId)?.name || '已生成'} · ${timeText(segment.audioDurationSec)} · 已生成` : '文字已改动，请重新生成';
      status.title = status.textContent; status.classList.toggle('is-ready', fresh);
    }
    if (preview) preview.disabled = !fresh;
    renderVoiceTimeline(); scheduleSave();
  });
  $('#voice-segment-list').addEventListener('change', event => {
    const textStart = event.target.closest('[data-voice-text-start]');
    const audioStart = event.target.closest('[data-voice-audio-start]');
    const field = textStart || audioStart;
    if (!field) return;
    const segment = getVoiceSegment(field.dataset.voiceTextStart || field.dataset.voiceAudioStart);
    if (!segment) return;
    const key = textStart ? 'textStartSec' : 'audioStartSec';
    segment[key] = clamp(field.value, 0, Math.max(0, state.duration - (key === 'audioStartSec' ? segment.audioDurationSec : 0)));
    field.value = segment[key].toFixed(1); renderVoiceTimeline(); scheduleSave();
  });
  $('#voice-segment-list').addEventListener('click', event => {
    const generate = event.target.closest('[data-voice-generate]');
    if (generate) { void generateVoiceSegmentById(generate.dataset.voiceGenerate); return; }
    const remove = event.target.closest('[data-voice-delete]');
    if (remove) {
      const id = remove.dataset.voiceDelete;
      const player = state.voicePreviewPlayers.get(id);
      if (player) { player.audio.pause(); player.audio.removeAttribute('src'); player.audio.load(); URL.revokeObjectURL(player.url); state.voicePreviewPlayers.delete(id); }
      const previewUrl = state.voiceSegmentPreviewUrls.get(id);
      if (previewUrl) { URL.revokeObjectURL(previewUrl.url); state.voiceSegmentPreviewUrls.delete(id); }
      state.voiceSegmentFiles.delete(id); state.voiceSegments = state.voiceSegments.filter(segment => segment.id !== id);
      void deleteProjectAsset(state.projectId, 'voice-segment', id).catch(() => {});
      state.selectedVoiceSegmentId = state.voiceSegments[0]?.id || '';
      renderVoiceSegments(); scheduleSave(); return;
    }
    const card = event.target.closest('[data-voice-card]');
    if (card && !event.target.closest('textarea, input, button, select, label, a')) {
      state.selectedVoiceSegmentId = card.dataset.voiceCard;
      renderVoiceSegments();
    }
  });
  el.voiceTimeline.addEventListener('pointerdown', beginVoiceTrackDrag);
  el.voiceTimeline.addEventListener('click', event => {
    const clip = event.target.closest('[data-voice-track-clip]');
    if (clip) { state.selectedVoiceSegmentId = clip.dataset.voiceTrackClip; renderVoiceSegments(); }
  });
  window.addEventListener('pointermove', moveVoiceTrackDrag);
  window.addEventListener('pointerup', finishVoiceTrackDrag);
  window.addEventListener('pointercancel', finishVoiceTrackDrag);
  $('#project-reset').addEventListener('click', () => $('#reset-project-dialog').showModal());
  $('#reset-project-confirm').addEventListener('click', () => {
    $('#reset-project-dialog').close();
    resetProject();
  });
  $('#project-save').addEventListener('click', async () => {
    clearTimeout(saveTimer);
    if (!await queueProjectSnapshotSave(snapshot(), state.projectId)) return;
    try {
      await persistProjectAssets(state.projectId);
      toast('项目进度和素材已保存到本机浏览器。');
    } catch (error) { toast(error.message || '部分素材保存失败，请检查浏览器存储空间。', 'error'); }
  });
  $('#export-video').addEventListener('click', openExportNameDialog);
  $('#export-name-form').addEventListener('submit', event => {
    event.preventDefault();
    const name = $('#export-name-input').value.trim();
    $('#export-name-dialog').close();
    void exportVideo(name);
  });
  $('#export-name-cancel').addEventListener('click', () => $('#export-name-dialog').close());
  $('#export-name-close').addEventListener('click', () => $('#export-name-dialog').close());
  $('#export-history-open').addEventListener('click', renderExportHistory);
  $('#export-history-close').addEventListener('click', () => $('#export-history-dialog').close());
  $('#export-history-list').addEventListener('click', event => {
    const button = event.target.closest('[data-export-open-location]');
    if (!button) return;
    const record = readExportHistory().find(item => item.id === button.dataset.exportOpenLocation);
    if (record) void openExportHistoryLocation(record).catch(error => toast(error.message || '无法打开导出文件夹。', 'error'));
  });
  $('#record-clicks').addEventListener('click', () => { void toggleClickRecording(); });
  if (state.exportDirectory?.name) $('#choose-export-directory').textContent = `保存到：${state.exportDirectory.name}`;
  else void loadDefaultExportDirectory();
  $('#choose-export-directory').addEventListener('click', chooseExportDirectory);
  $('#cancel-export').addEventListener('click', cancelExport);
  $('#fullscreen-preview').addEventListener('click', togglePreviewFullscreen);
  $('#fullscreen-exit').addEventListener('click', exitPreviewFullscreen);
  el.stepOverlay.addEventListener('pointerdown', beginCardDrag);
  el.videoTextLayer.addEventListener('pointerdown', beginVideoTextDrag);
  el.videoTextLayer.addEventListener('click', event => {
    const item = event.target.closest('[data-video-text-id]');
    if (item && !state.videoTextDrag) selectVideoTextNote(item.dataset.videoTextId, false);
  });
  el.stage.addEventListener('pointerdown', beginMaskDrawing, true);
  el.stage.addEventListener('pointermove', moveMaskDrawing, true);
  el.stage.addEventListener('pointerup', finishMaskDrawing, true);
  el.stage.addEventListener('pointercancel', finishMaskDrawing, true);
  window.addEventListener('pointermove', moveCardDrag);
  window.addEventListener('pointerup', finishCardDrag);
  window.addEventListener('pointermove', moveVideoTextDrag);
  window.addEventListener('pointerup', finishVideoTextDrag);
  window.addEventListener('pointercancel', finishVideoTextDrag);
  window.addEventListener('pointerup', finishTimelineDrag);
  window.addEventListener('pointercancel', finishCardDrag);
  window.addEventListener('pointercancel', finishTimelineDrag);
  window.addEventListener('pointermove', moveTimelineDrag);
  el.clickEffectPreview.addEventListener('pointerdown', beginClickPointDrag);
  window.addEventListener('pointermove', moveClickPointDrag);
  window.addEventListener('pointerup', finishClickPointDrag);
  window.addEventListener('pointercancel', finishClickPointDrag);
  window.addEventListener('pointermove', moveMaskDrawing);
  window.addEventListener('pointerup', finishMaskDrawing);
  window.addEventListener('pointercancel', finishMaskDrawing);
  document.addEventListener('fullscreenchange', () => requestAnimationFrame(() => requestAnimationFrame(() => { positionStillPreview(); syncIntroTextPreviewScale(); renderOverlay(); renderAnnotations(); renderClickEffect(); renderVideoTextNotes(); })));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && el.stage.classList.contains('is-preview-fullscreen')) exitPreviewFullscreen(); });
  window.addEventListener('resize', () => { positionStillPreview(); syncIntroTextPreviewScale(); renderOverlay(); renderAnnotations(); renderClickEffect(); renderVideoTextLayer(); renderClipTimeline(); alignProjectHeadingToPreview(); });
  el.playToggle.addEventListener('click', () => { void toggleVideoPlayback(); });
  el.fullscreenPlayToggle.addEventListener('click', () => { void toggleVideoPlayback(); });
  $('#play-from-start').addEventListener('click', playFromBeginning);
  el.videoPlayer.addEventListener('play', () => {
    state.outputPlaying = true; setOutputPlaying(true);
    syncClickPointPlaybackList();
    syncVoiceTrackPlayback();
    if (state.clickRecording) { renderClickEffect(); updateActions(); }
  });
  el.videoPlayer.addEventListener('pause', () => {
    syncVoiceTrackPlayback();
    if (state.previewMode === 'main' && !state.activeFreezePlayback) state.outputPlaying = false;
    if (!state.outputPlaying) setOutputPlaying(false);
    syncClickPointPlaybackList();
    if (state.clickRecording) { renderClickEffect(); updateActions(); }
  });
  el.videoPlayer.addEventListener('ended', () => {
    const wasRecording = state.clickRecording;
    if (state.clickRecording) finishClickRecording(false);
    const mainEnd = introDuration() + mainOutputDuration();
    state.previewTime = mainEnd;
    if (state.outro.name && !wasRecording) {
      renderStillPreview('outro', mainEnd); startStillPlayback('outro');
    } else { state.outputPlaying = false; setOutputPlaying(false); updateTransportReadout(); }
  });
  el.videoPlayer.addEventListener('timeupdate', () => {
    const playbackTime = el.videoPlayer.currentTime || 0;
    if (!el.videoPlayer.paused) {
      const crossedFreeze = state.freezeFrames.find(frame => !state.playedFreezeIds.has(frame.id)
        && state.lastPlaybackSourceTime <= frame.time + .005 && playbackTime >= frame.time
        && trimRangeAt(frame.time));
      if (crossedFreeze) {
        state.playedFreezeIds.add(crossedFreeze.id);
        startFreezePlayback(crossedFreeze);
        return;
      }
    }
    state.currentTime = playbackTime;
    if (!el.videoPlayer.paused) state.lastPlaybackSourceTime = playbackTime;
    if (!el.videoPlayer.paused) {
      const range = trimRangeAt(state.currentTime);
      if (!range) {
        const nextRange = state.trimRanges.find(item => item.startSec > state.currentTime);
        if (nextRange) { el.videoPlayer.currentTime = nextRange.startSec; state.currentTime = nextRange.startSec; }
        else {
          const lastEnd = state.trimRanges.at(-1)?.endSec ?? state.duration;
          const wasRecording = state.clickRecording;
          el.videoPlayer.pause(); state.currentTime = lastEnd;
          if (state.clickRecording) finishClickRecording(false);
          state.previewTime = introDuration() + mainOutputDuration();
          if (state.outro.name && !wasRecording) { renderStillPreview('outro', state.previewTime); startStillPlayback('outro'); }
        }
      } else if (state.currentTime >= range.endSec - .02) {
        const rangeIndex = state.trimRanges.indexOf(range), nextRange = state.trimRanges[rangeIndex + 1];
        if (nextRange) { el.videoPlayer.currentTime = nextRange.startSec; state.currentTime = nextRange.startSec; }
        else {
          const wasRecording = state.clickRecording;
          el.videoPlayer.pause(); state.currentTime = range.endSec;
          if (state.clickRecording) finishClickRecording(false);
          state.previewTime = introDuration() + mainOutputDuration();
          if (state.outro.name && !wasRecording) { renderStillPreview('outro', state.previewTime); startStillPlayback('outro'); }
        }
      }
    }
    if (state.previewMode === 'main' && !state.activeFreezePlayback && !isPreviewFreezeSeek(state.currentTime)) state.previewTime = introDuration() + mainOutputAtSource(state.currentTime);
    updateTransportReadout();
    updateVideoPlaybackRate();
    const playhead = el.trimTrack.querySelector('.trim-track-playhead');
    if (playhead && state.duration) playhead.style.left = `${clamp(state.currentTime / state.duration * 100, 0, 100)}%`;
    updateClipTimelinePlayhead();
    $('#trim-split').disabled = !state.trimRanges.some(range => state.currentTime > range.startSec + .1 && state.currentTime < range.endSec - .1);
    syncClickPointPlaybackList();
    renderOverlay(); renderAnnotations(); renderClickEffect(); renderVideoTextVisibility(); const active = activeStepAt(); $$('.timeline-segment').forEach(segment => segment.classList.toggle('active', segment.dataset.stepId === active?.id));
    renderVoicePlayheads(); syncVoiceTrackPlayback();
  });
  el.videoPlayer.addEventListener('seeked', () => {
    state.currentTime = el.videoPlayer.currentTime || 0;
    if (!state.activeFreezePlayback && state.previewMode === 'main' && !isPreviewFreezeSeek(state.currentTime)) state.previewTime = introDuration() + mainOutputAtSource(state.currentTime);
    updateTransportReadout();
    syncClickPointPlaybackList();
    renderVideoTrim(); updateClipTimelinePlayhead(); renderOverlay(); renderAnnotations(); renderClickEffect(); renderVideoTextVisibility();
    renderVoicePlayheads(); syncVoiceTrackPlayback();
  });
  el.stage.addEventListener('click', captureClickPoint, true);
  el.effectTwoApply.addEventListener('click', applyEffectTwo);
  el.persistentEffectApply.addEventListener('click', applyClickEffect);
  el.effectThreeApply.addEventListener('click', applyEffectThree);
  $('#effect-three-opacity').addEventListener('input', () => {
    state.effectThree.maskOpacity = Number($('#effect-three-opacity').value);
    renderClickEffect(); scheduleSave();
  });
  $('#mask-opacity-reset').addEventListener('click', () => {
    state.effectThree.maskOpacity = state.maskOpacityDefault;
    renderClickEffect(); scheduleSave(); saveProjectImmediately();
  });
  $('#mask-opacity-set-default').addEventListener('click', () => {
    state.maskOpacityDefault = clamp(state.effectThree.maskOpacity, 10, 80);
    try { localStorage.setItem(MASK_OPACITY_DEFAULT_KEY, String(state.maskOpacityDefault)); }
    catch { return toast('无法保存默认遮罩强度。', 'error'); }
    renderClickEffect(); toast(`已将 ${state.maskOpacityDefault}% 设为新项目的默认遮罩强度。`);
  });
  $('#effect-three-radius').addEventListener('input', () => {
    state.effectThree.maskRadius = Number($('#effect-three-radius').value);
    renderClickEffect(); scheduleSave();
  });
  $('#mask-radius-reset').addEventListener('click', () => {
    state.effectThree.maskRadius = state.maskRadiusDefault;
    renderClickEffect(); scheduleSave(); saveProjectImmediately();
  });
  $('#mask-radius-set-default').addEventListener('click', () => {
    state.maskRadiusDefault = clamp(state.effectThree.maskRadius, 0, 50);
    try { localStorage.setItem(MASK_RADIUS_DEFAULT_KEY, String(state.maskRadiusDefault)); }
    catch { return toast('无法保存默认圆角半径。', 'error'); }
    renderClickEffect(); toast(`已将 ${state.maskRadiusDefault}% 设为新项目的默认圆角半径。`);
  });
  $$('[data-mask-shape]').forEach(button => button.addEventListener('click', () => {
    state.effectThree.shape = button.dataset.maskShape === 'ellipse' ? 'ellipse' : 'rectangle';
    const marker = allClickPoints().find(point => point.id === state.maskDrawTargetId) || allClickPoints().find(point => point.id === state.selectedClickPointId);
    if (marker?.maskRegion) marker.maskRegion.shape = state.effectThree.shape;
    renderClickEffect(); scheduleSave();
  }));
  $('#mask-redraw').addEventListener('click', () => {
    const point = allClickPoints().find(item => item.id === state.selectedClickPointId);
    if (!point) return;
    el.videoPlayer.pause(); seekSourceTime(point.time);
    state.effectPointMode = false;
    state.maskDrawTargetId = point.id; state.maskDrawMode = true; state.clickRecordingPausedForMask = false;
    state.effectThreePendingAddId = '';
    renderClickEffect();
  });
  $('#continue-click-recording').addEventListener('click', () => { void continueClickRecording(); });
  $('#pause-click-recording').addEventListener('click', () => { void toggleClickRecordingPlayback(); });
  $('#stop-click-recording').addEventListener('click', () => finishClickRecording(true));
  $('#stop-mask-recording').addEventListener('click', () => finishClickRecording(true));
  $('#restart-mask-recording').addEventListener('click', restartClickRecording);
  el.markClickPoint.addEventListener('click', () => {
    if (!state.videoFile) return toast('先选择视频。', 'warn');
    if (!state.effectTwo.enabled && !state.persistentHand.enabled && !state.effectThree.enabled) {
      return toast('请先选择一种点击效果，再添加标记点。', 'warn');
    }
    if (state.effectThree.enabled) {
      const pending = allClickPoints().find(point => point.id === state.effectThreePendingAddId);
      if (pending?.maskRegion && !state.maskDrawing && !state.clickRecording) {
        state.effectThreePendingAddId = '';
        state.effectPointMode = false; state.maskDrawMode = false; state.maskDrawTargetId = '';
        renderClickPointList(); renderClickEffect(); updateActions(); scheduleSave();
        toast('已完成添加标记点。', 'success');
        return;
      }
      if (state.maskDrawing) return toast('先拖动完成清晰区域框选。', 'warn');
      if (state.effectPointMode) {
        state.effectPointMode = false; state.maskDrawMode = false; state.maskDrawTargetId = '';
        renderClickPointList(); renderClickEffect(); updateActions();
        return;
      }
      if (state.maskDrawMode) {
        if (state.effectThreePendingAddId) return toast('先拖动画面完成清晰区域框选。', 'warn');
        state.maskDrawMode = false; state.maskDrawTargetId = ''; state.effectPointMode = true;
        renderClickPointList(); renderClickEffect(); updateActions();
        toast('请在视频画面点击要添加标记点的位置。', 'warn');
        return;
      }
      state.effectPointMode = true;
      state.maskDrawMode = false; state.maskDrawTargetId = ''; state.effectThreePendingAddId = '';
      state.clickPointPreviewId = '';
      renderClickPointList(); renderClickEffect(); updateActions();
      toast('请先点击画面上的手势位置，再拖动画出清晰区域。', 'warn');
      return;
    }
    state.effectPointMode = !state.effectPointMode;
    state.clickPointPreviewId = '';
    if (state.effectThree.enabled) {
      state.maskDrawMode = false;
      state.maskDrawTargetId = state.effectPointMode ? state.selectedClickPointId : '';
      state.maskDrawing = null;
    }
    renderClickPointList(); renderClickEffect(); updateActions();
    if (state.effectPointMode) toast('请在视频画面点击要添加标记点的位置；完成后再点一次按钮。', 'warn');
  });
  el.clearClickPoint.addEventListener('click', () => {
    const step = selectedStep();
    const pointCount = step ? step.clickPoints.length : state.videoClickPoints.length;
    const scope = step ? '当前步骤' : '视频';
    if (!window.confirm(`确定清空${scope}中的全部 ${pointCount} 个标记点吗？此操作无法撤销。`)) return;
    if (step) step.clickPoints = [];
    else state.videoClickPoints = [];
    state.selectedClickPointId = '';
    state.clickPointPreviewId = '';
  state.maskDrawTargetId = ''; state.maskDrawing = null; state.maskDrawMode = false; state.effectThreePendingAddId = '';
    renderClickPointList(); renderClickEffect(); renderStepList(); updateActions(); scheduleSave();
  });
  $('#speed-segment-add').addEventListener('click', addSpeedSegment);
  $('#freeze-frame-add').addEventListener('click', addFreezeFrame);
  el.seekBar.addEventListener('input', () => seekOutputPosition(el.seekBar.value, state.outputPlaying));
  el.fullscreenSeek.addEventListener('input', () => seekOutputPosition(el.fullscreenSeek.value, state.outputPlaying));
  $('#replace-video').addEventListener('click', () => chooseVideo('replace'));
  $('#access-logout').addEventListener('click', async () => {
    if (window.APP_CONFIG?.localLifecycleAuth) {
      await logoutLocalVideoStudio($('#access-logout'));
      return;
    }
    await requestApi('/api/auth/logout', { method: 'POST' }).catch(() => {});
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    location.reload();
  });
  const inspectorTablist = $('.inspector-tabs');
  inspectorTabs().forEach(tab => {
    tab.draggable = true;
    tab.title = '拖动调整选项顺序；也可按 Option + ← / → 移动';
    tab.setAttribute('aria-keyshortcuts', 'Alt+ArrowLeft Alt+ArrowRight');
    tab.addEventListener('click', () => {
      inspectorTabs().forEach(item => { const active = item === tab; item.classList.toggle('active', active); item.setAttribute('aria-selected', String(active)); });
      $$('.inspector-panel').forEach(panel => { const active = panel.id === tab.dataset.panel; panel.classList.toggle('active', active); panel.hidden = !active; });
    });
    tab.addEventListener('keydown', event => {
      if (!event.altKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault(); moveInspectorTab(tab, event.key === 'ArrowLeft' ? -1 : 1); tab.focus();
    });
    tab.addEventListener('dragstart', event => {
      event.dataTransfer?.setData('text/plain', tab.id);
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      tab.classList.add('is-dragging');
    });
    tab.addEventListener('dragend', () => { tab.classList.remove('is-dragging'); saveInspectorTabOrder(); });
  });
  inspectorTablist.addEventListener('dragover', event => {
    const dragged = inspectorTablist.querySelector('.inspector-tab.is-dragging');
    const target = event.target.closest('.inspector-tab');
    if (!dragged || !target || dragged === target) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    const before = event.clientX < target.getBoundingClientRect().left + target.offsetWidth / 2;
    inspectorTablist.insertBefore(dragged, before ? target : target.nextSibling);
  });
  inspectorTablist.addEventListener('drop', event => { event.preventDefault(); saveInspectorTabOrder(); });
  $('#video-text-add').addEventListener('click', addVideoTextNote);
  $('#video-text-list').addEventListener('click', event => {
    const remove = event.target.closest('[data-video-text-delete]');
    if (remove) { deleteVideoTextNote(remove.dataset.videoTextDelete); return; }
    const select = event.target.closest('[data-video-text-select]');
    if (select) selectVideoTextNote(select.dataset.videoTextSelect, true);
  });
  $('#video-text-delete').addEventListener('click', () => deleteVideoTextNote());
  $('#video-text-content').addEventListener('input', event => updateSelectedVideoText('text', event.target.value));
  $('#video-text-start').addEventListener('change', event => updateSelectedVideoText('startSec', event.target.value));
  $('#video-text-duration').addEventListener('change', event => updateSelectedVideoText('durationSec', event.target.value));
  $('#video-text-auto-size').addEventListener('change', event => updateSelectedVideoText('autoSize', event.target.checked));
  $('#video-text-width').addEventListener('change', event => updateSelectedVideoText('width', event.target.value));
  $('#video-text-height').addEventListener('change', event => updateSelectedVideoText('height', event.target.value));
  $('#video-text-font').addEventListener('change', event => updateSelectedVideoText('fontFamily', event.target.value));
  $('#video-text-size-range').addEventListener('input', event => updateSelectedVideoText('fontSize', event.target.value));
  $('#video-text-size-number').addEventListener('change', event => updateSelectedVideoText('fontSize', event.target.value));
  $('#video-text-bold').addEventListener('change', event => updateSelectedVideoText('bold', event.target.checked));
  $('#video-text-italic').addEventListener('change', event => updateSelectedVideoText('italic', event.target.checked));
  $('#video-text-color').addEventListener('input', event => updateSelectedVideoText('color', event.target.value));
  $('#video-text-background').addEventListener('input', event => updateSelectedVideoText('backgroundColor', event.target.value));
  $('#video-text-background-opacity').addEventListener('input', event => updateSelectedVideoText('backgroundOpacity', event.target.value));
  $('#video-text-background-apply-all').addEventListener('click', applyVideoTextBackgroundToAll);
  $('#video-text-style-default').addEventListener('click', () => {
    const note = state.videoTextNotes.find(item => item.id === state.selectedVideoTextId);
    if (!note) return toast('先添加并选择一条画面文字说明。', 'warn');
    state.videoTextStyleDefault = {
      fontFamily: VIDEO_TEXT_FONT_CHOICES.includes(note.fontFamily) ? note.fontFamily : 'PingFang SC',
      fontSize: clamp(note.fontSize, 16, 120), width: clamp(note.width, 8, 95), height: clamp(note.height, 3, 95), autoSize: Boolean(note.autoSize), bold: Boolean(note.bold), italic: Boolean(note.italic),
      color: /^#[0-9a-fA-F]{6}$/.test(note.color || '') ? note.color : '#ffffff',
      backgroundColor: /^#[0-9a-fA-F]{6}$/.test(note.backgroundColor || '') ? note.backgroundColor : '#252936',
      backgroundOpacity: clamp(note.backgroundOpacity, 0, 100),
    };
    try { localStorage.setItem(VIDEO_TEXT_STYLE_DEFAULT_KEY, JSON.stringify(state.videoTextStyleDefault)); }
    catch { toast('画面文字默认样式无法保存到本机。', 'error'); return; }
    $('#video-text-default-summary').textContent = videoTextStyleDefaultSummary();
    toast('已将当前画面文字样式设为新文字默认值。', 'success');
  });
  $$('.style-choice').forEach(button => button.addEventListener('click', () => { state.cardStyle = button.dataset.style; renderCardGallery(); renderOverlay(); scheduleSave(); }));
  $('#card-position').addEventListener('change', () => {
    state.cardPosition = $('#card-position').value;
    for (const step of state.steps) step.cardPosition.y = state.cardPosition === 'top' ? .06 : .78;
    renderStepInspector(); renderOverlay(); scheduleSave();
  });
  $('#card-width').addEventListener('input', () => updateDefaultCardWidth($('#card-width').value));
  $('#card-width-number').addEventListener('input', () => updateDefaultCardWidth($('#card-width-number').value, 'number'));
  $('#card-width-number').addEventListener('change', () => updateDefaultCardWidth($('#card-width-number').value, 'number'));
  $('#apply-card-width-default').addEventListener('click', applyDefaultCardWidthToAll);
  $('#step-card-width').addEventListener('input', () => setStepCardWidth($('#step-card-width').value));
  $('#step-card-width-reset').addEventListener('click', resetStepCardWidth);
  $('#card-opacity').addEventListener('input', () => { state.cardOpacity = Number($('#card-opacity').value); renderCardGallery(); renderOverlay(); scheduleSave(); });
  $$('.background-swatch').forEach(button => button.addEventListener('click', () => setCardBackground(button.dataset.background)));
  $('#card-background').addEventListener('input', () => setCardBackground($('#card-background').value));
  $$('.color-swatch').forEach(button => button.addEventListener('click', () => setAccent(button.dataset.color)));
  $('#card-accent').addEventListener('input', () => setAccent($('#card-accent').value));
  $$('[data-add-annotation]').forEach(button => button.addEventListener('click', () => addAnnotation(button.dataset.addAnnotation)));
  el.annotationLabel.addEventListener('input', () => updateAnnotation('label', el.annotationLabel.value));
  el.annotationColor.addEventListener('input', () => updateAnnotation('color', el.annotationColor.value));
  el.annotationStroke.addEventListener('change', () => updateAnnotation('strokeWidth', el.annotationStroke.value));
  for (const [input, field] of [[el.annotationX, 'x'], [el.annotationY, 'y'], [el.annotationW, 'width'], [el.annotationH, 'height'], [el.annotationEndX, 'endX'], [el.annotationEndY, 'endY']]) input.addEventListener('change', () => updateAnnotation(field, input.value));
  $('#annotation-delete').addEventListener('click', () => { const step = selectedStep(); if (!step) return; step.annotations = step.annotations.filter(item => item.id !== state.selectedAnnotationId); state.selectedAnnotationId = step.annotations[0]?.id || ''; renderStepList(); renderAnnotationList(); renderAnnotations(); scheduleSave(); });
  window.addEventListener('pointermove', updateAnnotationDrag); window.addEventListener('pointerup', () => { state.targetDrag = null; scheduleSave(); });
  const syncAISettings = () => {
    const isQwen = $('#ai-provider').value === 'qwen';
    $('#qwen-settings').hidden = !isQwen;
    $('#api-key-label').textContent = isQwen ? '百炼 API Key' : 'OpenAI API Key';
    const reusingKey = state.sessionApiKey && state.aiProvider === $('#ai-provider').value;
    $('#api-key-input').placeholder = reusingKey ? '已配置；留空以沿用当前 Key' : (isQwen ? '粘贴百炼 API Key' : '粘贴 OpenAI API Key');
    $('#ai-model-input').placeholder = isQwen ? 'qwen3-vl-plus' : 'gpt-6.1-terra';
  };
  $('#ai-provider').addEventListener('change', () => {
    $('#ai-model-input').value = $('#ai-provider').value === 'qwen' ? 'qwen3-vl-plus' : 'gpt-6.1-terra';
    syncAISettings();
  });
  $('#api-key-form').addEventListener('submit', async event => {
    event.preventDefault();
    const config = {
      provider: $('#ai-provider').value,
      key: $('#api-key-input').value.trim(),
      workspaceId: $('#workspace-id-input').value.trim(),
      model: $('#ai-model-input').value.trim(),
    };
    try {
      const result = await requestApi('/api/session-key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) });
      $('#api-key-input').value = '';
      applyAIStatus({ aiConfigured: result.configured, ...result });
      $('#api-feedback').textContent = '配置已保存在本机服务内存中；可用于视频解析和百炼在线配音。';
      void loadVoiceOptions();
      setTimeout(() => $('#api-dialog').close(), 700);
    } catch (error) { $('#api-feedback').textContent = error.message; }
  });
  $('#api-close').addEventListener('click', () => $('#api-dialog').close());
  $('#api-clear').addEventListener('click', async () => { try { const result = await requestApi('/api/session-key', { method: 'DELETE' }); $('#api-key-input').value = ''; applyAIStatus({ aiConfigured: result.configured, ...result }); $('#api-feedback').textContent = '已清除本次会话设置。'; void loadVoiceOptions(); } catch (error) { $('#api-feedback').textContent = error.message; } });
}

function setAccent(color) { state.cardAccent = color; $('#card-accent').value = color; renderCardGallery(); renderOverlay(); renderAnnotations(); scheduleSave(); }

function setCardBackground(color) {
  if (!/^#[0-9a-fA-F]{6}$/.test(color || '')) return;
  state.cardBackgroundColor = color.toLowerCase();
  $('#card-background').value = state.cardBackgroundColor;
  renderCardGallery(); renderOverlay(); scheduleSave();
}

function colorWithAlpha(hex, alpha) {
  const value = Number.parseInt(String(hex || '#ffffff').slice(1), 16);
  const red = (value >> 16) & 255, green = (value >> 8) & 255, blue = value & 255;
  return `rgba(${red},${green},${blue},${Math.max(0, Math.min(1, alpha))})`;
}

async function initStudio() {
  el.stepOverlay.innerHTML = stepOverlayMarkup();
  el.clickEffectPreview.innerHTML = clickEffectMarkup();
  const savedProject = await initializeProjectLibrary();
  registerEvents();
  const videoLanding = Boolean(window.APP_CONFIG?.localLifecycleAuth);
  const resumeLocalEditor = videoLanding && Boolean(savedProject)
    && sessionStorage.getItem(LOCAL_EDITOR_SESSION_KEY) === 'true';
  if (videoLanding && !resumeLocalEditor) state.projectId = '';
  if (savedProject && (!videoLanding || resumeLocalEditor)) {
    loadProject(savedProject);
    void loadVoiceOptions();
    await restoreProjectAssets(state.projectId, savedProject).catch(() => toast('项目进度已恢复，但部分配音或图片素材未能恢复。', 'warn'));
  } else {
    void loadDefaultStillImages();
    void loadVoiceOptions();
    scheduleSave();
  }
  renderProjectLibrary();
  refreshStatus();
  if (videoLanding && !resumeLocalEditor) {
    const projectDialog = $('#project-manager-dialog');
    projectDialog.classList.add('is-launcher');
    setProjectStatsVisible(true);
    projectDialog.showModal();
  }
  document.documentElement.classList.remove('local-view-pending');
}

function alignProjectHeadingToPreview() {
  const heading = $('.project-heading'), previewTitle = $('.preview-title'), actions = $('.top-actions'), brand = $('.brand');
  if (!heading || !previewTitle || !actions || !brand) return;
  if (window.matchMedia('(max-width: 980px)').matches) {
    heading.style.removeProperty('transform');
    return;
  }
  heading.style.removeProperty('transform');
  const headingRect = heading.getBoundingClientRect();
  const brandRect = brand.getBoundingClientRect();
  const titleInputRect = $('#project-title').getBoundingClientRect();
  const actionsRect = actions.getBoundingClientRect();
  const targetLeft = previewTitle.getBoundingClientRect().left;
  const minShift = brandRect.right + 12 - headingRect.left;
  const maxShift = actionsRect.left - 10 - titleInputRect.right;
  if (maxShift < minShift) return;
  const shift = Math.max(minShift, Math.min(targetLeft - headingRect.left, maxShift));
  heading.style.transform = `translateX(${shift}px)`;
}

function showAccessGate(message = '') {
  $('#access-gate').hidden = false;
  $('.app-shell').hidden = true;
  $('#access-logout').hidden = true;
  $('#access-error').textContent = message;
}

function showStudio() {
  const gate = $('#access-gate');
  if (gate) gate.hidden = true;
  $('.app-shell').hidden = false;
  requestAnimationFrame(alignProjectHeadingToPreview);
  document.documentElement.classList.remove('awaiting-access');
  const deployed = Boolean(window.APP_CONFIG?.requireAccessCode);
  const localLifecycleAuth = Boolean(window.APP_CONFIG?.localLifecycleAuth);
  $('#access-logout').hidden = localLifecycleAuth || !deployed;
  const managerLogout = $('#project-manager-logout');
  if (managerLogout) managerLogout.hidden = !localLifecycleAuth;
  $('.drop-copy span').textContent = deployed ? '处理时临时上传，任务结束后自动清理' : 'MP4 / MOV，视频保留在本机';
  if (window.APP_CONFIG?.localOcrAvailable === false) {
    $('#analyze-video').hidden = true;
    $('#analysis-status').textContent = '云端试用版不包含本机 OCR；可手动添加步骤并继续添加效果。';
  }
  if (!studioInitialized) {
    studioInitialized = true;
    void initStudio().catch(error => {
      document.documentElement.classList.remove('restoring-video');
      document.documentElement.classList.remove('local-view-pending');
      toast(error.message || '本机项目初始化失败。', 'error');
    });
  }
}

document.addEventListener('click', event => {
  if (!event.target.closest?.('#close-export-result')) return;
  event.preventDefault();
  const modal = $('#export-modal');
  if (modal) modal.hidden = true;
}, true);

let studioInitialized = false;
async function logoutLocalVideoStudio(button = $('#project-manager-logout')) {
  if (button) button.disabled = true;
  clearTimeout(saveTimer);
  if (state.projectId) {
    const saved = await queueProjectSnapshotSave(snapshot(), state.projectId);
    if (!saved) {
      if (button) button.disabled = false;
      return toast('项目保存失败，已保持登录状态。', 'error');
    }
    await persistProjectAssets(state.projectId).catch(() => toast('项目设置已保存，部分素材缓存无法写入。', 'warn'));
  }
  sessionStorage.removeItem(LOCAL_EDITOR_SESSION_KEY);
  await fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
  location.reload();
}

async function startStudio() {
  if (!window.APP_CONFIG?.requireAccessCode) { showStudio(); return; }
  const gateTemplate = $('#access-gate-template');
  gateTemplate.before(gateTemplate.content.cloneNode(true));
  $('#access-form').addEventListener('submit', async event => {
    event.preventDefault();
    $('#access-error').textContent = '';
    const button = $('#access-form button[type="submit"]');
    button.disabled = true;
    try {
      const result = await requestApi('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: $('#access-code').value }) });
      sessionStorage.setItem(ACCESS_TOKEN_KEY, result.token);
      $('#access-code').value = '';
      showStudio();
    } catch (error) { $('#access-error').textContent = error.message; }
    finally { button.disabled = false; }
  });
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) {
    try { await requestApi('/api/auth/check'); showStudio(); return; }
    catch { sessionStorage.removeItem(ACCESS_TOKEN_KEY); }
  }
  showAccessGate();
}

void startStudio();

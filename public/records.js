const STORAGE_KEY = 'duoke-video-step-records-v1';
const PREF_KEY = 'duoke-video-step-records-prefs-v1';
const DEFAULT_FRONT_COLOR = '#f2f0ff';
const DEFAULT_BACK_COLOR = '#eaf5f1';
const $ = (selector, root = document) => root.querySelector(selector);
const grid = $('#record-grid');
const dialog = $('#record-dialog');
const form = $('#record-form');
const nameField = $('#record-name');
const stepsField = $('#record-steps');
const activeColorField = $('#active-color-input');
const colorPalette = $('#color-palette');
const searchField = $('#search-input');
const countNode = $('#record-count');
const emptyState = $('#empty-state');
const toastNode = $('#toast');

let records = readStored(STORAGE_KEY, []);
let preferences = readStored(PREF_KEY, { showEditedTime: false });
let editingId = null;
let toastTimer;
let selectionMode = false;
let activeColorSide = 'front';
const selectedIds = new Set();
const PALETTE = [
  ['纯白', '#ffffff'], ['雾白', '#f5f6f8'],
  ['淡粉', '#f8c7c5'], ['粉白', '#fff0ef'],
  ['奶杏', '#f9dfbd'], ['杏白', '#fff4e7'],
  ['奶黄', '#fbf4d1'], ['黄白', '#fffbea'],
  ['薄荷绿', '#d2ebce'], ['绿白', '#f0f8ed'],
  ['冰青', '#d2efea'], ['青白', '#eff9f7'],
  ['冰蓝', '#d5ebf7'], ['蓝白', '#eff8fd'],
  ['淡紫', '#ece2f4'], ['紫白', '#f8f3fb'],
  ['淡粉白', '#f9e0e8'], ['粉白色', '#fff3f6'],
];

function readStored(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function formatEditedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
}

function safeColor(value, fallback) {
  return /^#[\da-f]{6}$/i.test(String(value || '')) ? value : fallback;
}

function updateColorPalette() {
  const key = activeColorSide === 'front' ? 'frontColor' : 'backColor';
  const fallback = activeColorSide === 'front' ? DEFAULT_FRONT_COLOR : DEFAULT_BACK_COLOR;
  const currentColor = safeColor(preferences[key], fallback).toLowerCase();
  activeColorField.value = currentColor;
  document.querySelectorAll('[data-color-side]').forEach((button) => {
    const active = button.dataset.colorSide === activeColorSide;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  colorPalette.innerHTML = PALETTE.map(([name, color]) => `
    <button class="color-swatch ${color === currentColor ? 'is-selected' : ''}" type="button" data-palette-color="${color}" aria-pressed="${color === currentColor}" title="${name} ${color}">
      <span class="swatch-chip" style="--swatch-color:${color}"></span>
      <span class="swatch-label">${name}</span>
    </button>`).join('');
}

function applyGlobalColor(side, color) {
  const key = side === 'front' ? 'frontColor' : 'backColor';
  const fallback = side === 'front' ? DEFAULT_FRONT_COLOR : DEFAULT_BACK_COLOR;
  preferences[key] = safeColor(color, fallback);
  localStorage.setItem(PREF_KEY, JSON.stringify(preferences));
  document.querySelectorAll('.flip-card').forEach((card) => {
    card.style.setProperty(side === 'front' ? '--card-front-color' : '--card-back-color', preferences[key]);
  });
  updateColorPalette();
}

function isFuzzyMatch(title, query) {
  const source = title.toLocaleLowerCase();
  const target = query.toLocaleLowerCase().trim();
  if (!target) return true;
  if (source.includes(target)) return true;
  let cursor = 0;
  for (const character of target) {
    cursor = source.indexOf(character, cursor);
    if (cursor < 0) return false;
    cursor += character.length;
  }
  return true;
}

function render() {
  const query = searchField.value;
  const visible = records
    .filter((record) => isFuzzyMatch(record.title, query))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  countNode.textContent = String(records.length);
  $('#clear-search').hidden = !query;
  $('#results-label').textContent = query ? `搜索结果 · ${visible.length}` : '最近编辑';
  grid.innerHTML = visible.map((record) => {
    const selected = selectedIds.has(record.id);
    const frontAction = selectionMode
      ? `data-select-card="${esc(record.id)}" aria-pressed="${selected}" aria-label="${selected ? '取消选择' : '选择'} ${esc(record.title)}"`
      : `data-flip="${esc(record.id)}" aria-label="查看 ${esc(record.title)} 的解析步骤"`;
    return `
    <article class="flip-card ${selected ? 'is-selected' : ''}" data-card="${esc(record.id)}" style="--card-front-color:${safeColor(preferences.frontColor, DEFAULT_FRONT_COLOR)};--card-back-color:${safeColor(preferences.backColor, DEFAULT_BACK_COLOR)}">
      <div class="flip-inner">
        <button class="card-face card-front" type="button" ${frontAction}>
          ${selectionMode ? '<span class="selection-indicator" aria-hidden="true">✓</span>' : ''}
          <span class="card-name">${esc(record.title)}</span>
        </button>
        <section class="card-face card-back" data-flip="${esc(record.id)}" role="group" tabindex="0" aria-label="${esc(record.title)} 的解析步骤，点击卡片返回正面">
          <div class="back-copy-area">
            <pre class="step-text">${esc(record.steps)}</pre>
          </div>
          <div class="back-actions">
            <button class="mini-action" type="button" data-copy="${esc(record.id)}">复制</button>
            <button class="mini-action" type="button" data-edit="${esc(record.id)}">编辑</button>
          </div>
        </section>
      </div>
      ${preferences.showEditedTime ? `<time class="card-edited-at" datetime="${esc(record.updatedAt)}">编辑于 ${esc(formatEditedAt(record.updatedAt))}</time>` : ''}
    </article>`;
  }).join('');

  updateSelectionUi(visible);

  const noRecords = records.length === 0;
  const noMatches = !noRecords && visible.length === 0;
  grid.hidden = visible.length === 0;
  emptyState.hidden = visible.length > 0;
  $('#empty-title').textContent = noMatches ? '没有找到匹配的卡片' : '还没有步骤记录';
  $('#empty-copy').textContent = noMatches ? '试试缩短关键词，或换一个名称片段。' : '添加视频名称和解析步骤，之后可随时搜索查看。';
  $('#empty-add').hidden = noMatches;
}

function updateSelectionUi(visible) {
  const selectedCount = selectedIds.size;
  const allVisibleSelected = visible.length > 0 && visible.every((record) => selectedIds.has(record.id));
  const someVisibleSelected = visible.some((record) => selectedIds.has(record.id));
  $('#selection-toggle').textContent = selectionMode ? '取消选择' : '批量删除';
  $('#selection-actions').hidden = !selectionMode;
  $('.toolbar-actions').classList.toggle('is-selecting', selectionMode);
  $('#selection-count').textContent = `已选 ${selectedCount}`;
  $('#delete-selected').disabled = selectedCount === 0;
  $('#select-all').checked = allVisibleSelected;
  $('#select-all').indeterminate = someVisibleSelected && !allVisibleSelected;
}

function showToast(message) {
  toastNode.textContent = message;
  toastNode.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastNode.classList.remove('is-visible'), 1800);
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.append(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  }
}

function openEditor(record = null) {
  editingId = record?.id ?? null;
  $('#dialog-title').textContent = record ? '编辑卡片' : '新建卡片';
  nameField.value = record?.title ?? '';
  stepsField.value = record?.steps ?? '';
  dialog.showModal();
  requestAnimationFrame(() => nameField.focus());
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportRecords(format) {
  if (!records.length) {
    showToast('暂无记录可导出');
    return;
  }
  const stamp = new Date().toISOString().slice(0, 10);
  if (format === 'json') {
    download(`视频步骤档案-${stamp}.json`, JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), preferences, records }, null, 2), 'application/json;charset=utf-8');
  } else {
    const text = records
      .slice()
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .map((record) => `${record.title}\n${record.steps}`)
      .join('\n\n--------------------\n\n');
    download(`视频步骤档案-${stamp}.txt`, `\uFEFF${text}`, 'text/plain;charset=utf-8');
  }
  $('.export-menu').open = false;
  showToast(format === 'json' ? 'JSON 备份已导出' : 'TXT 文本已导出');
}

function init() {
  if (!Array.isArray(records)) records = [];
  if (!preferences || typeof preferences !== 'object') preferences = { showEditedTime: false };
  preferences.frontColor = safeColor(preferences.frontColor, DEFAULT_FRONT_COLOR);
  preferences.backColor = safeColor(preferences.backColor, DEFAULT_BACK_COLOR);
  updateColorPalette();
  $('#show-edited-time').checked = Boolean(preferences.showEditedTime);

  grid.addEventListener('click', (event) => {
    const select = event.target.closest('[data-select-card]');
    const copy = event.target.closest('[data-copy]');
    const edit = event.target.closest('[data-edit]');
    if (select) {
      const id = select.dataset.selectCard;
      if (selectedIds.has(id)) selectedIds.delete(id);
      else selectedIds.add(id);
      render();
      return;
    }
    if (copy) {
      const record = records.find((item) => item.id === copy.dataset.copy);
      if (record) copyText(record.steps).then((copied) => showToast(copied ? '步骤已复制' : '复制失败，请手动选择步骤'));
      return;
    }
    if (edit) {
      const record = records.find((item) => item.id === edit.dataset.edit);
      if (record) openEditor(record);
      return;
    }
    const flip = event.target.closest('[data-flip]');
    if (flip) {
      const card = flip.closest('.flip-card');
      card?.classList.toggle('is-flipped');
    }
  });

  grid.addEventListener('keydown', (event) => {
    if (!event.target.matches('.card-back') || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    event.target.closest('.flip-card')?.classList.toggle('is-flipped');
  });

  $('#add-record').addEventListener('click', () => openEditor());
  $('#empty-add').addEventListener('click', () => openEditor());
  $('#selection-toggle').addEventListener('click', () => {
    selectionMode = !selectionMode;
    selectedIds.clear();
    render();
  });
  $('#select-all').addEventListener('change', (event) => {
    const visibleIds = records.filter((record) => isFuzzyMatch(record.title, searchField.value)).map((record) => record.id);
    if (event.target.checked) visibleIds.forEach((id) => selectedIds.add(id));
    else visibleIds.forEach((id) => selectedIds.delete(id));
    render();
  });
  $('#delete-selected').addEventListener('click', () => {
    const count = selectedIds.size;
    if (!count || !window.confirm(`确定删除已选择的 ${count} 张卡片？此操作无法撤销。`)) return;
    records = records.filter((record) => !selectedIds.has(record.id));
    selectedIds.clear();
    selectionMode = false;
    saveRecords();
    render();
    showToast(`已删除 ${count} 张卡片`);
  });
  $('#dialog-close').addEventListener('click', () => dialog.close());
  $('#dialog-cancel').addEventListener('click', () => dialog.close());
  $('#clear-search').addEventListener('click', () => { searchField.value = ''; searchField.focus(); render(); });
  searchField.addEventListener('input', () => { selectedIds.clear(); render(); });
  document.querySelectorAll('[data-color-side]').forEach((button) => button.addEventListener('click', () => {
    activeColorSide = button.dataset.colorSide;
    updateColorPalette();
  }));
  colorPalette.addEventListener('click', (event) => {
    const swatch = event.target.closest('[data-palette-color]');
    if (swatch) applyGlobalColor(activeColorSide, swatch.dataset.paletteColor);
  });
  activeColorField.addEventListener('input', () => applyGlobalColor(activeColorSide, activeColorField.value));
  $('#show-edited-time').addEventListener('change', (event) => {
    preferences.showEditedTime = event.target.checked;
    localStorage.setItem(PREF_KEY, JSON.stringify(preferences));
    render();
  });

  $('.export-menu').addEventListener('click', (event) => {
    const button = event.target.closest('[data-export]');
    if (button) exportRecords(button.dataset.export);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = nameField.value.trim();
    const steps = stepsField.value.trim();
    if (!title || !steps) return;
    const now = new Date().toISOString();
    if (editingId) {
      const record = records.find((item) => item.id === editingId);
      if (!record) return;
      record.title = title;
      record.steps = steps;
      record.updatedAt = now;
    } else {
      records.push({ id: crypto.randomUUID(), title, steps, createdAt: now, updatedAt: now });
    }
    saveRecords();
    dialog.close();
    render();
    showToast(editingId ? '卡片已更新' : '卡片已添加');
    editingId = null;
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  render();
}

init();

export function stepOverlayMarkup() {
  return '<span class="overlay-number"></span><div class="overlay-copy"><strong class="overlay-title"></strong><span class="overlay-summary"></span><span class="overlay-progress" aria-hidden="true"></span></div>';
}

export function clickEffectMarkup() {
  return '<span class="click-wave click-wave-inner"></span><span class="click-wave click-wave-outer"></span><img src="./click-hand-effect-one.png" alt="">';
}

export function annotationMarkup(annotations, width, height, accent = '#6254d8') {
  return (Array.isArray(annotations) ? annotations : []).filter(item => item && item.enabled !== false).map(annotation => {
    const x = Number(annotation.x || 0) * width;
    const y = Number(annotation.y || 0) * height;
    const w = Number(annotation.width || .1) * width;
    const h = Number(annotation.height || .06) * height;
    const color = /^#[0-9a-fA-F]{6}$/.test(annotation.color || '') ? annotation.color : accent;
    const stroke = Number(annotation.strokeWidth || 4);
    const label = annotation.label ? `<text x="${x + 7}" y="${Math.max(22, y - 8)}" fill="${color}" stroke="#fff" stroke-width="4" paint-order="stroke" font-size="22" font-weight="600">${escapeText(annotation.label)}</text>` : '';
    if (annotation.kind === 'circle') return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${color}" fill-opacity=".035" stroke="${color}" stroke-width="${stroke}"/>${label}`;
    if (annotation.kind === 'arrow') {
      const endX = Number(annotation.endX ?? (annotation.x + annotation.width)) * width;
      const endY = Number(annotation.endY ?? (annotation.y + annotation.height)) * height;
      return `<defs><marker id="annotation-arrow-${annotation.id || ''}" markerWidth="16" markerHeight="16" refX="12" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1 L13 6 L1 11 z" fill="${color}"/></marker></defs><line x1="${x}" y1="${y}" x2="${endX}" y2="${endY}" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" marker-end="url(#annotation-arrow-${annotation.id || ''})"/>${label}`;
    }
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${color}" fill-opacity=".035" stroke="${color}" stroke-width="${stroke}"/>${label}`;
  }).join('');
}

function escapeText(value) {
  return String(value || '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

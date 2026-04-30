/**
 * app.js — Colorfly Studio Palette Generator
 * -------------------------------------------
 * Features:
 *   - Random palette generation (HSL, HEX, RGBA)
 *   - Palette size: 6, 8 or 9 colors
 *   - Color locking (skip regeneration for locked swatches)
 *   - Copy HEX to clipboard on swatch click
 *   - Save palettes to localStorage
 *   - Restore or delete saved palettes
 *   - Toast microfeedback
 *   - Accessible: aria-pressed, aria-live, focus management
 */

'use strict';

/* ============================================================
   DOM references
   ============================================================ */
const paletteGrid     = document.getElementById('palette-grid');
const genBtn          = document.getElementById('gen-btn');
const saveBtn         = document.getElementById('save-btn');
const fmtSelect       = document.getElementById('fmt-select');
const segBtns         = document.querySelectorAll('.seg-btn');
const historyList     = document.getElementById('history-list');
const historyEmpty    = document.getElementById('history-empty');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const savedCount      = document.getElementById('saved-count');
const toastEl         = document.getElementById('toast');

/* ============================================================
   State
   ============================================================ */
let paletteSize  = 6;
let currentPalette = [];   // Array of color objects
let lockedIndexes  = new Set();
let toastTimer;

/* ============================================================
   Color utilities
   ============================================================ */

/** Returns a random integer in [min, max] */
const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

/**
 * Convert HSL to RGB.
 * @param {number} h  0–359
 * @param {number} s  0–100
 * @param {number} l  0–100
 * @returns {[number, number, number]}
 */
function hslToRgb(h, s, l) {
  s /= 100;
  l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [
    Math.round(f(0) * 255),
    Math.round(f(8) * 255),
    Math.round(f(4) * 255),
  ];
}

/**
 * Convert HSL values to uppercase HEX string (e.g. "#A3F2C1").
 */
function hslToHex(h, s, l) {
  const [r, g, b] = hslToRgb(h, s, l);
  return '#' + [r, g, b]
    .map(x => x.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

/**
 * Generate a single random color object.
 * Saturation/lightness ranges produce vivid, usable brand colors.
 * @returns {{ h, s, l, r, g, b, hex }}
 */
function generateColor() {
  const h = rnd(0, 359);
  const s = rnd(45, 90);
  const l = rnd(35, 70);
  const [r, g, b] = hslToRgb(h, s, l);
  return { h, s, l, r, g, b, hex: hslToHex(h, s, l) };
}

/**
 * Return display code for a color based on the selected format.
 */
function getDisplayCode(color, fmt) {
  if (fmt === 'hsl')  return `hsl(${color.h}, ${color.s}%, ${color.l}%)`;
  if (fmt === 'rgba') return `rgba(${color.r}, ${color.g}, ${color.b}, 1)`;
  return color.hex;
}

/**
 * Return the alternate format string (always shows HEX or HSL as secondary).
 */
function getAltCode(color, fmt) {
  return fmt === 'hsl' ? color.hex : `hsl(${color.h}, ${color.s}%, ${color.l}%)`;
}

/* ============================================================
   Palette generation
   ============================================================ */

/**
 * Generate a new palette, respecting locked indexes.
 */
function generatePalette() {
  // Extend or shrink currentPalette to match paletteSize
  const next = [];
  for (let i = 0; i < paletteSize; i++) {
    if (lockedIndexes.has(i) && currentPalette[i]) {
      next.push(currentPalette[i]); // keep locked color
    } else {
      next.push(generateColor());
    }
  }
  currentPalette = next;
  // Remove stale locks (if size shrunk)
  lockedIndexes.forEach(idx => { if (idx >= paletteSize) lockedIndexes.delete(idx); });
  renderPalette();
  animateBtn(genBtn);
}

/* ============================================================
   Rendering
   ============================================================ */

/**
 * Render all swatches into the grid.
 */
function renderPalette() {
  const fmt = fmtSelect.value;
  paletteGrid.innerHTML = '';

  currentPalette.forEach((color, i) => {
    const code    = getDisplayCode(color, fmt);
    const altCode = getAltCode(color, fmt);
    const locked  = lockedIndexes.has(i);

    const swatch = document.createElement('article');
    swatch.className = 'swatch' + (locked ? ' swatch--locked' : '');
    swatch.setAttribute('tabindex', '0');
    swatch.setAttribute('role', 'button');
    swatch.setAttribute('aria-label', `Color ${i + 1}: ${code}. Clic para copiar. ${locked ? 'Bloqueado.' : ''}`);
    swatch.dataset.index = i;

    // Stagger entry animation
    swatch.style.animationDelay = `${i * 40}ms`;

    swatch.innerHTML = `
      <div class="swatch__color" style="background: hsl(${color.h}, ${color.s}%, ${color.l}%)" aria-hidden="true">
        <div class="swatch__copy-hint">Copiar ${fmt.toUpperCase()}</div>
      </div>
      <button
        class="swatch__lock"
        aria-label="${locked ? 'Desbloquear' : 'Bloquear'} color ${i + 1}"
        aria-pressed="${locked}"
        title="${locked ? 'Desbloquear' : 'Bloquear'}"
        data-index="${i}"
      >${locked ? '🔒' : '🔓'}</button>
      <div class="swatch__info">
        <div class="swatch__code">${code}</div>
        <div class="swatch__alt">${altCode}</div>
      </div>
    `;

    /* Click on swatch body → copy */
    swatch.addEventListener('click', (e) => {
      if (e.target.closest('.swatch__lock')) return; // handled separately
      copyToClipboard(color.hex, swatch, code);
    });

    /* Keyboard on swatch → copy on Enter/Space */
    swatch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (document.activeElement === swatch) {
          copyToClipboard(color.hex, swatch, code);
        }
      }
    });

    /* Lock button */
    const lockBtn = swatch.querySelector('.swatch__lock');
    lockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleLock(i, swatch, lockBtn);
    });

    paletteGrid.appendChild(swatch);
  });
}

/* ============================================================
   Lock / unlock
   ============================================================ */

function toggleLock(index, swatchEl, lockBtn) {
  if (lockedIndexes.has(index)) {
    lockedIndexes.delete(index);
    swatchEl.classList.remove('swatch--locked');
    lockBtn.textContent = '🔓';
    lockBtn.setAttribute('aria-label', `Bloquear color ${index + 1}`);
    lockBtn.setAttribute('aria-pressed', 'false');
    lockBtn.title = 'Bloquear';
    showToast('Color desbloqueado', 'info');
  } else {
    lockedIndexes.add(index);
    swatchEl.classList.add('swatch--locked');
    lockBtn.textContent = '🔒';
    lockBtn.setAttribute('aria-label', `Desbloquear color ${index + 1}`);
    lockBtn.setAttribute('aria-pressed', 'true');
    lockBtn.title = 'Desbloquear';
    showToast('Color bloqueado 🔒', 'info');
  }
}

/* ============================================================
   Clipboard
   ============================================================ */

function copyToClipboard(hexValue, swatchEl, displayCode) {
  navigator.clipboard.writeText(hexValue)
    .then(() => {
      showToast(`✓ ${displayCode} copiado`, 'success');
      swatchEl.classList.add('swatch--copied');
      setTimeout(() => swatchEl.classList.remove('swatch--copied'), 900);
    })
    .catch(() => {
      // Fallback for environments without clipboard API
      fallbackCopy(hexValue);
      showToast(`✓ ${displayCode} copiado`, 'success');
    });
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
}

/* ============================================================
   localStorage — Save & restore palettes
   ============================================================ */

const STORAGE_KEY = 'colorfly_history';

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

function savePalette() {
  if (!currentPalette.length) return;

  const history = loadHistory();
  const entry = {
    id:       Date.now(),
    colors:   currentPalette,
    savedAt:  new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
  };

  history.unshift(entry);
  // Keep last 20 palettes
  if (history.length > 20) history.splice(20);
  saveHistory(history);
  renderHistory();
  animateBtn(saveBtn);
  showToast('Paleta guardada', 'success');
}

function deleteSaved(id) {
  const history = loadHistory().filter(e => e.id !== id);
  saveHistory(history);
  renderHistory();
  showToast('Paleta eliminada', 'info');
}

function restorePalette(id) {
  const entry = loadHistory().find(e => e.id === id);
  if (!entry) return;
  currentPalette = entry.colors;
  lockedIndexes.clear();
  // Match size control to restored palette
  paletteSize = entry.colors.length;
  segBtns.forEach(btn => {
    const isActive = parseInt(btn.dataset.size) === paletteSize;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
  renderPalette();
  showToast('Paleta restaurada ✦', 'info');
}

function clearHistory() {
  localStorage.removeItem(STORAGE_KEY);
  renderHistory();
  showToast('Historial limpiado', 'info');
}

/**
 * Render the history section from localStorage.
 */
function renderHistory() {
  const history = loadHistory();

  // Update counter badge
  savedCount.textContent = history.length;

  // Clear current list (but keep the empty-state paragraph)
  historyList.querySelectorAll('.history-row').forEach(el => el.remove());

  if (history.length === 0) {
    historyEmpty.style.display = 'block';
    return;
  }

  historyEmpty.style.display = 'none';

  history.forEach((entry, rowIdx) => {
    const row = document.createElement('div');
    row.className = 'history-row';
    row.style.animationDelay = `${rowIdx * 30}ms`;
    row.setAttribute('aria-label', `Paleta guardada a las ${entry.savedAt} con ${entry.colors.length} colores`);

    // Color dots
    const dotsContainer = document.createElement('div');
    dotsContainer.className = 'history-swatches';
    entry.colors.forEach(c => {
      const dot = document.createElement('span');
      dot.className = 'history-dot';
      dot.style.background = `hsl(${c.h}, ${c.s}%, ${c.l}%)`;
      dot.title = c.hex;
      dotsContainer.appendChild(dot);
    });

    // Meta
    const meta = document.createElement('span');
    meta.className = 'history-meta';
    meta.textContent = `${entry.savedAt} · ${entry.colors.length} colores`;

    // Restore button
    const restoreBtn = document.createElement('button');
    restoreBtn.className = 'history-restore';
    restoreBtn.textContent = 'Restaurar';
    restoreBtn.setAttribute('aria-label', `Restaurar paleta guardada a las ${entry.savedAt}`);
    restoreBtn.addEventListener('click', () => restorePalette(entry.id));

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'history-delete';
    deleteBtn.textContent = '×';
    deleteBtn.setAttribute('aria-label', `Eliminar paleta guardada a las ${entry.savedAt}`);
    deleteBtn.addEventListener('click', () => deleteSaved(entry.id));

    row.append(dotsContainer, meta, restoreBtn, deleteBtn);
    historyList.appendChild(row);
  });
}

/* ============================================================
   Toast notification
   ============================================================ */

/**
 * Show a toast message.
 * @param {string} message
 * @param {'success'|'info'|'error'} type
 */
function showToast(message, type = 'info') {
  clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.className = `toast toast--show toast--${type}`;
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('toast--show');
  }, 2200);
}

/* ============================================================
   Button animation helper
   ============================================================ */
function animateBtn(btn) {
  btn.classList.remove('btn--pop');
  // Force reflow to restart animation
  void btn.offsetWidth;
  btn.classList.add('btn--pop');
}

/* ============================================================
   Event listeners
   ============================================================ */

// Generate button
genBtn.addEventListener('click', generatePalette);

// Save button
saveBtn.addEventListener('click', savePalette);

// Format change — re-render with new codes
fmtSelect.addEventListener('change', renderPalette);

// Size segmented control
segBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    segBtns.forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    paletteSize = parseInt(btn.dataset.size, 10);
    generatePalette();
  });
});

// Clear history
clearHistoryBtn.addEventListener('click', () => {
  if (loadHistory().length === 0) return;
  clearHistory();
});

// Keyboard shortcut: Space or Enter on generate button while focused
document.addEventListener('keydown', (e) => {
  // G key = generate (when not typing in an input)
  if (e.key === 'g' && document.activeElement.tagName !== 'SELECT' && document.activeElement.tagName !== 'BUTTON') {
    generatePalette();
  }
});

/* ============================================================
   Init
   ============================================================ */
generatePalette();
renderHistory();

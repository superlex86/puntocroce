let gridWidth = 30;
let gridHeight = 30;
let cellSize = 15;
let currentZoom = 1;
let selectedColor = '#000000';
let canvasBackgroundColor = '#FFFFFF';
let renderStyle = 'square';
let gridData = {};
let backstitchSegments = [];
let activeTool = 'cross';
let backstitchDragStart = null;
let backstitchDragCurrent = null;
let textPlacementPending = false;

const AUTOSAVE_KEY = 'punto_croce_autosave';
const THEME_KEY = 'punto_croce_theme';
const PROJECT_NAME = 'Schema';
const DEFAULT_SCHEMA_PREFIX = `${PROJECT_NAME} `;
let schemaName = `${DEFAULT_SCHEMA_PREFIX}1`;
let schemaNameWasRenamed = false;
let isDirty = false;
const RULER_SIZE = 25; // Spazio in pixel per i righelli in alto e a sinistra

function updateProjectStatus(status) {
  const statusElement = document.getElementById('projectStatus');
  if (statusElement) statusElement.textContent = status;
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';

  const toggle = document.getElementById('themeToggleBtn');
  if (toggle) {
    const action = isDark ? 'Attiva tema chiaro' : 'Attiva tema scuro';
    toggle.textContent = isDark ? '☀️' : '🌙';
    toggle.setAttribute('aria-label', 'Tema scuro');
    toggle.setAttribute('title', action);
    toggle.setAttribute('aria-pressed', String(isDark));
  }

  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = isDark ? '#111827' : '#2563eb';
}

function initializeTheme() {
  let savedTheme = 'light';
  try {
    savedTheme = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch (e) {
    console.warn('Preferenza del tema non disponibile', e);
  }

  applyTheme(savedTheme);
  const toggle = document.getElementById('themeToggleBtn');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      try {
        localStorage.setItem(THEME_KEY, nextTheme);
      } catch (e) {
        console.warn('Impossibile salvare la preferenza del tema', e);
      }
    });
  }
}

function getSafeFileName(extension) {
  const safeName = schemaName.trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/[. ]+$/, '')
    .trim() || `${DEFAULT_SCHEMA_PREFIX}1`;
  return `${safeName}.${extension}`;
}

function updateSchemaName(value) {
  const nextName = value.trim() || `${DEFAULT_SCHEMA_PREFIX}1`;
  schemaNameWasRenamed = nextName !== schemaName;
  schemaName = nextName;
  autoSaveToLocalStorage();
  updateProjectStatus('Nome modificato - autosalvataggio pagina aggiornato');
}

function markAutosaveAsExported() {
  try {
    const saved = localStorage.getItem(AUTOSAVE_KEY);
    if (!saved) return;
    const state = JSON.parse(saved);
    state.hasUnexportedChanges = false;
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Errore nell\'aggiornamento dello stato di esportazione', e);
  }
}

function getNextSchemaName() {
  if (schemaNameWasRenamed) return `${DEFAULT_SCHEMA_PREFIX}1`;
  const match = schemaName.match(/^Schema (\d+)$/);
  const nextNumber = match ? Number(match[1]) + 1 : 1;
  return `${DEFAULT_SCHEMA_PREFIX}${nextNumber}`;
}

function createNewSchema() {
  if (isDirty) {
    const warningText = document.getElementById('newSchemaWarningText');
    if (warningText) warningText.textContent = `${schemaName} contiene modifiche non ancora salvate in un file JSON.`;
    const modal = document.getElementById('newSchemaModal');
    if (modal) modal.style.display = 'flex';
    return;
  }
  proceedWithNewSchema();
}

function closeNewSchemaModal() {
  const modal = document.getElementById('newSchemaModal');
  if (modal) modal.style.display = 'none';
}

async function exportBeforeNewSchema() {
  closeNewSchemaModal();
  const exported = await exportProjectToLocal();
  if (exported) proceedWithNewSchema();
}

function proceedWithNewSchema() {
  closeNewSchemaModal();
  gridWidth = 30;
  gridHeight = 30;
  cellSize = 15;
  canvasBackgroundColor = '#FFFFFF';
  renderStyle = 'square';
  gridData = {};
  backstitchSegments = [];
  setActiveTool('cross');
  schemaName = getNextSchemaName();
  schemaNameWasRenamed = false;
  isDirty = false;

  const inputW = document.getElementById('gridWidthInput');
  const inputH = document.getElementById('gridHeightInput');
  const schemaNameInput = document.getElementById('schemaNameInput');
  const bgSelect = document.getElementById('backgroundColorSelect');
  const styleSelect = document.getElementById('renderStyleSelect');
  if (inputW) inputW.value = gridWidth;
  if (inputH) inputH.value = gridHeight;
  if (schemaNameInput) schemaNameInput.value = schemaName;
  if (bgSelect) bgSelect.value = canvasBackgroundColor;
  if (styleSelect) styleSelect.value = renderStyle;
  const bgSwatch = document.getElementById('backgroundSwatch');
  if (bgSwatch) bgSwatch.style.backgroundColor = canvasBackgroundColor;

  try {
    localStorage.removeItem(AUTOSAVE_KEY);
  } catch (e) {
    console.error('Errore nella rimozione del salvataggio automatico', e);
  }
  initCanvas();
  updateProjectStatus('Nuovo schema - nessun autosalvataggio pagina');
}

// Funzione helper per convertire HEX a RGB
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ] : [0, 0, 0];
}

const dmcPalette = [
  { code: '310', name: 'Nero', hex: '#000000', rgb: hexToRgb('#000000') },
  { code: 'BLANC', name: 'Bianco Neve', hex: '#FFFFFF', rgb: hexToRgb('#FFFFFF') },
  { code: '666', name: 'Rosso Brillante', hex: '#E31D2B', rgb: hexToRgb('#E31D2B') },
  { code: '321', name: 'Rosso', hex: '#C71123', rgb: hexToRgb('#C71123') },
  { code: '498', name: 'Rosso Scuro', hex: '#A70C1B', rgb: hexToRgb('#A70C1B') },
  { code: '815', name: 'Garnet / Borgogna', hex: '#770712', rgb: hexToRgb('#770712') },
  { code: '602', name: 'Rosa Cranberry', hex: '#E3337A', rgb: hexToRgb('#E3337A') },
  { code: '605', name: 'Rosa Chiaro', hex: '#FA92BA', rgb: hexToRgb('#FA92BA') },
  { code: '743', name: 'Giallo Medio', hex: '#F3C010', rgb: hexToRgb('#F3C010') },
  { code: '745', name: 'Giallo Chiaro', hex: '#FFE79A', rgb: hexToRgb('#FFE79A') },
  { code: '972', name: 'Giallo Canarino', hex: '#FFBC00', rgb: hexToRgb('#FFBC00') },
  { code: '740', name: 'Arancione', hex: '#FF6F00', rgb: hexToRgb('#FF6F00') },
  { code: '900', name: 'Arancione Scuro', hex: '#D73B00', rgb: hexToRgb('#D73B00') },
  { code: '702', name: 'Verde Erba', hex: '#11A843', rgb: hexToRgb('#11A843') },
  { code: '700', name: 'Verde Brillante', hex: '#008733', rgb: hexToRgb('#008733') },
  { code: '699', name: 'Verde Intenso', hex: '#006B27', rgb: hexToRgb('#006B27') },
  { code: '986', name: 'Verde Foresta', hex: '#17401B', rgb: hexToRgb('#17401B') },
  { code: '826', name: 'Blu Medio', hex: '#4B88B3', rgb: hexToRgb('#4B88B3') },
  { code: '796', name: 'Blu Scuro Royal', hex: '#112C6E', rgb: hexToRgb('#112C6E') },
  { code: '820', name: 'Blu Notte Intenso', hex: '#0A1845', rgb: hexToRgb('#0A1845') },
  { code: '208', name: 'Lilla Scuro', hex: '#83418A', rgb: hexToRgb('#83418A') },
  { code: '209', name: 'Lilla', hex: '#A568A9', rgb: hexToRgb('#A568A9') },
  { code: '211', name: 'Lilla Chiarissimo', hex: '#D9B1DA', rgb: hexToRgb('#D9B1DA') },
  { code: '434', name: 'Marrone Cammello', hex: '#955427', rgb: hexToRgb('#955427') },
  { code: '801', name: 'Marrone Scuro', hex: '#532D11', rgb: hexToRgb('#532D11') },
  { code: '3371', name: 'Marrone Nero', hex: '#1E0E04', rgb: hexToRgb('#1E0E04') },
  { code: '415', name: 'Grigio Perla', hex: '#D3D3D5', rgb: hexToRgb('#D3D3D5') },
  { code: '318', name: 'Grigio Medio', hex: '#9B9B9D', rgb: hexToRgb('#9B9B9D') },
  { code: '413', name: 'Grigio Antracite', hex: '#545456', rgb: hexToRgb('#545456') }
];

const canvas = document.getElementById('crossStitchCanvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('canvasContainer');
const sidebar = document.getElementById('sidebar');

function autoSaveToLocalStorage() {
  const state = {
    gridWidth: gridWidth,
    gridHeight: gridHeight,
    cellSize: cellSize,
    schemaName: schemaName,
    schemaNameWasRenamed: schemaNameWasRenamed,
    hasUnexportedChanges: true,
    canvasBackgroundColor: canvasBackgroundColor,
    renderStyle: renderStyle,
    gridData: gridData,
    backstitchSegments: backstitchSegments,
    updatedAt: new Date().toISOString()
  };
  isDirty = true;

  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state));
    updateProjectStatus('Autosalvataggio pagina aggiornato - scarica lo schema per conservarlo sul dispositivo');
  } catch (e) {
    console.error('Errore nel salvataggio automatico locale', e);
    updateProjectStatus('Autosalvataggio pagina non disponibile');
  }
}

function restoreFromLocalStorage() {
  let saved;
  try {
    saved = localStorage.getItem(AUTOSAVE_KEY);
  } catch (e) {
    console.error('Errore nella lettura del salvataggio automatico', e);
    updateProjectStatus('Autosalvataggio pagina non disponibile');
    return false;
  }

  if (!saved) {
    updateProjectStatus('Nessun autosalvataggio pagina');
    return false;
  }

  try {
    const state = JSON.parse(saved);
    const validDimensions = Number.isInteger(state.gridWidth) &&
      Number.isInteger(state.gridHeight) &&
      state.gridWidth >= 10 && state.gridWidth <= 200 &&
      state.gridHeight >= 10 && state.gridHeight <= 200;
    const validGridData = state.gridData &&
      typeof state.gridData === 'object' &&
      !Array.isArray(state.gridData);

    if (!validDimensions || !validGridData) {
      updateProjectStatus('Autosalvataggio pagina non valido');
      return false;
    }

    gridWidth = state.gridWidth;
    gridHeight = state.gridHeight;
    gridData = state.gridData;
    backstitchSegments = Array.isArray(state.backstitchSegments)
      ? state.backstitchSegments.filter(isValidBackstitchSegment)
      : [];

    if (typeof state.schemaName === 'string' && state.schemaName.trim()) schemaName = state.schemaName.trim();
    schemaNameWasRenamed = state.schemaNameWasRenamed === true;
    isDirty = state.hasUnexportedChanges !== false;
    if (Number.isFinite(state.cellSize) && state.cellSize > 0) cellSize = state.cellSize;
    if (state.canvasBackgroundColor) canvasBackgroundColor = state.canvasBackgroundColor;
    if (state.renderStyle) renderStyle = state.renderStyle;

    const inputW = document.getElementById('gridWidthInput');
    const inputH = document.getElementById('gridHeightInput');
    if (inputW) inputW.value = gridWidth;
    if (inputH) inputH.value = gridHeight;

    const bgSelect = document.getElementById('backgroundColorSelect');
    if (bgSelect) bgSelect.value = canvasBackgroundColor;

    const styleSelect = document.getElementById('renderStyleSelect');
    if (styleSelect) styleSelect.value = renderStyle;

    const schemaNameInput = document.getElementById('schemaNameInput');
    if (schemaNameInput) schemaNameInput.value = schemaName;

    updateProjectStatus('Autosalvataggio pagina ripristinato - verifica o scarica lo schema');
    return true;
  } catch (e) {
    console.error('Errore nel caricamento del salvataggio automatico', e);
    updateProjectStatus('Autosalvataggio pagina non valido');
  }
  return false;
}

function renderPaletteSelect() {
  const select = document.getElementById('dmcSelect');
  if (!select) return;
  select.innerHTML = '';
  
  dmcPalette.forEach((item) => {
    const opt = document.createElement('option');
    opt.value = item.hex;
    opt.textContent = `DMC ${item.code} - ${item.name}`;
    select.appendChild(opt);
  });

  if (dmcPalette.length > 0) {
    onColorSelectChange(dmcPalette[0].hex);
  }
}

function onColorSelectChange(hexValue) {
  selectedColor = hexValue;
  const swatch = document.getElementById('selectedSwatch');
  if (swatch) swatch.style.backgroundColor = hexValue;
}

function onCanvasBackgroundChange(hexValue) {
  canvasBackgroundColor = hexValue;
  const bgSwatch = document.getElementById('backgroundSwatch');
  if (bgSwatch) bgSwatch.style.backgroundColor = hexValue;
  drawGrid();
  autoSaveToLocalStorage();
}

function onRenderStyleChange(style) {
  renderStyle = style;
  drawGrid();
  autoSaveToLocalStorage();
}

function initCanvas() {
  canvas.width = (gridWidth * cellSize) + (RULER_SIZE * 2);
  canvas.height = (gridHeight * cellSize) + (RULER_SIZE * 2);
  drawGrid();
  resetZoomFit();
}

function drawGrid() {
  const gridPixelWidth = gridWidth * cellSize;
  const gridPixelHeight = gridHeight * cellSize;

  // 1. Sfondo completo canvas e area lavoro
  ctx.fillStyle = '#f0f0f0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = canvasBackgroundColor;
  ctx.fillRect(RULER_SIZE, RULER_SIZE, gridPixelWidth, gridPixelHeight);

  // 2. Disegno Crocette / Quadrati (con offset RULER_SIZE)
  if (renderStyle === 'cross') {
  // Impostiamo lo spessore della linea a 3 pixel
  ctx.lineWidth = 3;
  ctx.lineCap = 'round'; // Arrotonda leggermente i tratti per un look migliore
  for (let key in gridData) {
    const [x, y] = key.split(',').map(Number);
    const cellX = RULER_SIZE + (x * cellSize);
    const cellY = RULER_SIZE + (y * cellSize);
    ctx.strokeStyle = gridData[key];
    ctx.beginPath();
    ctx.moveTo(cellX, cellY);
    ctx.lineTo(cellX + cellSize, cellY + cellSize);
    ctx.moveTo(cellX + cellSize, cellY);
    ctx.lineTo(cellX, cellY + cellSize);
    ctx.stroke();
  }
  } else {
    for (let key in gridData) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillStyle = gridData[key];
      ctx.fillRect(RULER_SIZE + (x * cellSize), RULER_SIZE + (y * cellSize), cellSize, cellSize);
    }
  }

  // 2b. Punto scritto (segmenti indipendenti dai punti croce)
  ctx.lineWidth = Math.max(2, Math.round(cellSize * 0.18));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.beginPath();
  ctx.rect(RULER_SIZE, RULER_SIZE, gridPixelWidth, gridPixelHeight);
  ctx.clip();
  backstitchSegments.forEach((segment) => {
    ctx.strokeStyle = segment.color;
    ctx.beginPath();
    ctx.moveTo(RULER_SIZE + (segment.x1 * cellSize), RULER_SIZE + (segment.y1 * cellSize));
    ctx.lineTo(RULER_SIZE + (segment.x2 * cellSize), RULER_SIZE + (segment.y2 * cellSize));
    ctx.stroke();
  });
  if (backstitchDragStart && backstitchDragCurrent) {
    ctx.strokeStyle = selectedColor;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(RULER_SIZE + (backstitchDragStart.x * cellSize), RULER_SIZE + (backstitchDragStart.y * cellSize));
    ctx.lineTo(RULER_SIZE + (backstitchDragCurrent.x * cellSize), RULER_SIZE + (backstitchDragCurrent.y * cellSize));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // 3. Linee Griglia
  ctx.lineWidth = 1;
  ctx.lineCap = 'butt';
  for (let x = 0; x <= gridWidth; x++) {
    const posX = RULER_SIZE + (x * cellSize);
    ctx.strokeStyle = (x % 10 === 0) ? '#000000' : '#e0e0e0';
    ctx.beginPath();
    ctx.moveTo(posX, RULER_SIZE);
    ctx.lineTo(posX, RULER_SIZE + gridPixelHeight);
    ctx.stroke();
  }
  for (let y = 0; y <= gridHeight; y++) {
    const posY = RULER_SIZE + (y * cellSize);
    ctx.strokeStyle = (y % 10 === 0) ? '#000000' : '#e0e0e0';
    ctx.beginPath();
    ctx.moveTo(RULER_SIZE, posY);
    ctx.lineTo(RULER_SIZE + gridPixelWidth, posY);
    ctx.stroke();
  }

  // 4. Disegno fascia dei 4 righelli (Alto, Basso, Sinistra, Destra)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, canvas.width, RULER_SIZE); // Alto
  ctx.fillRect(0, canvas.height - RULER_SIZE, canvas.width, RULER_SIZE); // Basso
  ctx.fillRect(0, 0, RULER_SIZE, canvas.height); // Sinistra
  ctx.fillRect(canvas.width - RULER_SIZE, 0, RULER_SIZE, canvas.height); // Destra

  // Bordi interni di separazione tra righelli e griglia
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.strokeRect(RULER_SIZE, RULER_SIZE, gridPixelWidth, gridPixelHeight);

  // Stile Testo e Tacche
  ctx.fillStyle = '#334155';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // RIGHELLI ORIZZONTALI (Alto & Basso)
  // Saltiamo x == 0 e x == gridWidth per non stampare valori negli angoli
  for (let x = 1; x < gridWidth; x++) {
    const posX = RULER_SIZE + (x * cellSize);
    if (x % 10 === 0) {
      // Testo alto e basso
      ctx.fillText(x.toString(), posX, RULER_SIZE / 2);
      ctx.fillText(x.toString(), posX, canvas.height - (RULER_SIZE / 2));
      
      // Tacche
      ctx.beginPath();
      ctx.moveTo(posX, RULER_SIZE - 4); ctx.lineTo(posX, RULER_SIZE);
      ctx.moveTo(posX, canvas.height - RULER_SIZE); ctx.lineTo(posX, canvas.height - RULER_SIZE + 4);
      ctx.stroke();
    } else if (x % 5 === 0) {
      ctx.beginPath();
      ctx.moveTo(posX, RULER_SIZE - 2); ctx.lineTo(posX, RULER_SIZE);
      ctx.moveTo(posX, canvas.height - RULER_SIZE); ctx.lineTo(posX, canvas.height - RULER_SIZE + 2);
      ctx.stroke();
    }
  }

  // RIGHELLI VERTICALI (Sinistra & Destra)
  // Saltiamo y == 0 e y == gridHeight per non stampare valori negli angoli
  for (let y = 1; y < gridHeight; y++) {
    const posY = RULER_SIZE + (y * cellSize);
    if (y % 10 === 0) {
      // Testo sinistra e destra
      ctx.fillText(y.toString(), RULER_SIZE / 2, posY);
      ctx.fillText(y.toString(), canvas.width - (RULER_SIZE / 2), posY);
      
      // Tacche
      ctx.beginPath();
      ctx.moveTo(RULER_SIZE - 4, posY); ctx.lineTo(RULER_SIZE, posY);
      ctx.moveTo(canvas.width - RULER_SIZE, posY); ctx.lineTo(canvas.width - RULER_SIZE + 4, posY);
      ctx.stroke();
    } else if (y % 5 === 0) {
      ctx.beginPath();
      ctx.moveTo(RULER_SIZE - 2, posY); ctx.lineTo(RULER_SIZE, posY);
      ctx.moveTo(canvas.width - RULER_SIZE, posY); ctx.lineTo(canvas.width - RULER_SIZE + 2, posY);
      ctx.stroke();
    }
  }

  // 5. Copertura neutrale dei 4 Angoli (Senza label)
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, RULER_SIZE, RULER_SIZE); // Top-Left
  ctx.fillRect(canvas.width - RULER_SIZE, 0, RULER_SIZE, RULER_SIZE); // Top-Right
  ctx.fillRect(0, canvas.height - RULER_SIZE, RULER_SIZE, RULER_SIZE); // Bottom-Left
  ctx.fillRect(canvas.width - RULER_SIZE, canvas.height - RULER_SIZE, RULER_SIZE, RULER_SIZE); // Bottom-Right

  ctx.strokeStyle = '#94a3b8';
  ctx.strokeRect(0, 0, RULER_SIZE, RULER_SIZE);
  ctx.strokeRect(canvas.width - RULER_SIZE, 0, RULER_SIZE, RULER_SIZE);
  ctx.strokeRect(0, canvas.height - RULER_SIZE, RULER_SIZE, RULER_SIZE);
  ctx.strokeRect(canvas.width - RULER_SIZE, canvas.height - RULER_SIZE, RULER_SIZE, RULER_SIZE);
}

function changeZoom(delta) {
  currentZoom = Math.min(Math.max(0.2, currentZoom + delta), 3.0);
  applyZoom();
}

function resetZoomFit() {
  const workspace = document.getElementById('workspace');
  if (!workspace) return;
  
  const padding = 40;
  const availableWidth = workspace.clientWidth - padding;
  const availableHeight = workspace.clientHeight - padding;

  const scaleX = availableWidth / canvas.width;
  const scaleY = availableHeight / canvas.height;

  currentZoom = Math.min(scaleX, scaleY);
  currentZoom = Math.min(Math.max(currentZoom, 0.2), 1.5);

  applyZoom();
}

function applyZoom() {
  const scaledWidth = canvas.width * currentZoom;
  const scaledHeight = canvas.height * currentZoom;

  container.style.width = `${scaledWidth}px`;
  container.style.height = `${scaledHeight}px`;

  canvas.style.width = `${scaledWidth}px`;
  canvas.style.height = `${scaledHeight}px`;
}

function resizeGridFromInput() {
  const w = parseInt(document.getElementById('gridWidthInput').value);
  const h = parseInt(document.getElementById('gridHeightInput').value);
  if (w >= 10 && h >= 10 && w <= 200 && h <= 200 && (w * h) <= 10000) {
    gridWidth = w;
    gridHeight = h;
    backstitchSegments = backstitchSegments.filter((segment) =>
      segment.x1 >= 0 && segment.x1 <= gridWidth && segment.y1 >= 0 && segment.y1 <= gridHeight &&
      segment.x2 >= 0 && segment.x2 <= gridWidth && segment.y2 >= 0 && segment.y2 <= gridHeight
    );
    initCanvas();
    autoSaveToLocalStorage();
  } else {
    alert('Dimensioni griglia non valide. Usa valori di larghezza e altezza tra 10 e 200, ma al massimo i punti gestibili sono 10000 (es: 100x100, 50x200, 200x50)');
  }
}

function clearGrid() {
  if (confirm('Sei sicuro di voler svuotare l\'intera griglia?')) {
    gridData = {};
    backstitchSegments = [];
    localStorage.removeItem(AUTOSAVE_KEY);
    isDirty = false;
    drawGrid();
    updateProjectStatus('Griglia vuota - nessun autosalvataggio pagina');
  }
}

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  sidebar.classList.toggle('open');
});

document.getElementById('closeSidebarBtn').addEventListener('click', () => {
  sidebar.classList.remove('open');
});

document.getElementById('schemaNameForm').addEventListener('submit', (e) => {
  e.preventDefault();
  updateSchemaName(document.getElementById('schemaNameInput').value);
});

document.getElementById('schemaNameInput').addEventListener('change', (e) => {
  updateSchemaName(e.target.value);
});

function getCanvasGridPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const canvasX = event.clientX - rect.left;
  const canvasY = event.clientY - rect.top;
  const gridX = (canvasX - (RULER_SIZE * currentZoom)) / (cellSize * currentZoom);
  const gridY = (canvasY - (RULER_SIZE * currentZoom)) / (cellSize * currentZoom);
  return {
    x: Math.max(0, Math.min(gridWidth, Math.round(gridX))),
    y: Math.max(0, Math.min(gridHeight, Math.round(gridY))),
    inside: gridX >= 0 && gridX <= gridWidth && gridY >= 0 && gridY <= gridHeight
  };
}

function eraseBackstitchAt(point) {
  const tolerance = 0.35;
  const before = backstitchSegments.length;
  backstitchSegments = backstitchSegments.filter((segment) => {
    const dx = segment.x2 - segment.x1;
    const dy = segment.y2 - segment.y1;
    const lengthSquared = (dx * dx) + (dy * dy);
    if (lengthSquared === 0) return true;
    const t = Math.max(0, Math.min(1, ((point.x - segment.x1) * dx + (point.y - segment.y1) * dy) / lengthSquared));
    const nearestX = segment.x1 + (t * dx);
    const nearestY = segment.y1 + (t * dy);
    const distance = Math.hypot(point.x - nearestX, point.y - nearestY);
    return distance > tolerance;
  });
  if (backstitchSegments.length !== before) {
    drawGrid();
    autoSaveToLocalStorage();
  }
}

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== undefined && event.button !== 0) return;
  const point = getCanvasGridPoint(event);
  if (!point.inside) return;

  if (textPlacementPending) {
    insertBackstitchTextAt(point.x, point.y);
    return;
  }

  if (activeTool === 'cross') {
    const rect = canvas.getBoundingClientRect();
    const canvasX = event.clientX - rect.left;
    const canvasY = event.clientY - rect.top;
    const cellX = Math.floor((canvasX - (RULER_SIZE * currentZoom)) / (cellSize * currentZoom));
    const cellY = Math.floor((canvasY - (RULER_SIZE * currentZoom)) / (cellSize * currentZoom));
    if (cellX >= 0 && cellX < gridWidth && cellY >= 0 && cellY < gridHeight) {
      gridData[`${cellX},${cellY}`] = selectedColor;
      drawGrid();
      autoSaveToLocalStorage();
    }
    return;
  }

  if (activeTool === 'backstitchErase') {
    eraseBackstitchAt(point);
    return;
  }

  if (activeTool === 'backstitch') {
    backstitchDragStart = { x: point.x, y: point.y };
    backstitchDragCurrent = { x: point.x, y: point.y };
    canvas.setPointerCapture?.(event.pointerId);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (activeTool !== 'backstitch' || !backstitchDragStart) return;
  const point = getCanvasGridPoint(event);
  backstitchDragCurrent = point.inside ? { x: point.x, y: point.y } : backstitchDragCurrent;
  drawGrid();
});

canvas.addEventListener('pointerup', (event) => {
  if (activeTool !== 'backstitch' || !backstitchDragStart) return;
  const point = getCanvasGridPoint(event);
  const end = point.inside ? point : backstitchDragCurrent;
  if (end && (end.x !== backstitchDragStart.x || end.y !== backstitchDragStart.y)) {
    backstitchSegments.push({
      x1: backstitchDragStart.x,
      y1: backstitchDragStart.y,
      x2: end.x,
      y2: end.y,
      color: selectedColor
    });
    autoSaveToLocalStorage();
  }
  backstitchDragStart = null;
  backstitchDragCurrent = null;
  canvas.releasePointerCapture?.(event.pointerId);
  drawGrid();
});

canvas.addEventListener('pointercancel', () => {
  backstitchDragStart = null;
  backstitchDragCurrent = null;
  drawGrid();
});

window.addEventListener('beforeunload', (e) => {
  if (isDirty && (Object.keys(gridData).length > 0 || backstitchSegments.length > 0)) {
    e.preventDefault();
    e.returnValue = '';
  }
});

window.addEventListener('resize', resetZoomFit);

window.addEventListener('DOMContentLoaded', () => {
  initializeTheme();
  renderPaletteSelect();

  if (restoreFromLocalStorage()) {
    const bgSwatch = document.getElementById('backgroundSwatch');
    if (bgSwatch) bgSwatch.style.backgroundColor = canvasBackgroundColor;
    canvas.width = (gridWidth * cellSize) + (RULER_SIZE * 2);
    canvas.height = (gridHeight * cellSize) + (RULER_SIZE * 2);
    drawGrid();
    resetZoomFit();
  } else {
    // Inizializza il preview del colore di sfondo
    const bgSwatch = document.getElementById('backgroundSwatch');
    if (bgSwatch) bgSwatch.style.backgroundColor = canvasBackgroundColor;
    initCanvas();
    updateProjectStatus('Nessun autosalvataggio pagina');
  }
});

// Funzioni per la modal di conversione foto
function openImageConverterModal() {
  const modal = document.getElementById('imageConverterModal');
  if (modal) modal.style.display = 'flex';
}

function closeImageConverterModal() {
  const modal = document.getElementById('imageConverterModal');
  if (modal) modal.style.display = 'none';
}

function proceedWithImageConversion() {
  closeImageConverterModal();
  const fileInput = document.getElementById('imageLoader');
  if (fileInput) fileInput.click();
}

// Funzioni per la Modal di Aiuto / Help
function openHelpModal() {
  const modal = document.getElementById('helpModal');
  if (modal) modal.style.display = 'flex';
}

function closeHelpModal() {
  const modal = document.getElementById('helpModal');
  if (modal) modal.style.display = 'none';
}

// Controllo prima visita all'avvio dell'applicazione
document.addEventListener('DOMContentLoaded', () => {
  let hasSeenHelp = true;
  try {
    hasSeenHelp = localStorage.getItem('hasSeenHelp') === 'true';
  } catch (e) {
    console.warn('Preferenza della guida non disponibile', e);
  }

  if (!hasSeenHelp) {
    openHelpModal();
    try {
      localStorage.setItem('hasSeenHelp', 'true');
    } catch (e) {
      console.warn('Impossibile salvare la preferenza della guida', e);
    }
  }
});

function setActiveTool(tool) {
  activeTool = tool;
  textPlacementPending = false;
  const tools = {
    cross: document.getElementById('crossToolBtn'),
    backstitch: document.getElementById('backstitchToolBtn'),
    backstitchErase: document.getElementById('backstitchEraseBtn')
  };
  Object.entries(tools).forEach(([name, element]) => {
    if (!element) return;
    const active = name === tool;
    element.classList.toggle('active', active);
    element.setAttribute('aria-pressed', String(active));
  });
  if (canvas) canvas.style.cursor = tool === 'cross' ? 'crosshair' : 'cell';
}

function isValidBackstitchSegment(segment) {
  return segment && typeof segment === 'object' &&
    ['x1', 'y1', 'x2', 'y2'].every((key) => Number.isFinite(segment[key])) &&
    /^#[0-9a-f]{6}$/i.test(segment.color || '');
}

function clearBackstitchSegments() {
  if (backstitchSegments.length > 0 && !confirm('Cancellare tutti i tratti del punto scritto?')) return;
  backstitchSegments = [];
  textPlacementPending = false;
  drawGrid();
  autoSaveToLocalStorage();
}

const BACKSTITCH_ALPHABET = {
  'A': ['01110','10001','10001','11111','10001','10001','10001'],
  'B': ['11110','10001','10001','11110','10001','10001','11110'],
  'C': ['01111','10000','10000','10000','10000','10000','01111'],
  'D': ['11110','10001','10001','10001','10001','10001','11110'],
  'E': ['11111','10000','10000','11110','10000','10000','11111'],
  'F': ['11111','10000','10000','11110','10000','10000','10000'],
  'G': ['01111','10000','10000','10111','10001','10001','01111'],
  'H': ['10001','10001','10001','11111','10001','10001','10001'],
  'I': ['11111','00100','00100','00100','00100','00100','11111'],
  'J': ['00111','00010','00010','00010','10010','10010','01100'],
  'K': ['10001','10010','10100','11000','10100','10010','10001'],
  'L': ['10000','10000','10000','10000','10000','10000','11111'],
  'M': ['10001','11011','10101','10101','10001','10001','10001'],
  'N': ['10001','11001','10101','10011','10001','10001','10001'],
  'O': ['01110','10001','10001','10001','10001','10001','01110'],
  'P': ['11110','10001','10001','11110','10000','10000','10000'],
  'Q': ['01110','10001','10001','10001','10101','10010','01101'],
  'R': ['11110','10001','10001','11110','10100','10010','10001'],
  'S': ['01111','10000','10000','01110','00001','00001','11110'],
  'T': ['11111','00100','00100','00100','00100','00100','00100'],
  'U': ['10001','10001','10001','10001','10001','10001','01110'],
  'V': ['10001','10001','10001','10001','10001','01010','00100'],
  'W': ['10001','10001','10001','10101','10101','10101','01010'],
  'X': ['10001','10001','01010','00100','01010','10001','10001'],
  'Y': ['10001','10001','01010','00100','00100','00100','00100'],
  'Z': ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['10010','10010','10010','11111','00010','00010','00010'],
  '5': ['11111','10000','10000','11110','00001','00001','11110'],
  '6': ['01110','10000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00001','01110'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  '.': ['00000','00000','00000','00000','00000','01100','01100'],
  ',': ['00000','00000','00000','00000','01100','01100','01000'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '_': ['00000','00000','00000','00000','00000','00000','11111'],
  ':': ['00000','01100','01100','00000','01100','01100','00000'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
  '?': ['01110','10001','00001','00110','00100','00000','00100']
};

function addMatrixSegments(matrix, offsetX, offsetY) {
  const segments = [];
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < 5; x++) {
      if (matrix[y][x] !== '1') continue;
      const px = offsetX + x;
      const py = offsetY + y;

      if (px < gridWidth && py < gridHeight) {
        if (x === 0 || matrix[y][x - 1] !== '1') {
          segments.push({ x1: px, y1: py, x2: px + 1, y2: py, color: selectedColor });
        }
        if (y === 0 || matrix[y - 1][x] !== '1') {
          segments.push({ x1: px, y1: py, x2: px, y2: py + 1, color: selectedColor });
        }
        if (x === 4 || matrix[y][x + 1] !== '1') {
          segments.push({ x1: px + 1, y1: py, x2: px + 1, y2: py + 1, color: selectedColor });
        }
        if (y === 6 || matrix[y + 1][x] !== '1') {
          segments.push({ x1: px, y1: py + 1, x2: px + 1, y2: py + 1, color: selectedColor });
        }
      }
    }
  }
  return segments;
}

function insertBackstitchTextAt(originX, originY) {
  const textInput = document.getElementById('backstitchTextInput');
  const text = (textInput ? textInput.value : '').trim().toUpperCase();
  if (!text) {
    alert('Inserisci il testo da posizionare sulla tela.');
    return;
  }

  const xInput = document.getElementById('backstitchXInput');
  const yInput = document.getElementById('backstitchYInput');
  if (xInput) xInput.value = originX;
  if (yInput) yInput.value = originY;

  let cursor = originX;
  text.split('').forEach((character) => {
    const matrix = BACKSTITCH_ALPHABET[character];
    if (matrix) {
      cursor += matrix.length > 0 ? 0 : 6;
      backstitchSegments.push(...addMatrixSegments(matrix, cursor, originY));
    }
    cursor += 6;
  });

  backstitchSegments = backstitchSegments.filter((segment) =>
    segment.x1 >= 0 && segment.x1 <= gridWidth && segment.y1 >= 0 && segment.y1 <= gridHeight &&
    segment.x2 >= 0 && segment.x2 <= gridWidth && segment.y2 >= 0 && segment.y2 <= gridHeight
  );
  textPlacementPending = false;
  drawGrid();
  autoSaveToLocalStorage();
}

function insertBackstitchText() {
  const xInput = document.getElementById('backstitchXInput');
  const yInput = document.getElementById('backstitchYInput');
  const originX = Number.parseInt(xInput ? xInput.value : '2', 10);
  const originY = Number.parseInt(yInput ? yInput.value : '2', 10);
  if (!Number.isInteger(originX) || !Number.isInteger(originY) || originX < 0 || originY < 0) {
    alert('Coordinate testo non valide.');
    return;
  }
  insertBackstitchTextAt(originX, originY);
}

function beginTextPlacementFromCanvas() {
  if (!document.getElementById('backstitchTextInput')?.value.trim()) {
    alert('Inserisci prima il testo da posizionare.');
    return;
  }
  textPlacementPending = true;
  updateProjectStatus('Clicca sulla tela per posizionare il testo');
}
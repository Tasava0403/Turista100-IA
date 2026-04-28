// ============================================================
// BOARD.JS - Tablero visual y renderizado de casillas
// ============================================================

// Board path layout: 60 spaces arranged as per specification
// Row 1 (top): 1-15 (left to right)
// Col right: 16-19 (top to bottom) → actually goes right then down
// Following the specified path from the document

// Grid layout definition: [row, col] for each space 1-60
// The board uses a grid. We'll define each cell's position.
// Path: 1-15 top row left→right, then 16-19 down right column,
// 20-23 going back left, 24-27 down, 28-31 right, 32-35 down,
// 36-49 left, 50-60 up back to start area.

// Board is 16 cols × ~5 rows conceptual
// Let's map: top row 1-15, then spiral

// Actual grid positions (0-indexed row, col):
const CELL_POSITIONS = [
  null, // placeholder for 0
  // Row 0 (top), cols 0..14 → spaces 1-15
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [0, 11], [0, 12], [0, 13], [0, 14],
  // Down right side col 14, rows 1..4 → spaces 16-19
  [1, 14], [2, 14], [3, 14], [4, 14],
  // Left along row 4, cols 13..10 → spaces 20-23
  [4, 13], [4, 12], [4, 11], [4, 10],
  // Down col 10 rows 5..8 → spaces 24-27
  [5, 10], [6, 10], [7, 10], [8, 10],
  // Right along row 8, cols 11..14 → spaces 28-31
  [8, 11], [8, 12], [8, 13], [8, 14],
  // Down col 14, rows 9..12 → spaces 32-35
  [9, 14], [10, 14], [11, 14], [12, 14],
  // Left along row 12, cols 13..0 → spaces 36-49
  [12, 13], [12, 12], [12, 11], [12, 10], [12, 9], [12, 8], [12, 7], [12, 6], [12, 5], [12, 4], [12, 3], [12, 2], [12, 1], [12, 0],
  // Up col 0, rows 11..1 → spaces 50-60
  [11, 0], [10, 0], [9, 0], [8, 0], [7, 0], [6, 0], [5, 0], [4, 0], [3, 0], [2, 0], [1, 0],
];

// Helper to convert hex color to r,g,b string
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
}

function renderBoard(game) {
  const boardEl = document.getElementById('game-board');
  boardEl.innerHTML = '';

  // Find grid extents
  let maxRow = 0, maxCol = 0;
  for (let i = 1; i <= 60; i++) {
    const [r, c] = CELL_POSITIONS[i];
    if (r > maxRow) maxRow = r;
    if (c > maxCol) maxCol = c;
  }

  boardEl.style.gridTemplateRows = `repeat(${maxRow + 1}, 1fr)`;
  boardEl.style.gridTemplateColumns = `repeat(${maxCol + 1}, 1fr)`;

  // Create all grid cells (including empty ones for spacing)
  const grid = [];
  for (let r = 0; r <= maxRow; r++) {
    grid[r] = [];
    for (let c = 0; c <= maxCol; c++) {
      grid[r][c] = null;
    }
  }

  for (let i = 1; i <= 60; i++) {
    grid[CELL_POSITIONS[i][0]][CELL_POSITIONS[i][1]] = i;
  }

  for (let r = 0; r <= maxRow; r++) {
    for (let c = 0; c <= maxCol; c++) {
      const spaceId = grid[r][c];
      const cell = document.createElement('div');
      cell.style.gridRow = r + 1;
      cell.style.gridColumn = c + 1;

      if (spaceId !== null) {
        const space = BOARD_SPACES[spaceId - 1];
        cell.classList.add('board-cell', `type-${space.type}`);
        cell.dataset.spaceId = spaceId;
        cell.id = `cell-${spaceId}`;

        // Color strip for properties
        if (space.type === 'property' && PROPERTIES[space.name]) {
          const prop = PROPERTIES[space.name];
          const color = TERCIA_COLORS[prop.tercia];
          const strip = document.createElement('div');
          strip.className = 'color-strip';
          strip.style.background = `linear-gradient(90deg, ${color}, ${color}99)`;
          cell.appendChild(strip);
          // Subtle dark tint matching the region color
          cell.style.background = `rgba(${hexToRgb(color)}, 0.12)`;
          cell.style.borderColor = `rgba(${hexToRgb(color)}, 0.35)`;
        }

        // Icon area (image placeholder)
        const imgBox = document.createElement('div');
        imgBox.className = 'cell-image';

        const imgSrc = getCellImage(space.type, space.name);
        if (imgSrc) {
          const img = document.createElement('img');
          img.src = imgSrc;
          img.alt = space.name;
          img.className = 'cell-img';
          // Si la imagen falla, muestra emoji de respaldo
          img.onerror = function () {
            this.style.display = 'none';
            const fallback = document.createElement('span');
            fallback.className = 'cell-icon';
            fallback.textContent = getCellFallback(space.type);
            imgBox.appendChild(fallback);
          };
          imgBox.appendChild(img);
        } else {
          const icon = document.createElement('span');
          icon.className = 'cell-icon';
          icon.textContent = getCellFallback(space.type);
          imgBox.appendChild(icon);
        }

        cell.appendChild(imgBox);

        // Name
        const nameEl = document.createElement('div');
        nameEl.className = 'cell-name';
        nameEl.textContent = space.name;
        cell.appendChild(nameEl);

        // Price for properties
        if (space.type === 'property' && PROPERTIES[space.name]) {
          const priceEl = document.createElement('div');
          priceEl.className = 'cell-price';
          priceEl.textContent = `$${PROPERTIES[space.name].price.toLocaleString()}`;
          cell.appendChild(priceEl);
        }

        // Space number
        const numEl = document.createElement('div');
        numEl.className = 'cell-number';
        numEl.textContent = spaceId;
        cell.appendChild(numEl);

        // Owner indicator
        const ownerEl = document.createElement('div');
        ownerEl.className = 'cell-owner';
        ownerEl.id = `owner-${spaceId}`;
        cell.appendChild(ownerEl);

        // Player tokens container
        const tokensEl = document.createElement('div');
        tokensEl.className = 'cell-tokens';
        tokensEl.id = `tokens-${spaceId}`;
        cell.appendChild(tokensEl);

        // Click to buy
        cell.addEventListener('click', () => {
          if (game) game.onCellClick(spaceId);
        });

      } else {
        cell.classList.add('board-cell', 'empty-cell');
      }

      boardEl.appendChild(cell);
    }
  }
}

// En board.js, reemplaza la función getCellIcon completa:

const CELL_IMAGES = {
  // Espaciales especiales
  'Salida': 'img/salida.png',
  'Trampa': 'img/trampa.png',
  'Sorpresa': 'img/sorpresa.png',
  'Calabozo': 'img/calabozo.png',
  'Lobby': 'img/lobby.png',
  'Campamento': 'img/campamento.png',
  'Estación Meteorológica': 'img/estacion.png',

  // Propiedades
  'Triásico': 'img/triasico.png',
  'Jurásico': 'img/jurasico.png',
  'Cretácico': 'img/cretacico.jpg',
  'Rusia': 'img/rusia.jpg',
  'China': 'img/china.png',
  'NorCorea': 'img/no-corea.jpg',
  'EU': 'img/eu.png',
  'Canadá': 'img/canada.jpeg',
  'México': 'img/mexico.jpg',
  'Unión Soviética': 'img/union-sovietica.jpg',
  'Imperio Chino': 'img/imperio-chino.jpg',
  'Alemania Nazi': 'img/alemania.jpeg',
  'Imperio Maya': 'img/imperio-maya.jpg',
  'Imperio Mexica': 'img/imperio-mexica.jpeg',
  'Imperio Tlaxcalteca': 'img/imperio-tlaxcalteca.jpeg',
  'Edad de piedra': 'img/edad-piedra.jpeg',
  'Edad de bronce': 'img/edad-bronce.jpeg',
  'Edad de hierro': 'img/edad-hierro.jpeg',
  'Planeta Tierra': 'img/planeta-tierra.jpg',
  'Marte': 'img/marte.jpg',
  'Saturno': 'img/saturno.jpg',
  'Inglaterra': 'img/inglaterra.jpg',
  'España': 'img/espana.jpg',
  'Portugal': 'img/portugal.jpeg',
  'Templarios': 'img/templarios.jpeg',
  'Romanos': 'img/romanos.jpg',
  'Vikingos': 'img/vikingos.jpg',
  'Amazonas': 'img/amazonas.jpg',
  'Congo': 'img/congo.jpeg',
  'Australia': 'img/australia.jpg',
  'UNAM': 'img/UNAM.jpg',
  'POLI': 'img/IPN.jpg',
  'TEC Pachuca': 'img/pachuca.png',
  'Ayer': 'img/ayer.jpg',
  'Hoy': 'img/hoy.jpg',
  'Mañana': 'img/mañana.jpg',
  'Tuzobus': 'img/tuzobus.jpeg',
  'Metro': 'img/metro.jpg',
  'Taxi': 'img/taxi.jpeg',
  'Era de hielo': 'img/era-hielo.jpg',
  'Antropoceno': 'img/antropoceno.jpeg',
  'Interplanetaria': 'img/interplanetaria.jpeg',
};

// Imagen de respaldo si no existe la imagen de la casilla
const FALLBACK_ICON = {
  'start': '🚀', 'jail': '⛓️', 'neutral': '🏕️',
  'surprise': '🎁', 'trap': '⚠️', 'property': '🏠',
};

function getCellImage(type, name) {
  return CELL_IMAGES[name] || null;
}

function getCellFallback(type) {
  return FALLBACK_ICON[type] || '❓';
}

function updateCellOwner(spaceId, playerIndex) {
  const ownerEl = document.getElementById(`owner-${spaceId}`);
  if (!ownerEl) return;
  if (playerIndex === null) {
    ownerEl.innerHTML = '';
    ownerEl.style.background = 'transparent';
  } else {
    const colors = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12'];
    ownerEl.style.background = colors[playerIndex];
    ownerEl.title = `Propietario: Jugador ${playerIndex + 1}`;
  }
}

// Token shapes: each player gets a unique SVG symbol inspired by board game pieces
const PLAYER_TOKEN_SHAPES = [
  // Player 1: Top hat (classic monopoly-inspired)
  `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="14" width="16" height="3" rx="1"/><rect x="7" y="7" width="10" height="8" rx="1"/><rect x="8" y="5" width="8" height="3" rx="1"/></svg>`,
  // Player 2: Ship / boot
  `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 17l2-8h14l2 8H3z"/><path d="M8 9V6h8v3"/><rect x="10" y="4" width="4" height="3" rx="1"/></svg>`,
  // Player 3: Star
  `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>`,
  // Player 4: Diamond
  `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12,2 22,9 12,22 2,9"/></svg>`,
];

function updatePlayerTokens(players) {
  // Clear all token containers
  document.querySelectorAll('.cell-tokens').forEach(el => el.innerHTML = '');

  players.forEach((player, idx) => {
    if (player.eliminated) return;
    const tokensEl = document.getElementById(`tokens-${player.position}`);
    if (!tokensEl) return;
    const token = document.createElement('div');
    token.className = 'player-token';
    token.style.background = player.color;
    token.style.color = 'white';
    token.innerHTML = PLAYER_TOKEN_SHAPES[idx] || `<span>${idx + 1}</span>`;
    token.title = player.name;
    tokensEl.appendChild(token);
  });
}

function highlightCell(spaceId, highlight) {
  const cell = document.getElementById(`cell-${spaceId}`);
  if (!cell) return;
  if (highlight) {
    cell.classList.add('highlighted');
  } else {
    cell.classList.remove('highlighted');
  }
}

function updateHouseDisplay(spaceId, houseCount) {
  const cell = document.getElementById(`cell-${spaceId}`);
  if (!cell) return;
  let housesEl = cell.querySelector('.cell-houses');
  if (!housesEl) {
    housesEl = document.createElement('div');
    housesEl.className = 'cell-houses';
    cell.appendChild(housesEl);
  }
  housesEl.innerHTML = '';
  if (houseCount === 5) {
    housesEl.innerHTML = '<span class="hotel">🏨</span>';
  } else {
    for (let i = 0; i < houseCount; i++) {
      housesEl.innerHTML += '<span class="house">🏠</span>';
    }
  }
}

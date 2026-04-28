// ============================================================
// GAME.JS - Lógica principal del juego
// ============================================================

const PLAYER_COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12'];
const PLAYER_EMOJIS = ['🔴', '🔵', '🟢', '🟡'];
const STARTING_MONEY = 170000;
const SALARY = 30000;
const TOTAL_SPACES = 60;

class Game {
  constructor(numPlayers) {
    this.numPlayers = numPlayers;
    this.players = [];
    this.currentPlayerIndex = 0;
    this.phase = 'setup'; // setup, play, gameover
    this.turnOrder = [];
    this.allPropertiesSold = false;
    this.messageQueue = [];
    this.pendingAction = null;

    this.initPlayers(numPlayers);
  }

  initPlayers(num) {
    for (let i = 0; i < num; i++) {
      this.players.push({
        index: i,
        name: `Jugador ${i + 1}`,
        money: STARTING_MONEY,
        position: 1, // start at position 1
        color: PLAYER_COLORS[i],
        emoji: PLAYER_EMOJIS[i],
        properties: [],
        skipTurns: 0,
        eliminated: false,
        inJail: false,
        jailTurns: 0,
      });
    }
  }

  get currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  determineTurnOrder() {
    // Each player rolls, highest goes first
    const rolls = this.players.map((p, i) => ({
      playerIndex: i,
      roll: singleRoll(),
    }));
    rolls.sort((a, b) => b.roll - a.roll);
    this.turnOrder = rolls.map(r => r.playerIndex);
    this.currentPlayerIndex = this.turnOrder[0];

    let orderMsg = '🎲 Orden de juego determinado:<br>';
    rolls.forEach((r, rank) => {
      orderMsg += `${rank + 1}º ${this.players[r.playerIndex].name}: ${r.roll}<br>`;
    });
    this.showMessage(orderMsg);
    this.phase = 'play';
    this.updateUI();
    setTimeout(() => this.startTurn(), 600);
  }

  startTurn() {
    const p = this.currentPlayer;
    if (p.skipTurns > 0) {
      p.skipTurns--;
      this.showMessage(`${p.name} pierde este turno. (Quedan: ${p.skipTurns})`);
      this.endTurn();
      return;
    }
    if (p.inJail) {
      p.jailTurns++;
      if (p.jailTurns >= 3) {
        p.inJail = false;
        p.jailTurns = 0;
        this.showMessage(`${p.name} sale del calabozo.`);
      } else {
        this.showMessage(`${p.name} está en el calabozo. (Turno ${p.jailTurns}/3)`);
        this.endTurn();
        return;
      }
    }
    this.updateUI();
    this.showMessage(`Turno de ${p.name}. ¡Lanza los dados!`);
    document.getElementById('roll-btn').disabled = false;
    document.getElementById('build-btn').disabled = false;
  }

  handleDiceRoll(d1, d2, total) {
    const p = this.currentPlayer;
    document.getElementById('roll-btn').disabled = true;
    document.getElementById('build-btn').disabled = true;

    this.showMessage(`${p.name} sacó ${d1} + ${d2} = ${total} 🎲`);
    this.movePlayer(p, total);
  }

  movePlayer(player, steps) {
    if (steps === 0) { this.afterLanding(player); return; }

    const prevPos = player.position;
    let newPos = player.position + steps;

    // Check for passing start (salary)
    if (newPos > TOTAL_SPACES) {
      newPos = newPos - TOTAL_SPACES;
      if (!this.allPropertiesSold) {
        player.money += SALARY;
        this.showMessage(`${player.name} pasó por la Salida. ¡Recibe $${SALARY.toLocaleString()}!`);
      }
    }
    if (newPos < 1) {
      newPos = newPos + TOTAL_SPACES;
    }

    player.position = newPos;
    updatePlayerTokens(this.players);
    this.updatePlayerPanels();

    // Small delay for animation effect
    setTimeout(() => this.afterLanding(player), 500);
  }

  teleportPlayer(player, targetPos) {
    player.position = targetPos;
    updatePlayerTokens(this.players);
    this.afterLanding(player);
  }

  afterLanding(player) {
    const space = BOARD_SPACES[player.position - 1];
    this.showMessage(`${player.name} llegó a: ${space.name} (casilla ${player.position})`);

    switch (space.type) {
      case 'start':
        // Already handled salary in movePlayer
        this.endTurn();
        break;

      case 'property':
        this.handlePropertyLanding(player, space);
        break;

      case 'surprise':
        this.handleSurprise(player);
        break;

      case 'trap':
        this.handleTrap(player);
        break;

      case 'jail':
        this.handleJail(player);
        break;

      case 'neutral':
        this.showMessage(`${player.name} descansa en ${space.name}. Sin efectos.`);
        this.endTurn();
        break;

      default:
        this.endTurn();
    }
  }

  handlePropertyLanding(player, space) {
    const ownerData = getPropertyOwner(space.id, this.players);

    if (!ownerData) {
      // Offer to buy
      const prop = PROPERTIES[space.name];
      if (prop && player.money >= prop.price) {
        this.showBuyDialog(player, space, prop);
      } else if (prop) {
        this.showMessage(`${player.name} no tiene suficiente para comprar ${space.name} ($${prop.price.toLocaleString()}).`);
        this.endTurn();
      } else {
        this.endTurn();
      }
    } else if (ownerData.player === player) {
      this.showMessage(`${player.name} está en su propia propiedad.`);
      this.endTurn();
    } else {
      // Pay rent
      const rent = calculateRent(space, this);
      const propState = ownerData.player.properties.find(pp => pp.spaceId === space.id);
      if (propState && propState.mortgaged) {
        this.showMessage(`${space.name} está hipotecada. No se paga renta.`);
        this.endTurn();
        return;
      }
      this.showMessage(`${player.name} debe pagar $${rent.toLocaleString()} de renta a ${ownerData.player.name}.`);
      if (player.money >= rent) {
        payRent(player, ownerData.player, rent, this);
        this.endTurn();
      } else {
        // Need to mortgage/sell
        this.showMessage(`${player.name} no tiene suficiente dinero. Debe hipotecar o vender propiedades.`);
        this.pendingAction = { type: 'payRent', amount: rent, toPlayer: ownerData.player };
        this.showMortgageDialog(player);
      }
    }
  }

  handleSurprise(player) {
    const card = SURPRISE_CARDS[Math.floor(Math.random() * SURPRISE_CARDS.length)];
    this.showMessage(`🎁 SORPRESA: ${card.text}`);
    card.effect(player, this);
    this.updatePlayerPanels();
    updatePlayerTokens(this.players);
    setTimeout(() => this.endTurn(), 1500);
  }

  handleTrap(player) {
    const card = TRAP_CARDS[Math.floor(Math.random() * TRAP_CARDS.length)];
    this.showMessage(`⚠️ TRAMPA: ${card.text}`);
    card.effect(player, this);
    this.updatePlayerPanels();
    if (player.money < 0) {
      this.handleBankruptcy(player);
    } else {
      setTimeout(() => this.endTurn(), 1500);
    }
  }

  handleJail(player) {
    player.inJail = true;
    player.jailTurns = 0;
    player.skipTurns = 0; // jail overrides skip
    this.showMessage(`⛓️ ${player.name} está en el CALABOZO. Pierde 3 turnos y no puede actuar.`);
    this.endTurn();
  }

  handleBankruptcy(player) {
    // Check if selling all can cover debt
    let totalRecoverable = 0;
    player.properties.forEach(pp => {
      const space = BOARD_SPACES[pp.spaceId - 1];
      const prop = PROPERTIES[space.name];
      if (prop) {
        if (!pp.mortgaged) totalRecoverable += Math.floor(prop.price / 2);
        totalRecoverable += pp.houses * Math.floor(prop.house / 2);
      }
    });

    if (player.money + totalRecoverable <= 0) {
      // Bankrupt!
      this.eliminatePlayer(player);
    } else {
      this.showMortgageDialog(player);
    }
  }

  eliminatePlayer(player) {
    player.eliminated = true;
    player.properties.forEach(pp => {
      pp.mortgaged = false;
      pp.houses = 0;
      updateCellOwner(pp.spaceId, null);
      updateHouseDisplay(pp.spaceId, 0);
    });
    player.properties = [];
    updatePlayerTokens(this.players);
    this.showMessage(`💀 ${player.name} ha sido ELIMINADO.`);
    this.updatePlayerPanels();

    // Check win condition
    const active = this.players.filter(p => !p.eliminated);
    if (active.length === 1) {
      this.showMessage(`🏆 ¡${active[0].name} GANA EL JUEGO!`);
      this.phase = 'gameover';
      document.getElementById('roll-btn').disabled = true;
      document.getElementById('build-btn').disabled = true;
      return;
    }
    this.endTurn();
  }

  endTurn() {
    this.pendingAction = null;
    this.updatePlayerPanels();
    document.getElementById('roll-btn').disabled = true;

    // Check if all properties sold for salary purposes
    const unsold = BOARD_SPACES.filter(s => {
      if (s.type !== 'property') return false;
      return !this.players.some(p => p.properties.some(pp => pp.spaceId === s.id));
    });
    this.allPropertiesSold = unsold.length === 0;

    // Next player
    const orderIdx = this.turnOrder.indexOf(this.currentPlayerIndex);
    let next = (orderIdx + 1) % this.turnOrder.length;
    // Skip eliminated players
    let attempts = 0;
    while (this.players[this.turnOrder[next]].eliminated && attempts < this.numPlayers) {
      next = (next + 1) % this.turnOrder.length;
      attempts++;
    }
    this.currentPlayerIndex = this.turnOrder[next];
    setTimeout(() => this.startTurn(), 800);
  }

  showBuyDialog(player, space, prop) {
    const modal = document.getElementById('buy-modal');
    document.getElementById('buy-prop-name').textContent = space.name;
    document.getElementById('buy-prop-price').textContent = `$${prop.price.toLocaleString()}`;
    document.getElementById('buy-prop-rent').textContent = `$${prop.rent.toLocaleString()}`;
    document.getElementById('buy-prop-house').textContent = `$${prop.house.toLocaleString()}`;
    document.getElementById('buy-prop-color').style.background = TERCIA_COLORS[prop.tercia] || '#999';

    document.getElementById('btn-buy-yes').onclick = () => {
      modal.style.display = 'none';
      buyProperty(player, space, this);
      this.endTurn();
    };
    document.getElementById('btn-buy-no').onclick = () => {
      modal.style.display = 'none';
      this.showMessage(`${player.name} decidió no comprar ${space.name}.`);
      this.endTurn();
    };
    modal.style.display = 'flex';
  }

  showBuildDialog(player) {
    const modal = document.getElementById('build-modal');
    const list = document.getElementById('build-list');
    list.innerHTML = '';

    player.properties.forEach(pp => {
      const space = BOARD_SPACES[pp.spaceId - 1];
      const prop = PROPERTIES[space.name];
      if (!prop || pp.mortgaged) return;

      // Check if owns full tercia
      const allTerciaSpaces = BOARD_SPACES.filter(s => {
        const p2 = PROPERTIES[s.name];
        return p2 && p2.tercia === prop.tercia;
      });
      const ownedTercia = player.properties.filter(pp2 => {
        const s2 = BOARD_SPACES[pp2.spaceId - 1];
        const p2 = PROPERTIES[s2.name];
        return p2 && p2.tercia === prop.tercia;
      });
      const hasFullTercia = ownedTercia.length >= allTerciaSpaces.length;
      if (!hasFullTercia) return;

      const item = document.createElement('div');
      item.className = 'build-item';
      const houseLabel = pp.houses === 5 ? '🏨 Hotel' : `${'🏠'.repeat(pp.houses)} (${pp.houses})`;
      item.innerHTML = `
        <div class="build-item-info">
          <span class="build-color" style="background:${TERCIA_COLORS[prop.tercia]}"></span>
          <strong>${space.name}</strong>
          <span>${houseLabel}</span>
        </div>
        <div class="build-item-actions">
          <button class="btn-small btn-build" onclick="game.buildOnSpace(${pp.spaceId})">+Casa $${prop.house.toLocaleString()}</button>
          <button class="btn-small btn-sell-h" onclick="game.sellHouseOnSpace(${pp.spaceId})">-Vender $${Math.floor(prop.house/2).toLocaleString()}</button>
        </div>`;
      list.appendChild(item);
    });

    if (list.innerHTML === '') {
      list.innerHTML = '<p style="color:#888;text-align:center">No tienes tercias completas para construir.</p>';
    }

    document.getElementById('close-build').onclick = () => { modal.style.display = 'none'; };
    modal.style.display = 'flex';
  }

  showMortgageDialog(player) {
    const modal = document.getElementById('mortgage-modal');
    const list = document.getElementById('mortgage-list');
    list.innerHTML = '';

    player.properties.forEach(pp => {
      const space = BOARD_SPACES[pp.spaceId - 1];
      const prop = PROPERTIES[space.name];
      if (!prop) return;

      const item = document.createElement('div');
      item.className = 'build-item';
      const mortgageVal = Math.floor(prop.price / 2);
      const houseVal = pp.houses > 0 ? Math.floor(prop.house / 2) : 0;

      item.innerHTML = `
        <div class="build-item-info">
          <span class="build-color" style="background:${TERCIA_COLORS[prop.tercia]}"></span>
          <strong>${space.name}</strong>
          <span>${pp.mortgaged ? '⛔ Hipotecada' : `Casas: ${pp.houses}`}</span>
        </div>
        <div class="build-item-actions">
          ${pp.houses > 0 ? `<button class="btn-small btn-sell-h" onclick="game.sellHouseOnSpace(${pp.spaceId}, true)">Vender casa $${houseVal.toLocaleString()}</button>` : ''}
          ${!pp.mortgaged && pp.houses === 0 ? `<button class="btn-small btn-mortgage" onclick="game.mortgageSpace(${pp.spaceId}, true)">Hipotecar $${mortgageVal.toLocaleString()}</button>` : ''}
          ${pp.mortgaged ? `<button class="btn-small btn-unmortgage" onclick="game.unmortgageSpace(${pp.spaceId}, true)">Levantar $${mortgageVal.toLocaleString()}</button>` : ''}
        </div>`;
      list.appendChild(item);
    });

    if (list.innerHTML === '') {
      list.innerHTML = '<p style="color:#888;text-align:center">No tienes propiedades.</p>';
    }

    document.getElementById('close-mortgage').onclick = () => {
      modal.style.display = 'none';
      // After closing, check if debt covered
      if (this.pendingAction && this.pendingAction.type === 'payRent') {
        if (player.money >= this.pendingAction.amount) {
          payRent(player, this.pendingAction.toPlayer, this.pendingAction.amount, this);
          this.endTurn();
        } else {
          this.handleBankruptcy(player);
        }
      }
    };
    modal.style.display = 'flex';
  }

  buildOnSpace(spaceId) {
    buildHouse(this.currentPlayer, spaceId, this);
    this.showBuildDialog(this.currentPlayer);
  }

  sellHouseOnSpace(spaceId, refresh = false) {
    sellHouse(this.currentPlayer, spaceId, this);
    if (refresh) {
      this.showMortgageDialog(this.currentPlayer);
    } else {
      this.showBuildDialog(this.currentPlayer);
    }
  }

  mortgageSpace(spaceId, refresh = false) {
    mortgageProperty(this.currentPlayer, spaceId, this);
    if (refresh) this.showMortgageDialog(this.currentPlayer);
  }

  unmortgageSpace(spaceId, refresh = false) {
    unmortgageProperty(this.currentPlayer, spaceId, this);
    if (refresh) this.showMortgageDialog(this.currentPlayer);
  }

  onCellClick(spaceId) {
    // Show property info on click
    const space = BOARD_SPACES[spaceId - 1];
    const prop = PROPERTIES[space.name];
    if (prop) {
      this.showPropertyInfo(space, prop);
    }
  }

  showPropertyInfo(space, prop) {
    const modal = document.getElementById('info-modal');
    const color = TERCIA_COLORS[prop.tercia];
    document.getElementById('info-modal-content').innerHTML = `
      <div style="background:${color};color:white;padding:12px;border-radius:8px 8px 0 0;margin:-20px -20px 16px;text-align:center;">
        <h2>${space.name}</h2>
        <p>Tercia ${prop.tercia}</p>
      </div>
      <table class="info-table">
        <tr><td>Precio</td><td><strong>$${prop.price.toLocaleString()}</strong></td></tr>
        <tr><td>Renta base</td><td>$${prop.rent.toLocaleString()}</td></tr>
        <tr><td>Costo casa</td><td>$${prop.house.toLocaleString()}</td></tr>
        <tr><td>1 Casa</td><td>$${prop.rents[0].toLocaleString()}</td></tr>
        <tr><td>2 Casas</td><td>$${prop.rents[1].toLocaleString()}</td></tr>
        <tr><td>3 Casas</td><td>$${prop.rents[2].toLocaleString()}</td></tr>
        <tr><td>4 Casas</td><td>$${prop.rents[3].toLocaleString()}</td></tr>
        <tr><td>Hotel</td><td>$${prop.rents[4].toLocaleString()}</td></tr>
      </table>
      <button onclick="document.getElementById('info-modal').style.display='none'" class="btn-close-info">Cerrar</button>
    `;
    modal.style.display = 'flex';
  }

  showMessage(msg) {
    const log = document.getElementById('game-log');
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = msg;
    log.prepend(entry);
    if (log.children.length > 30) log.removeChild(log.lastChild);
  }

  updatePlayerPanels() {
    this.players.forEach((p, i) => {
      const panel = document.getElementById(`player-panel-${i}`);
      if (!panel) return;
      panel.querySelector('.player-money').textContent = `$${p.money.toLocaleString()}`;
      panel.querySelector('.player-props').textContent = `🏠 ${p.properties.length} propiedades`;

      panel.classList.toggle('active-player', i === this.currentPlayerIndex && this.phase === 'play');
      panel.classList.toggle('eliminated', p.eliminated);

      if (p.inJail) {
        panel.querySelector('.player-status').textContent = `⛓️ Calabozo (${p.jailTurns}/3)`;
      } else if (p.skipTurns > 0) {
        panel.querySelector('.player-status').textContent = `⏸️ Pierde ${p.skipTurns} turno(s)`;
      } else {
        panel.querySelector('.player-status').textContent = '';
      }
    });
  }

  updateUI() {
    this.updatePlayerPanels();
    updatePlayerTokens(this.players);

    const turnEl = document.getElementById('current-turn');
    if (turnEl && this.phase === 'play') {
      const p = this.currentPlayer;
      turnEl.textContent = `Turno: ${p.name}`;
      turnEl.style.color = p.color;
    }
  }
}

// Global game instance
let game = null;

function startGame(numPlayers) {
  document.getElementById('setup-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'flex';

  game = new Game(numPlayers);
  renderBoard(game);
  updatePlayerTokens(game.players);
  buildPlayerPanels(game.players);
  initDice();

  // Determine turn order
  game.determineTurnOrder();

  // Button events
  document.getElementById('roll-btn').addEventListener('click', () => {
    if (game.phase !== 'play') return;
    rollDice((d1, d2, total) => game.handleDiceRoll(d1, d2, total));
  });

  document.getElementById('build-btn').addEventListener('click', () => {
    if (game.phase !== 'play') return;
    game.showBuildDialog(game.currentPlayer);
  });

  document.getElementById('mortgage-btn').addEventListener('click', () => {
    if (game.phase !== 'play') return;
    game.showMortgageDialog(game.currentPlayer);
  });
}

function buildPlayerPanels(players) {
  ['tl','tr','bl','br'].forEach((pos, i) => {
    const panel = document.getElementById(`panel-${pos}`);
    if (!panel) return;
    if (i >= players.length) { panel.style.display = 'none'; return; }

    const p = players[i];
    panel.id = `player-panel-${i}`;
    panel.innerHTML = `
      <div class="panel-header" style="color:${p.color}">
        ${p.emoji} ${p.name}
      </div>
      <div class="player-money">$${p.money.toLocaleString()}</div>
      <div class="player-props">🏠 0 propiedades</div>
      <div class="player-status"></div>
    `;
  });
}

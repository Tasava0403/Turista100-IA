// ============================================================
// GAME.JS - v2.0 — bugfixes, calabozo, animación, toasts
// ============================================================

const PANEL_TOKEN_SHAPES = [
  `<svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;vertical-align:middle"><rect x="4" y="14" width="16" height="3" rx="1"/><rect x="7" y="7" width="10" height="8" rx="1"/><rect x="8" y="5" width="8" height="3" rx="1"/></svg>`,
  `<svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;vertical-align:middle"><path d="M3 17l2-8h14l2 8H3z"/><path d="M8 9V6h8v3"/><rect x="10" y="4" width="4" height="3" rx="1"/></svg>`,
  `<svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;vertical-align:middle"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>`,
  `<svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;vertical-align:middle"><polygon points="12,2 22,9 12,22 2,9"/></svg>`,
];
const PLAYER_COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12'];
const PLAYER_EMOJIS = ['🔴', '🔵', '🟢', '🟡'];
const STARTING_MONEY = 170000;
const SALARY = 30000;
const TOTAL_SPACES = 60;
const JAIL_FINE = 20000;
const MOVE_STEP_DELAY = 220;

class Game {
  constructor(numPlayers) {
    this.numPlayers = numPlayers;
    this.players = [];
    this.currentPlayerIndex = 0;
    this.phase = 'setup';
    this.turnOrder = [];
    this.allPropertiesSold = false;
    this.pendingAction = null;
    this.doublesCount = 0;
    this.lastRollWasDouble = false;
    this.initPlayers(numPlayers);
  }

  initPlayers(num) {
    for (let i = 0; i < num; i++) {
      this.players.push({
        index: i,
        name: `Jugador ${i + 1}`,
        money: STARTING_MONEY,
        position: 1,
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

  get currentPlayer() { return this.players[this.currentPlayerIndex]; }

  // ── TURNO ──────────────────────────────────────────────────

  determineTurnOrder() {
    const rolls = this.players.map((p, i) => ({ playerIndex: i, roll: singleRoll() }));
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
    this.doublesCount = 0;
    this.lastRollWasDouble = false;

    if (p.skipTurns > 0) {
      p.skipTurns--;
      this.showMessage(`${p.name} pierde este turno. (Quedan: ${p.skipTurns})`);
      showToast(`⏸️ ${p.name} pierde su turno`, 'warn');
      this.endTurn();
      return;
    }
    if (p.inJail) {
      this.showJailDialog(p);
      return;
    }
    this.updateUI();
    this.showMessage(`Turno de ${p.name}. ¡Lanza los dados!`);
    document.getElementById('roll-btn').disabled = false;
    document.getElementById('build-btn').disabled = false;
    document.getElementById('mortgage-btn').disabled = false;
  }

  // ── DADOS + DOBLES ─────────────────────────────────────────

  handleDiceRoll(d1, d2, total) {
    const p = this.currentPlayer;
    const isDouble = d1 === d2;
    document.getElementById('roll-btn').disabled = true;
    document.getElementById('build-btn').disabled = true;
    document.getElementById('mortgage-btn').disabled = true;

    this.showMessage(`${p.name} sacó ${d1} + ${d2} = ${total}${isDouble ? ' 🎯 ¡DOBLES!' : ' 🎲'}`);

    if (isDouble) {
      this.doublesCount++;
      if (this.doublesCount >= 3) {
        showToast('🚨 ¡3 dobles seguidos! Al calabozo', 'danger');
        this.showMessage(`${p.name} sacó 3 dobles seguidos. ¡Al calabozo!`);
        this.sendToJail(p);
        return;
      }
      this.lastRollWasDouble = true;
      showToast('🎯 ¡Dobles! Vuelves a tirar', 'success');
    } else {
      this.lastRollWasDouble = false;
    }
    this.animateMove(p, total);
  }

  // ── ANIMACIÓN CASILLA POR CASILLA ──────────────────────────

  animateMove(player, steps) {
    if (steps === 0) { this.afterLanding(player); return; }
    const direction = steps > 0 ? 1 : -1;
    const absSteps = Math.abs(steps);
    let stepsDone = 0;
    highlightCell(player.position, false);

    const moveOne = () => {
      stepsDone++;
      let newPos = player.position + direction;
      if (newPos > TOTAL_SPACES) {
        newPos = 1;
        if (!this.allPropertiesSold) {
          player.money += SALARY;
          this.updatePlayerPanels();
          this.showMessage(`${player.name} pasó por la Salida. ¡Recibe $${SALARY.toLocaleString()}!`);
          showMoneyFloat(player.position, `+$${SALARY.toLocaleString()}`, 'positive');
        }
      } else if (newPos < 1) {
        newPos = TOTAL_SPACES;
      }
      player.position = newPos;
      updatePlayerTokens(this.players);
      highlightCell(newPos, true);

      if (stepsDone < absSteps) {
        setTimeout(moveOne, MOVE_STEP_DELAY);
      } else {
        setTimeout(() => {
          highlightCell(newPos, false);
          this.afterLanding(player);
        }, MOVE_STEP_DELAY);
      }
    };
    moveOne();
  }

  movePlayer(player, steps) { this.animateMove(player, steps); }

  teleportPlayer(player, targetPos) {
    highlightCell(player.position, false);
    player.position = targetPos;
    updatePlayerTokens(this.players);
    highlightCell(targetPos, true);
    setTimeout(() => { highlightCell(targetPos, false); this.afterLanding(player); }, 400);
  }

  // ── ATERRIZAJE ─────────────────────────────────────────────

  afterLanding(player) {
    this.updatePlayerPanels();
    const space = BOARD_SPACES[player.position - 1];
    this.showMessage(`${player.name} llegó a: <strong>${space.name}</strong> (casilla ${player.position})`);
    switch (space.type) {
      case 'start':    this.endTurn(); break;
      case 'property': this.handlePropertyLanding(player, space); break;
      case 'surprise': this.handleSurprise(player); break;
      case 'trap':     this.handleTrap(player); break;
      case 'jail':     this.sendToJail(player); break;
      case 'neutral':
        showToast('🏕️ Casilla neutral', 'info');
        this.showMessage(`${player.name} descansa en ${space.name}. Sin efectos.`);
        this.endTurn();
        break;
      default: this.endTurn();
    }
  }

  // ── PROPIEDADES ────────────────────────────────────────────

  handlePropertyLanding(player, space) {
    const ownerData = getPropertyOwner(space.id, this.players);
    if (!ownerData) {
      const prop = PROPERTIES[space.name];
      if (prop && player.money >= prop.price) {
        this.showBuyDialog(player, space, prop);
      } else if (prop) {
        this.showMessage(`${player.name} no tiene suficiente para comprar ${space.name}.`);
        showToast('💸 Sin fondos para comprar', 'warn');
        this.endTurn();
      } else { this.endTurn(); }
    } else if (ownerData.player === player) {
      this.showMessage(`${player.name} está en su propia propiedad.`);
      this.endTurn();
    } else {
      const propState = ownerData.player.properties.find(pp => pp.spaceId === space.id);
      if (propState && propState.mortgaged) {
        this.showMessage(`${space.name} está hipotecada. No se paga renta.`);
        this.endTurn();
        return;
      }
      const rent = calculateRent(space, this);
      this.showMessage(`${player.name} debe pagar $${rent.toLocaleString()} de renta a ${ownerData.player.name}.`);
      showToast(`🏠 Renta: $${rent.toLocaleString()} → ${ownerData.player.name}`, 'danger');
      if (player.money >= rent) {
        payRent(player, ownerData.player, rent, this);
        showMoneyFloat(space.id, `-$${rent.toLocaleString()}`, 'negative');
        this.endTurn();
      } else {
        this.showMessage(`${player.name} no tiene suficiente dinero. Debe hipotecar o vender.`);
        this.pendingAction = { type: 'payRent', amount: rent, toPlayer: ownerData.player };
        this.showMortgageDialog(player);
      }
    }
  }

  // ── CARTAS ─────────────────────────────────────────────────

  handleSurprise(player) {
    const card = SURPRISE_CARDS[Math.floor(Math.random() * SURPRISE_CARDS.length)];
    this.showMessage(`🎁 <strong>SORPRESA:</strong> ${card.text}`);
    showToast(`🎁 ${card.text}`, 'success');
    card.effect(player, this);
    this.updatePlayerPanels();
    updatePlayerTokens(this.players);
    setTimeout(() => this.endTurn(), 1800);
  }

  handleTrap(player) {
    const card = TRAP_CARDS[Math.floor(Math.random() * TRAP_CARDS.length)];
    this.showMessage(`⚠️ <strong>TRAMPA:</strong> ${card.text}`);
    showToast(`⚠️ ${card.text}`, 'danger');
    card.effect(player, this);
    this.updatePlayerPanels();
    updatePlayerTokens(this.players);
    if (player.money < 0) setTimeout(() => this.handleBankruptcy(player), 1000);
    else setTimeout(() => this.endTurn(), 1800);
  }

  // BUG FIX: collectFromAll implementado
  collectFromAll(beneficiary, amount) {
    let collected = 0;
    this.players.forEach(p => {
      if (p === beneficiary || p.eliminated) return;
      p.money -= amount;
      beneficiary.money += amount;
      collected += amount;
      showMoneyFloat(p.position, `-$${amount.toLocaleString()}`, 'negative');
      if (p.money < 0) this.handleBankruptcy(p);
    });
    showMoneyFloat(beneficiary.position, `+$${collected.toLocaleString()}`, 'positive');
    this.updatePlayerPanels();
  }

  // ── CALABOZO ───────────────────────────────────────────────

  sendToJail(player) {
    player.inJail = true;
    player.jailTurns = 0;
    player.skipTurns = 0;
    player.position = 30;
    updatePlayerTokens(this.players);
    this.showMessage(`⛓️ ${player.name} fue enviado al CALABOZO.`);
    showToast('⛓️ ¡Al calabozo!', 'danger');
    this.endTurn();
  }

  handleJail(player) { this.sendToJail(player); }

  showJailDialog(player) {
    let modal = document.getElementById('jail-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'jail-modal';
      modal.innerHTML = `
        <div class="modal-box" style="text-align:center">
          <h3>⛓️ En el Calabozo</h3>
          <p id="jail-turn-info" style="margin:12px 0;color:var(--text-mid);font-size:0.95rem"></p>
          <p style="margin-bottom:20px;font-size:0.85rem;color:var(--text-mid)">
            Puedes pagar la fianza para salir ahora, o esperar hasta 3 turnos.
          </p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
            <button class="btn-yes" id="jail-pay-btn">💰 Pagar $${JAIL_FINE.toLocaleString()}</button>
            <button class="btn-no" id="jail-wait-btn">⏳ Esperar turno</button>
          </div>
        </div>`;
      document.body.appendChild(modal);
    }

    player.jailTurns++;
    document.getElementById('jail-turn-info').textContent = `Turno ${player.jailTurns} de 3 en el calabozo.`;

    document.getElementById('jail-pay-btn').onclick = () => {
      if (player.money >= JAIL_FINE) {
        player.money -= JAIL_FINE;
        player.inJail = false;
        player.jailTurns = 0;
        modal.style.display = 'none';
        this.showMessage(`${player.name} pagó $${JAIL_FINE.toLocaleString()} y salió del calabozo.`);
        showToast('💰 Fianza pagada. ¡Libre!', 'success');
        this.updatePlayerPanels();
        this.updateUI();
        document.getElementById('roll-btn').disabled = false;
        document.getElementById('build-btn').disabled = false;
        document.getElementById('mortgage-btn').disabled = false;
      } else {
        showToast(`💸 No tienes $${JAIL_FINE.toLocaleString()}`, 'warn');
      }
    };

    document.getElementById('jail-wait-btn').onclick = () => {
      modal.style.display = 'none';
      if (player.jailTurns >= 3) {
        player.inJail = false;
        player.jailTurns = 0;
        this.showMessage(`${player.name} cumplió su tiempo y sale del calabozo.`);
        showToast('🔓 Saliste del calabozo', 'info');
        this.updateUI();
        document.getElementById('roll-btn').disabled = false;
        document.getElementById('build-btn').disabled = false;
        document.getElementById('mortgage-btn').disabled = false;
      } else {
        this.showMessage(`${player.name} espera en el calabozo. (Turno ${player.jailTurns}/3)`);
        this.endTurn();
      }
    };

    modal.style.display = 'flex';
    this.updatePlayerPanels();
  }

  // ── BANCARROTA ─────────────────────────────────────────────

  handleBankruptcy(player) {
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
      this.eliminatePlayer(player);
    } else {
      showToast(`⚠️ ${player.name} está en números rojos`, 'warn');
      this.showMortgageDialog(player);
    }
  }

  eliminatePlayer(player) {
    player.eliminated = true;
    player.properties.forEach(pp => {
      pp.mortgaged = false; pp.houses = 0;
      updateCellOwner(pp.spaceId, null);
      updateHouseDisplay(pp.spaceId, 0);
    });
    player.properties = [];
    updatePlayerTokens(this.players);
    this.showMessage(`💀 <strong>${player.name} ha sido ELIMINADO.</strong>`);
    showToast(`💀 ${player.name} eliminado`, 'danger');
    this.updatePlayerPanels();

    const active = this.players.filter(p => !p.eliminated);
    if (active.length === 1) { this.showVictoryScreen(active[0]); return; }
    this.endTurn();
  }

  showVictoryScreen(winner) {
    this.phase = 'gameover';
    document.getElementById('roll-btn').disabled = true;
    document.getElementById('build-btn').disabled = true;
    document.getElementById('mortgage-btn').disabled = true;

    const stats = [...this.players].sort((a, b) =>
      (a.eliminated === b.eliminated) ? b.money - a.money : a.eliminated ? 1 : -1
    );
    const statsHTML = stats.map(s => `
      <tr style="opacity:${s.eliminated ? 0.5 : 1}">
        <td>${s.emoji} <span style="color:${s.color};font-weight:700">${s.name}</span></td>
        <td>$${s.money.toLocaleString()}</td>
        <td>${s.properties.length} 🏠</td>
        <td>${s.eliminated ? '💀' : '🏆'}</td>
      </tr>`).join('');

    let modal = document.getElementById('victory-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'victory-modal';
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="modal-box" style="text-align:center;max-width:480px">
        <div style="font-size:3rem;margin-bottom:8px">🏆</div>
        <h2 style="font-family:'Cinzel Decorative',serif;color:var(--board-border);margin-bottom:4px">¡${winner.name} gana!</h2>
        <p style="color:var(--text-mid);margin-bottom:20px">El gran turista mundial</p>
        <h3 style="font-family:'Cinzel Decorative',serif;font-size:0.9rem;margin-bottom:10px">📊 Resultados Finales</h3>
        <table class="info-table" style="margin-bottom:16px">
          <thead><tr>
            <th style="text-align:left;padding:4px 8px;font-size:0.8rem;color:var(--text-mid)">Jugador</th>
            <th style="font-size:0.8rem;color:var(--text-mid)">Dinero</th>
            <th style="font-size:0.8rem;color:var(--text-mid)">Props</th>
            <th style="font-size:0.8rem;color:var(--text-mid)">Estado</th>
          </tr></thead>
          <tbody>${statsHTML}</tbody>
        </table>
        <button class="btn-yes" onclick="location.reload()" style="width:100%">🔄 Jugar de nuevo</button>
      </div>`;
    modal.style.display = 'flex';
    this.showMessage(`🏆 ¡${winner.name} GANA EL JUEGO!`);
    showToast(`🏆 ¡${winner.name} gana!`, 'success');
  }

  // ── FIN DE TURNO ───────────────────────────────────────────

  endTurn() {
    this.pendingAction = null;
    this.updatePlayerPanels();
    document.getElementById('roll-btn').disabled = true;
    document.getElementById('build-btn').disabled = true;
    document.getElementById('mortgage-btn').disabled = true;

    if (this.lastRollWasDouble && this.phase === 'play') {
      this.lastRollWasDouble = false;
      const p = this.currentPlayer;
      if (!p.eliminated && !p.inJail) {
        setTimeout(() => {
          this.updateUI();
          this.showMessage(`🎯 Dobles: ${p.name} vuelve a tirar.`);
          document.getElementById('roll-btn').disabled = false;
          document.getElementById('build-btn').disabled = false;
          document.getElementById('mortgage-btn').disabled = false;
        }, 800);
        return;
      }
    }

    const unsold = BOARD_SPACES.filter(s => {
      if (s.type !== 'property') return false;
      return !this.players.some(p => p.properties.some(pp => pp.spaceId === s.id));
    });
    this.allPropertiesSold = unsold.length === 0;

    // Find position of current player in turn order
    let orderIdx = this.turnOrder.indexOf(this.currentPlayerIndex);
    if (orderIdx === -1) orderIdx = 0; // safety fallback
    let next = (orderIdx + 1) % this.turnOrder.length;
    let attempts = 0;
    while (this.players[this.turnOrder[next]].eliminated && attempts < this.turnOrder.length) {
      next = (next + 1) % this.turnOrder.length;
      attempts++;
    }
    this.currentPlayerIndex = this.turnOrder[next];
    this.doublesCount = 0;
    setTimeout(() => this.startTurn(), 800);
  }

  // ── DIÁLOGOS ───────────────────────────────────────────────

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
      showMoneyFloat(space.id, `-$${prop.price.toLocaleString()}`, 'negative');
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
      const allTerciaSpaces = BOARD_SPACES.filter(s => { const p2 = PROPERTIES[s.name]; return p2 && p2.tercia === prop.tercia; });
      const ownedTercia = player.properties.filter(pp2 => { const s2 = BOARD_SPACES[pp2.spaceId - 1]; const p2 = PROPERTIES[s2.name]; return p2 && p2.tercia === prop.tercia; });
      if (ownedTercia.length < allTerciaSpaces.length) return;

      const item = document.createElement('div');
      item.className = 'build-item';
      const houseLabel = pp.houses === 5 ? '🏨 Hotel' : `${'🏠'.repeat(pp.houses)} (${pp.houses})`;
      item.innerHTML = `
        <div class="build-item-info">
          <span class="build-color" style="background:${TERCIA_COLORS[prop.tercia]}"></span>
          <strong>${space.name}</strong><span>${houseLabel}</span>
        </div>
        <div class="build-item-actions">
          <button class="btn-small btn-build" onclick="game.buildOnSpace(${pp.spaceId})">+Casa $${prop.house.toLocaleString()}</button>
          <button class="btn-small btn-sell-h" onclick="game.sellHouseOnSpace(${pp.spaceId})">-Vender $${Math.floor(prop.house/2).toLocaleString()}</button>
        </div>`;
      list.appendChild(item);
    });

    if (list.innerHTML === '') list.innerHTML = '<p style="color:#888;text-align:center">No tienes tercias completas para construir.</p>';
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

    if (list.innerHTML === '') list.innerHTML = '<p style="color:#888;text-align:center">No tienes propiedades.</p>';
    document.getElementById('close-mortgage').onclick = () => {
      modal.style.display = 'none';
      if (this.pendingAction && this.pendingAction.type === 'payRent') {
        const pa = this.pendingAction;
        if (player.money >= pa.amount) {
          payRent(player, pa.toPlayer, pa.amount, this);
          this.pendingAction = null;
          this.endTurn();
        } else { this.handleBankruptcy(player); }
      }
    };
    modal.style.display = 'flex';
  }

  buildOnSpace(spaceId) { buildHouse(this.currentPlayer, spaceId, this); this.showBuildDialog(this.currentPlayer); }
  sellHouseOnSpace(spaceId, refresh = false) { sellHouse(this.currentPlayer, spaceId, this); if (refresh) this.showMortgageDialog(this.currentPlayer); else this.showBuildDialog(this.currentPlayer); }
  mortgageSpace(spaceId, refresh = false) { mortgageProperty(this.currentPlayer, spaceId, this); if (refresh) this.showMortgageDialog(this.currentPlayer); }
  unmortgageSpace(spaceId, refresh = false) { unmortgageProperty(this.currentPlayer, spaceId, this); if (refresh) this.showMortgageDialog(this.currentPlayer); }

  onCellClick(spaceId) {
    const space = BOARD_SPACES[spaceId - 1];
    const prop = PROPERTIES[space.name];
    if (prop) this.showPropertyInfo(space, prop);
  }

  showPropertyInfo(space, prop) {
    const ownerData = getPropertyOwner(space.id, this.players);
    const ownerLine = ownerData ? `<tr><td>Dueño</td><td><strong style="color:${ownerData.player.color}">${ownerData.player.name}</strong></td></tr>` : '';
    const modal = document.getElementById('info-modal');
    const color = TERCIA_COLORS[prop.tercia];
    document.getElementById('info-modal-content').innerHTML = `
      <div style="background:${color};color:white;padding:12px;border-radius:8px 8px 0 0;margin:-24px -24px 16px;text-align:center;">
        <h2 style="font-family:'Cinzel Decorative',serif;font-size:1.1rem">${space.name}</h2>
        <p style="font-size:0.85rem;opacity:0.9">Tercia ${prop.tercia}</p>
      </div>
      <table class="info-table">
        ${ownerLine}
        <tr><td>Precio</td><td><strong>$${prop.price.toLocaleString()}</strong></td></tr>
        <tr><td>Renta base</td><td>$${prop.rent.toLocaleString()}</td></tr>
        <tr><td>Tercia completa</td><td>$${(prop.rent*2).toLocaleString()}</td></tr>
        <tr><td>Costo casa</td><td>$${prop.house.toLocaleString()}</td></tr>
        <tr><td>1 Casa</td><td>$${prop.rents[0].toLocaleString()}</td></tr>
        <tr><td>2 Casas</td><td>$${prop.rents[1].toLocaleString()}</td></tr>
        <tr><td>3 Casas</td><td>$${prop.rents[2].toLocaleString()}</td></tr>
        <tr><td>4 Casas</td><td>$${prop.rents[3].toLocaleString()}</td></tr>
        <tr><td>Hotel</td><td>$${prop.rents[4].toLocaleString()}</td></tr>
        <tr><td>Hipoteca</td><td>$${Math.floor(prop.price/2).toLocaleString()}</td></tr>
      </table>
      <button onclick="document.getElementById('info-modal').style.display='none'" class="btn-close-info">Cerrar</button>`;
    modal.style.display = 'flex';
  }

  showMessage(msg, type) {
    const log = document.getElementById('game-log');
    const entry = document.createElement('div');
    // Auto-detect category from message content
    let cat = type || 'move';
    if (!type) {
      if (msg.includes('$') && (msg.includes('pagó') || msg.includes('compró') || msg.includes('recibe') || msg.includes('Recibe') || msg.includes('renta') || msg.includes('hipotec') || msg.includes('Bonificación') || msg.includes('Tesoro') || msg.includes('Impuesto') || msg.includes('Multa') || msg.includes('Paga') || msg.includes('cobra'))) cat = 'money';
      else if (msg.includes('SORPRESA') || msg.includes('TRAMPA') || msg.includes('calabozo') || msg.includes('Calabozo') || msg.includes('ELIMINADO') || msg.includes('gana') || msg.includes('dobles') || msg.includes('Dobles')) cat = 'event';
      else cat = 'move';
    }
    const icons = { money: '💰', move: '🎲', event: '⚡' };
    entry.className = `log-entry log-${cat}`;
    entry.dataset.type = cat;
    entry.innerHTML = `<span class="log-cat-icon">${icons[cat]}</span><span class="log-text">${msg}</span>`;
    log.prepend(entry);
    if (log.children.length > 60) log.removeChild(log.lastChild);
    // Apply current filter
    const activeFilter = document.querySelector('.log-filter-btn.active');
    if (activeFilter && activeFilter.dataset.type !== 'all' && activeFilter.dataset.type !== cat) {
      entry.style.display = 'none';
    }
  }

  updatePlayerPanels() {
    this.players.forEach((p, i) => {
      const card = document.getElementById(`player-panel-${i}`);
      if (!card) return;
      const isActive = i === this.currentPlayerIndex && this.phase === 'play';
      card.classList.toggle('active-player', isActive);
      card.classList.toggle('eliminated', p.eliminated);

      const moneyEl = document.getElementById(`money-${i}`);
      if (moneyEl) {
        moneyEl.textContent = `$${p.money.toLocaleString()}`;
        moneyEl.style.color = p.money < 0 ? '#ff6b6b' : '#4ddb8a';
      }
      const propsEl = document.getElementById(`props-${i}`);
      if (propsEl) propsEl.textContent = `🏠 ${p.properties.length} propiedades`;

      const badgeEl = document.getElementById(`turn-badge-${i}`);
      if (badgeEl) badgeEl.textContent = isActive ? '▶ Tu turno' : '';

      const statusEl = document.getElementById(`status-${i}`);
      if (statusEl) {
        if (p.eliminated) statusEl.textContent = '💀 Eliminado';
        else if (p.inJail) statusEl.textContent = `⛓️ Calabozo (${p.jailTurns}/3)`;
        else if (p.skipTurns > 0) statusEl.textContent = `⏸️ Pierde ${p.skipTurns} turno(s)`;
        else statusEl.textContent = '';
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

// ── TOAST NOTIFICATIONS ────────────────────────────────────────

function showToast(msg, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('toast-show'));
  setTimeout(() => {
    toast.classList.remove('toast-show');
    toast.classList.add('toast-hide');
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

// ── MONEY FLOAT ANIMATION ──────────────────────────────────────

function showMoneyFloat(spaceId, text, type) {
  const cell = document.getElementById(`cell-${spaceId}`);
  if (!cell) return;
  const float = document.createElement('div');
  float.className = `money-float money-${type}`;
  float.textContent = text;
  document.body.appendChild(float);
  const rect = cell.getBoundingClientRect();
  float.style.left = `${rect.left + rect.width / 2}px`;
  float.style.top = `${rect.top}px`;
  requestAnimationFrame(() => float.classList.add('money-float-animate'));
  setTimeout(() => float.remove(), 1200);
}

// ── GLOBAL ─────────────────────────────────────────────────────

let game = null;

function startGame(numPlayers) {
  document.getElementById('setup-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'flex';
  game = new Game(numPlayers);
  renderBoard(game);
  updatePlayerTokens(game.players);
  buildPlayerPanels(game.players);
  initDice();
  game.determineTurnOrder();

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
  const list = document.getElementById('players-list');
  if (!list) return;
  list.innerHTML = '';
  players.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'player-card';
    card.id = `player-panel-${i}`;
    card.innerHTML = `
      <div class="player-card-header">
        <span class="player-card-token" style="background:${p.color}">${PANEL_TOKEN_SHAPES[i] || p.emoji}</span>
        <span class="player-card-name" style="color:${p.color}">${p.name}</span>
        <span class="player-turn-badge" id="turn-badge-${i}"></span>
      </div>
      <div class="player-card-money" id="money-${i}">$${p.money.toLocaleString()}</div>
      <div class="player-card-props" id="props-${i}">🏠 0 propiedades</div>
      <div class="player-card-status" id="status-${i}"></div>`;
    list.appendChild(card);
  });

  // Init log filter buttons
  document.querySelectorAll('.log-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.log-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const type = btn.dataset.type;
      document.querySelectorAll('.log-entry').forEach(entry => {
        entry.style.display = (type === 'all' || entry.dataset.type === type) ? '' : 'none';
      });
    });
  });
}

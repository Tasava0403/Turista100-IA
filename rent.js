// ============================================================
// RENT.JS - Lógica de rentas, compras e hipotecas
// ============================================================

function calculateRent(space, game) {
  const prop = PROPERTIES[space.name];
  if (!prop) return 0;

  const owner = game.players.find(p => p.properties.some(pp => pp.spaceId === space.id));
  if (!owner) return 0;

  const propState = owner.properties.find(pp => pp.spaceId === space.id);
  if (!propState) return 0;

  if (propState.mortgaged) return 0;

  const houses = propState.houses || 0;
  if (houses === 0) {
    // Check if owner has full tercia (all 3 in same tercia)
    const tercia = prop.tercia;
    const terciaSpaces = BOARD_SPACES.filter(s => {
      const p = PROPERTIES[s.name];
      return p && p.tercia === tercia;
    });
    const ownsAll = terciaSpaces.every(s =>
      owner.properties.some(pp => pp.spaceId === s.id && !pp.mortgaged)
    );
    return ownsAll ? prop.rent * 2 : prop.rent;
  }

  return prop.rents[houses - 1];
}

function buyProperty(player, space, game) {
  const prop = PROPERTIES[space.name];
  if (!prop) return false;
  if (player.money < prop.price) {
    game.showMessage(`${player.name} no tiene suficiente dinero para comprar ${space.name}.`);
    return false;
  }
  const alreadyOwned = game.players.some(p => p.properties.some(pp => pp.spaceId === space.id));
  if (alreadyOwned) return false;

  player.money -= prop.price;
  player.properties.push({ spaceId: space.id, name: space.name, houses: 0, mortgaged: false });
  updateCellOwner(space.id, game.players.indexOf(player));
  game.updatePlayerPanels();
  game.showMessage(`${player.name} compró ${space.name} por $${prop.price.toLocaleString()}.`);
  return true;
}

function payRent(fromPlayer, toPlayer, amount, game) {
  fromPlayer.money -= amount;
  toPlayer.money += amount;
  game.updatePlayerPanels();
  game.showMessage(`${fromPlayer.name} pagó $${amount.toLocaleString()} de renta a ${toPlayer.name}.`);
  if (fromPlayer.money < 0) {
    game.handleBankruptcy(fromPlayer);
  }
}

function buildHouse(player, spaceId, game) {
  const space = BOARD_SPACES[spaceId - 1];
  const prop = PROPERTIES[space.name];
  if (!prop) return false;

  const propState = player.properties.find(pp => pp.spaceId === spaceId);
  if (!propState || propState.mortgaged) {
    game.showMessage('No puedes construir en esta propiedad.');
    return false;
  }
  if (propState.houses >= 5) {
    game.showMessage('Ya tiene el máximo de mejoras (hotel).');
    return false;
  }

  // Check tercia evenness
  const tercia = prop.tercia;
  const terciaProps = player.properties.filter(pp => {
    const s = BOARD_SPACES[pp.spaceId - 1];
    const p2 = PROPERTIES[s.name];
    return p2 && p2.tercia === tercia;
  });

  // Must own all tercia
  const allTerciaSpaces = BOARD_SPACES.filter(s => {
    const p2 = PROPERTIES[s.name];
    return p2 && p2.tercia === tercia;
  });
  if (terciaProps.length < allTerciaSpaces.length) {
    game.showMessage('Debes ser dueño de toda la tercia para construir.');
    return false;
  }

  const minHouses = Math.min(...terciaProps.map(pp => pp.houses));
  if (propState.houses > minHouses) {
    game.showMessage('Debes construir de forma pareja en la tercia.');
    return false;
  }

  if (player.money < prop.house) {
    game.showMessage('No tienes suficiente dinero para construir.');
    return false;
  }

  player.money -= prop.house;
  propState.houses++;
  updateHouseDisplay(spaceId, propState.houses);
  game.updatePlayerPanels();
  const label = propState.houses === 5 ? 'hotel' : `casa #${propState.houses}`;
  game.showMessage(`${player.name} construyó ${label} en ${space.name}.`);
  return true;
}

function mortgageProperty(player, spaceId, game) {
  const space = BOARD_SPACES[spaceId - 1];
  const prop = PROPERTIES[space.name];
  const propState = player.properties.find(pp => pp.spaceId === spaceId);
  if (!propState || propState.mortgaged) return false;
  if (propState.houses > 0) {
    game.showMessage('Debes vender todas las casas antes de hipotecar.');
    return false;
  }

  const mortgageValue = Math.floor(prop.price / 2);
  player.money += mortgageValue;
  propState.mortgaged = true;

  // Update owner strip to show mortgaged
  const ownerEl = document.getElementById(`owner-${spaceId}`);
  if (ownerEl) ownerEl.style.opacity = '0.4';

  game.updatePlayerPanels();
  game.showMessage(`${player.name} hipotecó ${space.name} por $${mortgageValue.toLocaleString()}.`);
  return true;
}

function unmortgageProperty(player, spaceId, game) {
  const space = BOARD_SPACES[spaceId - 1];
  const prop = PROPERTIES[space.name];
  const propState = player.properties.find(pp => pp.spaceId === spaceId);
  if (!propState || !propState.mortgaged) return false;

  const cost = Math.floor(prop.price / 2);
  if (player.money < cost) {
    game.showMessage('No tienes suficiente para recuperar la hipoteca.');
    return false;
  }

  player.money -= cost;
  propState.mortgaged = false;

  const ownerEl = document.getElementById(`owner-${spaceId}`);
  if (ownerEl) ownerEl.style.opacity = '1';

  game.updatePlayerPanels();
  game.showMessage(`${player.name} recuperó ${space.name} pagando $${cost.toLocaleString()}.`);
  return true;
}

function sellHouse(player, spaceId, game) {
  const space = BOARD_SPACES[spaceId - 1];
  const prop = PROPERTIES[space.name];
  const propState = player.properties.find(pp => pp.spaceId === spaceId);
  if (!propState || propState.houses === 0) return false;

  // Check tercia evenness (sell evenly too)
  const tercia = prop.tercia;
  const terciaProps = player.properties.filter(pp => {
    const s = BOARD_SPACES[pp.spaceId - 1];
    const p2 = PROPERTIES[s.name];
    return p2 && p2.tercia === tercia;
  });
  const maxHouses = Math.max(...terciaProps.map(pp => pp.houses));
  if (propState.houses < maxHouses) {
    game.showMessage('Debes vender de forma pareja en la tercia.');
    return false;
  }

  const saleValue = Math.floor(prop.house / 2);
  player.money += saleValue;
  propState.houses--;
  updateHouseDisplay(spaceId, propState.houses);
  game.updatePlayerPanels();
  game.showMessage(`${player.name} vendió una mejora en ${space.name} por $${saleValue.toLocaleString()}.`);
  return true;
}

function getPropertyOwner(spaceId, players) {
  for (let i = 0; i < players.length; i++) {
    const player = players[i];
    if (player.properties.some(pp => pp.spaceId === spaceId)) {
      return { player, index: i };
    }
  }
  return null;
}

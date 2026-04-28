// ============================================================
// DICE.JS - Dados digitales animados
// ============================================================

const DICE_FACES = {
  1: [[0,0,0],[0,1,0],[0,0,0]],
  2: [[1,0,0],[0,0,0],[0,0,1]],
  3: [[1,0,0],[0,1,0],[0,0,1]],
  4: [[1,0,1],[0,0,0],[1,0,1]],
  5: [[1,0,1],[0,1,0],[1,0,1]],
  6: [[1,0,1],[1,0,1],[1,0,1]],
};

function renderDiceFace(dieEl, value) {
  dieEl.innerHTML = '';
  const face = DICE_FACES[value];
  face.forEach(row => {
    row.forEach(dot => {
      const pip = document.createElement('div');
      pip.className = dot ? 'pip active' : 'pip';
      dieEl.appendChild(pip);
    });
  });
}

function rollDice(callback) {
  const die1El = document.getElementById('die1');
  const die2El = document.getElementById('die2');
  const rollBtn = document.getElementById('roll-btn');

  rollBtn.disabled = true;
  rollBtn.textContent = '🎲 Lanzando...';

  let ticks = 0;
  const maxTicks = 18;
  const interval = setInterval(() => {
    const r1 = Math.ceil(Math.random() * 6);
    const r2 = Math.ceil(Math.random() * 6);
    renderDiceFace(die1El, r1);
    renderDiceFace(die2El, r2);
    die1El.classList.add('rolling');
    die2El.classList.add('rolling');
    ticks++;

    if (ticks >= maxTicks) {
      clearInterval(interval);
      const final1 = Math.ceil(Math.random() * 6);
      const final2 = Math.ceil(Math.random() * 6);
      renderDiceFace(die1El, final1);
      renderDiceFace(die2El, final2);
      die1El.classList.remove('rolling');
      die2El.classList.remove('rolling');
      die1El.classList.add('landed');
      die2El.classList.add('landed');
      setTimeout(() => {
        die1El.classList.remove('landed');
        die2El.classList.remove('landed');
        rollBtn.textContent = '🎲 Lanzar Dados';
        rollBtn.disabled = false;
        if (callback) callback(final1, final2, final1 + final2);
      }, 400);
    }
  }, 80);
}

function initDice() {
  renderDiceFace(document.getElementById('die1'), 1);
  renderDiceFace(document.getElementById('die2'), 1);
}

// Order-determining roll (for turn order)
function singleRoll() {
  return Math.ceil(Math.random() * 6) + Math.ceil(Math.random() * 6);
}

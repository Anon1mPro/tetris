const COLS = 12, ROWS = 20, BLOCK = 20;
const board = document.getElementById('board');
const ctx = board.getContext('2d');
const nextCanvas = document.getElementById('next');
const nctx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const gameoverEl = document.getElementById('gameover');

const COLORS = {
  I: '#00e5ff', O: '#ffe156', T: '#c77dff',
  S: '#2dce89', Z: '#ff4d6d', J: '#4d7cff', L: '#ff9f43'
};

const SHAPES = {
  I: [[1,1,1,1]],
  O: [[1,1],[1,1]],
  T: [[0,1,0],[1,1,1]],
  S: [[0,1,1],[1,1,0]],
  Z: [[1,1,0],[0,1,1]],
  J: [[1,0,0],[1,1,1]],
  L: [[0,0,1],[1,1,1]]
};

let grid, current, next, score, level, dropInterval, dropCounter, lastTime, running, gameOver;

function createGrid() {
  return Array.from({length: ROWS}, () => Array(COLS).fill(null));
}

function randomPiece() {
  const keys = Object.keys(SHAPES);
  const key = keys[Math.floor(Math.random() * keys.length)];
  return {
    key,
    shape: SHAPES[key].map(row => row.slice()),
    color: COLORS[key],
    x: Math.floor(COLS / 2) - Math.ceil(SHAPES[key][0].length / 2),
    y: 0
  };
}

function rotate(shape) {
  const rows = shape.length, cols = shape[0].length;
  const res = Array.from({length: cols}, () => Array(rows).fill(0));
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      res[x][rows - 1 - y] = shape[y][x];
  return res;
}

function collide(shape, offX, offY) {
  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {
      if (!shape[y][x]) continue;
      const nx = offX + x, ny = offY + y;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && grid[ny][nx]) return true;
    }
  }
  return false;
}

function merge() {
  current.shape.forEach((row, y) => {
    row.forEach((val, x) => {
      if (val) {
        const gy = current.y + y, gx = current.x + x;
        if (gy >= 0) grid[gy][gx] = current.color;
      }
    });
  });
}

function clearLines() {
  let cleared = 0;
  outer: for (let y = ROWS - 1; y >= 0; y--) {
    for (let x = 0; x < COLS; x++) if (!grid[y][x]) continue outer;
    grid.splice(y, 1);
    grid.unshift(Array(COLS).fill(null));
    cleared++;
    y++;
  }
  if (cleared) {
    const points = [0, 100, 300, 500, 800];
    score += points[cleared] * level;
    level = 1 + Math.floor(score / 1000);
    dropInterval = Math.max(100, 1000 - (level - 1) * 80);
    scoreEl.textContent = score;
    levelEl.textContent = level;
  }
}

function spawn() {
  current = next;
  next = randomPiece();
  drawNext();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
}

function drawCell(c, x, y, color) {
  c.fillStyle = color;
  c.fillRect(x * BLOCK, y * BLOCK, BLOCK - 1, BLOCK - 1);
  c.strokeStyle = '#00000055';
  c.strokeRect(x * BLOCK, y * BLOCK, BLOCK - 1, BLOCK - 1);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, board.width, board.height);
  grid.forEach((row, y) => row.forEach((color, x) => {
    if (color) drawCell(ctx, x, y, color);
  }));
  if (current) {
    current.shape.forEach((row, y) => row.forEach((val, x) => {
      if (val) drawCell(ctx, current.x + x, current.y + y, current.color);
    }));
  }
}

function drawNext() {
  nctx.fillStyle = '#000';
  nctx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const size = 16;
  const offX = (nextCanvas.width - shape[0].length * size) / 2;
  const offY = (nextCanvas.height - shape.length * size) / 2;
  shape.forEach((row, y) => row.forEach((val, x) => {
    if (val) {
      nctx.fillStyle = next.color;
      nctx.fillRect(offX + x * size, offY + y * size, size - 1, size - 1);
    }
  }));
}

function drop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
  } else {
    merge();
    clearLines();
    spawn();
  }
  dropCounter = 0;
}

function hardDrop() {
  while (!collide(current.shape, current.x, current.y + 1)) current.y++;
  drop();
}

function move(dir) {
  if (!collide(current.shape, current.x + dir, current.y)) current.x += dir;
}

function rotatePiece() {
  const rotated = rotate(current.shape);
  let offset = 0;
  if (!collide(rotated, current.x, current.y)) {
    current.shape = rotated;
    return;
  }
  // wall kick simple
  for (const k of [1, -1, 2, -2]) {
    if (!collide(rotated, current.x + k, current.y)) {
      current.shape = rotated;
      current.x += k;
      return;
    }
  }
}

function endGame() {
  running = false;
  gameOver = true;
  gameoverEl.classList.remove('hidden');
}

function update(time = 0) {
  if (!running) return;
  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;
  if (dropCounter > dropInterval) drop();
  draw();
  requestAnimationFrame(update);
}

function startGame() {
  grid = createGrid();
  score = 0; level = 1;
  dropInterval = 1000; dropCounter = 0; lastTime = 0;
  scoreEl.textContent = score;
  levelEl.textContent = level;
  next = randomPiece();
  spawn();
  running = true; gameOver = false;
  gameoverEl.classList.add('hidden');
  requestAnimationFrame(update);
}

document.addEventListener('keydown', e => {
  if (!running) return;
  switch (e.key) {
    case 'ArrowLeft': move(-1); break;
    case 'ArrowRight': move(1); break;
    case 'ArrowDown': drop(); break;
    case 'ArrowUp': rotatePiece(); break;
    case ' ': hardDrop(); break;
  }
  draw();
});

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

draw();

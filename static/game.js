(function (root) {
  'use strict';
  const WIDTH = 10;
  const HEIGHT = 20;
  const SHAPES = {
    I: [[1, 1, 1, 1]],
    O: [[1, 1], [1, 1]],
    T: [[0, 1, 0], [1, 1, 1]],
    S: [[0, 1, 1], [1, 1, 0]],
    Z: [[1, 1, 0], [0, 1, 1]],
    J: [[1, 0, 0], [1, 1, 1]],
    L: [[0, 0, 1], [1, 1, 1]],
  };
  const COLORS = { I: '#47d7e8', O: '#f7d154', T: '#ba83ff', S: '#76df91', Z: '#ff7187', J: '#6e9bff', L: '#ffa75e' };
  const emptyBoard = () => Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
  const rotate = shape => shape[0].map((_, col) => shape.map(row => row[col]).reverse());
  function collides(board, shape, x, y) {
    for (let r = 0; r < shape.length; r++) for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const bx = x + c, by = y + r;
      if (bx < 0 || bx >= WIDTH || by >= HEIGHT || (by >= 0 && board[by][bx])) return true;
    }
    return false;
  }
  function clearLines(board, level) {
    const kept = board.filter(row => !row.every(Boolean));
    const lines = HEIGHT - kept.length;
    while (kept.length < HEIGHT) kept.unshift(Array(WIDTH).fill(0));
    return { board: kept, lines, score: [0, 100, 300, 500, 800][lines] * level };
  }
  const levelFor = lines => Math.floor(lines / 10) + 1;
  const api = { WIDTH, HEIGHT, SHAPES, COLORS, emptyBoard, rotate, collides, clearLines, levelFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root.document) return;

  const boardCanvas = document.querySelector('#board');
  const nextCanvas = document.querySelector('#next');
  const ctx = boardCanvas.getContext('2d');
  const nextCtx = nextCanvas.getContext('2d');
  const screens = [...document.querySelectorAll('[data-screen]')];
  const status = { state: 'start', board: emptyBoard(), current: null, next: null, bag: [], score: 0, lines: 0, level: 1, lastTime: 0, dropElapsed: 0 };
  let cell = 30, dpr = 1;

  function setScreen(name) {
    status.state = name;
    screens.forEach(el => { el.hidden = el.dataset.screen !== name; });
    document.body.dataset.state = name;
    draw();
  }
  function resize() {
    const available = Math.min(window.innerWidth - 44, 480);
    cell = Math.max(12, Math.floor(Math.min(available / WIDTH, (window.innerHeight - 220) / HEIGHT)));
    dpr = window.devicePixelRatio || 1;
    boardCanvas.width = WIDTH * cell * dpr; boardCanvas.height = HEIGHT * cell * dpr;
    boardCanvas.style.width = `${WIDTH * cell}px`; boardCanvas.style.height = `${HEIGHT * cell}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  function drawCell(context, x, y, size, color) {
    context.fillStyle = color; context.fillRect(x + 1, y + 1, size - 2, size - 2);
    context.fillStyle = 'rgba(255,255,255,.15)'; context.fillRect(x + 2, y + 2, size - 4, Math.max(2, size * .12));
  }
  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, WIDTH * cell, HEIGHT * cell);
    ctx.fillStyle = '#11141c'; ctx.fillRect(0, 0, WIDTH * cell, HEIGHT * cell);
    ctx.strokeStyle = 'rgba(255,255,255,.055)'; ctx.lineWidth = 1;
    for (let x = 0; x <= WIDTH; x++) { ctx.beginPath(); ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, HEIGHT * cell); ctx.stroke(); }
    for (let y = 0; y <= HEIGHT; y++) { ctx.beginPath(); ctx.moveTo(0, y * cell); ctx.lineTo(WIDTH * cell, y * cell); ctx.stroke(); }
    status.board.forEach((row, y) => row.forEach((type, x) => { if (type) drawCell(ctx, x * cell, y * cell, cell, COLORS[type] || '#aaa'); }));
    if (status.current) status.current.shape.forEach((row, r) => row.forEach((v, c) => { if (v && status.current.y + r >= 0) drawCell(ctx, (status.current.x + c) * cell, (status.current.y + r) * cell, cell, COLORS[status.current.type]); }));
    drawNext();
  }
  function drawNext() {
    const size = 22; nextCtx.clearRect(0, 0, 120, 96); nextCtx.fillStyle = '#11141c'; nextCtx.fillRect(0, 0, 120, 96);
    if (!status.next) return;
    const shape = SHAPES[status.next], w = shape[0].length * size, h = shape.length * size;
    const ox = (120 - w) / 2, oy = (96 - h) / 2;
    shape.forEach((row, r) => row.forEach((v, c) => { if (v) drawCell(nextCtx, ox + c * size, oy + r * size, size, COLORS[status.next]); }));
  }
  function pullPiece() {
    if (!status.bag.length) {
      status.bag = Object.keys(SHAPES);
      for (let i = status.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [status.bag[i], status.bag[j]] = [status.bag[j], status.bag[i]]; }
    }
    return status.bag.pop();
  }
  function spawn() {
    const type = status.next || pullPiece(); status.next = pullPiece();
    status.current = { type, shape: SHAPES[type].map(row => row.slice()), x: Math.floor((WIDTH - SHAPES[type][0].length) / 2), y: 0 };
    if (collides(status.board, status.current.shape, status.current.x, status.current.y)) setScreen('over');
    draw();
  }
  function begin() {
    status.board = emptyBoard(); status.score = 0; status.lines = 0; status.level = 1; status.bag = []; status.next = null;
    status.lastTime = 0; status.dropElapsed = 0; syncStats(); spawn();
    if (status.state !== 'over') setScreen('playing');
  }
  function syncStats() {
    document.querySelector('#score').textContent = status.score.toLocaleString();
    document.querySelector('#level').textContent = status.level;
    document.querySelector('#lines').textContent = status.lines;
    const finalScore = document.querySelector('#final-score');
    if (finalScore) finalScore.textContent = status.score.toLocaleString();
  }
  function lock() {
    const p = status.current;
    p.shape.forEach((row, r) => row.forEach((v, c) => { if (v && p.y + r >= 0) status.board[p.y + r][p.x + c] = p.type; }));
    const result = clearLines(status.board, status.level); status.board = result.board;
    status.lines += result.lines; status.score += result.score; status.level = levelFor(status.lines); syncStats();
    if (status.state !== 'over') spawn();
  }
  function stepDown() {
    if (!status.current) return;
    if (!collides(status.board, status.current.shape, status.current.x, status.current.y + 1)) status.current.y++;
    else lock();
    draw();
  }
  function move(dx) {
    if (status.state !== 'playing' || !status.current) return;
    if (!collides(status.board, status.current.shape, status.current.x + dx, status.current.y)) status.current.x += dx;
    draw();
  }
  function turn() {
    if (status.state !== 'playing' || !status.current) return;
    const shape = rotate(status.current.shape);
    for (const kick of [0, -1, 1, -2, 2]) if (!collides(status.board, shape, status.current.x + kick, status.current.y)) { status.current.shape = shape; status.current.x += kick; break; }
    draw();
  }
  function hardDrop() {
    if (status.state !== 'playing' || !status.current) return;
    let distance = 0;
    while (!collides(status.board, status.current.shape, status.current.x, status.current.y + 1)) { status.current.y++; distance++; }
    status.score += distance * 2; syncStats(); lock(); draw();
  }
  function togglePause() {
    if (status.state === 'playing') setScreen('paused');
    else if (status.state === 'paused') { status.lastTime = 0; setScreen('playing'); }
  }
  function frame(time) {
    requestAnimationFrame(frame);
    if (status.state !== 'playing') return;
    if (!status.lastTime) status.lastTime = time;
    status.dropElapsed += time - status.lastTime; status.lastTime = time;
    const interval = Math.max(90, 850 * Math.pow(.82, status.level - 1));
    if (status.dropElapsed >= interval) { status.dropElapsed = 0; stepDown(); }
  }
  document.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowdown', 'arrowup', ' ', 'escape'].includes(key)) event.preventDefault();
    if (key === 'p' || key === 'escape') { togglePause(); return; }
    if (status.state === 'start' || status.state === 'over') { if (key === 'enter' || key === ' ') begin(); return; }
    if (key === 'arrowleft' || key === 'a') move(-1);
    else if (key === 'arrowright' || key === 'd') move(1);
    else if (key === 'arrowup' || key === 'w' || key === 'x') turn();
    else if (key === 'arrowdown' || key === 's') { stepDown(); status.score++; syncStats(); }
    else if (key === ' ') hardDrop();
  });
  document.querySelector('#start').addEventListener('click', begin);
  document.querySelector('#resume').addEventListener('click', togglePause);
  document.querySelector('#restart').addEventListener('click', begin);
  document.querySelector('#again').addEventListener('click', begin);
  document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'left') move(-1); if (action === 'right') move(1); if (action === 'rotate') turn();
    if (action === 'down') { stepDown(); status.score++; syncStats(); } if (action === 'drop') hardDrop();
  }));
  window.addEventListener('resize', resize);
  resize(); setScreen('start'); requestAnimationFrame(frame);
})(typeof globalThis !== 'undefined' ? globalThis : this);

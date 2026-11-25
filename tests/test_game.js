const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('../static/game.js');

test('collision detects side walls, floor, and occupied cells', () => {
  const board = game.emptyBoard();
  assert.equal(game.collides(board, game.SHAPES.O, -1, 0), true);
  assert.equal(game.collides(board, game.SHAPES.O, 0, 19), true);
  board[19][4] = 'X';
  assert.equal(game.collides(board, game.SHAPES.O, 3, 18), true);
});

test('clears full rows and scores multiple lines', () => {
  const board = game.emptyBoard();
  board[19].fill('X');
  board[18].fill('X');
  const result = game.clearLines(board, 1);
  assert.equal(result.lines, 2);
  assert.equal(result.score, 300);
  assert.equal(result.board.length, 20);
  assert.equal(result.board[0].every(cell => cell === 0), true);
});

test('rotates a piece clockwise without mutating its source', () => {
  const shape = [[1, 0], [1, 1], [1, 0]];
  assert.deepEqual(game.rotate(shape), [[1, 1, 1], [0, 1, 0]]);
  assert.deepEqual(shape, [[1, 0], [1, 1], [1, 0]]);
});

test('level advances every ten cleared lines', () => {
  assert.equal(game.levelFor(0), 1);
  assert.equal(game.levelFor(9), 1);
  assert.equal(game.levelFor(10), 2);
});

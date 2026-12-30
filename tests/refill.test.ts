import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  findPlacementOrder,
  findPlacementSequence,
  GameBoard,
  GRID_SIZE,
  SHAPES,
  type PlacementStep,
  type Shape,
} from "block-blast";

function makeRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boardFrom(rows: string[]): number[][] {
  return rows.map((row) =>
    row.split("").map((cell) => (cell === "." ? -1 : 0)),
  );
}

function setBoard(board: GameBoard, rows: number[][]): void {
  board.board.splice(0, GRID_SIZE, ...rows.map((row) => [...row]));
}

function trayShapes(board: GameBoard): Shape[] {
  return board.tray.map((piece) => piece!.shape);
}

function playSteps(board: GameBoard, steps: PlacementStep[]): void {
  for (const step of steps) {
    const slot = board.tray.findIndex((piece) => piece?.shape === step.shape);
    assert.notStrictEqual(slot, -1, "expected step shape to be in the tray");
    assert.notStrictEqual(
      board.placePiece(slot, step.row, step.col),
      null,
      "expected step placement to be legal",
    );
  }
}

// Checkerboard of single-cell pockets: no multi-cell shape fits, and no
// placement ever completes a row or column. Only three 1x1 pieces are solvable.
const ISOLATED_EMPTY_CELLS = boardFrom([
  ".#.#.#.#",
  "#.#.#.#.",
  ".#.#.#.#",
  "#.#.#.#.",
  ".#.#.#.#",
  "#.#.#.#.",
  ".#.#.#.#",
  "#.#.#.#.",
]);

// Rows 0-4 are full, row 5 is full except (5,0), rows 6-7 are empty.
// A 3x3 can only fit after placing a 1x1 at (5,0) and clearing lines.
const CLEAR_TO_UNLOCK = boardFrom([
  "########",
  "########",
  "########",
  "########",
  "########",
  ".#######",
  "........",
  "........",
]);

void describe("findPlacementOrder", () => {
  void test("finds an order that requires a line clear first", () => {
    const board = new GameBoard(1);
    setBoard(board, CLEAR_TO_UNLOCK);
    assert.strictEqual(board.canShapeFitAnywhere(SHAPES[10]!), false);

    const shapes = [SHAPES[10]!, SHAPES[0]!, SHAPES[0]!]; // 3x3, 1x1, 1x1
    const steps = findPlacementOrder(board.board, shapes);
    assert.ok(steps, "expected a solvable order");
    assert.strictEqual(steps.length, 3);
    assert.strictEqual(steps[0]?.shape, SHAPES[0]);
    assert.deepStrictEqual([steps[0]?.row, steps[0]?.col], [5, 0]);

    // Replay on the actual board to verify solver and placePiece agree.
    shapes.forEach((shape, slot) => {
      board.tray[slot] = { shape, colorIdx: 0 };
    });
    playSteps(board, steps);
  });

  void test("returns null when no order can place every shape", () => {
    assert.strictEqual(
      findPlacementOrder(ISOLATED_EMPTY_CELLS, [
        SHAPES[9]!, // 2x2 cannot fit anywhere
        SHAPES[0]!,
        SHAPES[0]!,
      ]),
      null,
    );
  });
});

void describe("findPlacementSequence", () => {
  void test("returns no steps on a completely filled board", () => {
    const full = boardFrom(Array.from({ length: GRID_SIZE }, () => "########"));
    assert.deepStrictEqual(findPlacementSequence(full, makeRandom(1), 3), []);
  });
});

void describe("refillTray", () => {
  void test("never produces an unsolvable tray on isolated single-cell pockets", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const board = new GameBoard(3);
      setBoard(board, ISOLATED_EMPTY_CELLS);
      board.refillTray(makeRandom(seed));

      assert.ok(trayShapes(board).every((shape) => shape === SHAPES[0]));
      const steps = findPlacementOrder(board.board, trayShapes(board));
      assert.ok(steps, `seed ${seed}: expected a solvable tray`);
      assert.strictEqual(steps.length, 3);
      playSteps(board, steps);
    }
  });

  void test("produces a solvable tray when a clear unlocks a 3x3", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const board = new GameBoard(2);
      setBoard(board, CLEAR_TO_UNLOCK);
      board.refillTray(makeRandom(seed));

      const steps = findPlacementOrder(board.board, trayShapes(board));
      assert.ok(steps, `seed ${seed}: expected a solvable tray`);
      playSteps(board, steps);
    }
  });

  void test("always produces a solvable tray on random boards", () => {
    const random = makeRandom(2026);

    for (let trial = 0; trial < 300; trial++) {
      const density = 0.5 + random() * 0.45;
      const cells = Array.from({ length: GRID_SIZE }, () =>
        Array.from({ length: GRID_SIZE }, () => (random() < density ? 0 : -1)),
      );

      if (cells.flat().every((cell) => cell !== -1)) continue;

      const board = new GameBoard(4);
      setBoard(board, cells);
      board.refillTray(random);

      const tray = trayShapes(board);
      assert.strictEqual(tray.length, 3);
      assert.ok(
        board.tray.every(
          (piece) => piece!.colorIdx >= 0 && piece!.colorIdx < 4,
        ),
      );

      const steps = findPlacementOrder(board.board, tray);
      assert.ok(
        steps,
        `trial ${trial}: refilled tray cannot be placed in any order`,
      );
      playSteps(board, steps);
    }
  });

  void test("stays solvable across full simulated games", () => {
    for (let seed = 1; seed <= 10; seed++) {
      const random = makeRandom(seed * 997);
      const board = new GameBoard(3);
      board.refillTray(random);

      for (let turn = 0; turn < 200; turn++) {
        const steps = findPlacementOrder(board.board, trayShapes(board));
        assert.ok(
          steps,
          `seed ${seed}, turn ${turn}: refilled tray is unsolvable`,
        );
        playSteps(board, steps);
        board.refillTray(random);
      }
    }
  });
});

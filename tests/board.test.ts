import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { GameBoard, SHAPES } from "block-blast";

void describe("GameBoard", () => {
  void test("canPlaceShapeAt", () => {
    const board = new GameBoard(1);
    assert.strictEqual(board.canPlaceShapeAt(SHAPES[0]!, 2, 2), true);
    assert.strictEqual(board.canPlaceShapeAt(SHAPES[10]!, 2, 2), true);
    assert.strictEqual(board.canPlaceShapeAt(SHAPES[10]!, 6, 6), false);
  });

  void test("canShapeFitAnywhere", () => {
    const board = new GameBoard(1);
    assert.strictEqual(board.canShapeFitAnywhere(SHAPES[0]!), true);
    assert.strictEqual(board.canShapeFitAnywhere(SHAPES[10]!), true);
  });
});

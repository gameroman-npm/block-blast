import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { TOTAL_SHAPE_WEIGHT, SHAPES, pickWeightedShape } from "block-blast";

void describe("TOTAL_SHAPE_WEIGHT", () => {
  void test("TOTAL_SHAPE_WEIGHT is 237", () => {
    assert.strictEqual(TOTAL_SHAPE_WEIGHT, 237);
  });
});

void describe("SHAPES", () => {
  void test("SHAPES length is 37", () => {
    assert.strictEqual(SHAPES.length, 37);
  });
});

void describe("pickWeightedShape", () => {
  void test("pickWeightedShape picks random shape", () => {
    assert.deepStrictEqual(
      pickWeightedShape(() => 0),
      SHAPES[0],
    );
    assert.deepStrictEqual(
      pickWeightedShape(() => 0.1),
      SHAPES[3],
    );
    assert.deepStrictEqual(
      pickWeightedShape(() => 0.2),
      SHAPES[5],
    );
    assert.deepStrictEqual(
      pickWeightedShape(() => 0.3),
      SHAPES[9],
    );
    assert.deepStrictEqual(
      pickWeightedShape(() => 0.4),
      SHAPES[12],
    );
    assert.deepStrictEqual(
      pickWeightedShape(() => 0.5),
      SHAPES[15],
    );
    assert.deepStrictEqual(
      pickWeightedShape(() => 0.6),
      SHAPES[20],
    );
    assert.deepStrictEqual(
      pickWeightedShape(() => 0.7),
      SHAPES[24],
    );
    assert.deepStrictEqual(
      pickWeightedShape(() => 0.8),
      SHAPES[28],
    );
    assert.deepStrictEqual(
      pickWeightedShape(() => 0.9),
      SHAPES[32],
    );
  });
});

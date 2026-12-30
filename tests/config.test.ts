import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { GRID_SIZE } from "block-blast";

void describe("GRID_SIZE", () => {
  void test("GRID_SIZE is 8", () => {
    assert.strictEqual(GRID_SIZE, 8);
  });
});

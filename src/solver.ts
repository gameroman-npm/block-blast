import { GRID_SIZE } from "./config";
import type { Shape } from "./shapes";
import { SHAPES } from "./shapes";

const EMPTY = -1;
const FILLED = 1;

export interface PlacementStep {
  shape: Shape;
  row: number;
  col: number;
}

type BoardState = Int8Array;
type BoardInput = readonly (readonly number[])[];

function toBoardState(board: BoardInput): BoardState {
  const state = new Int8Array(GRID_SIZE * GRID_SIZE);
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      state[r * GRID_SIZE + c] = board[r]?.[c] ?? EMPTY;
    }
  }
  return state;
}

function stateKey(state: BoardState): string {
  return state.join(",");
}

function canPlaceAt(
  state: BoardState,
  shape: Shape,
  row: number,
  col: number,
): boolean {
  for (const [dx, dy] of shape.cells) {
    if (state[(row + dy) * GRID_SIZE + (col + dx)] !== EMPTY) {
      return false;
    }
  }
  return true;
}

function legalPlacements(state: BoardState, shape: Shape): PlacementStep[] {
  const placements: PlacementStep[] = [];
  for (let row = 0; row <= GRID_SIZE - shape.h; row++) {
    for (let col = 0; col <= GRID_SIZE - shape.w; col++) {
      if (canPlaceAt(state, shape, row, col)) {
        placements.push({ shape, row, col });
      }
    }
  }
  return placements;
}

// Mirrors GameBoard.placePiece: place the cells, then clear every full row and column.
function applyPlacement(state: BoardState, step: PlacementStep): BoardState {
  const next = state.slice();
  for (const [dx, dy] of step.shape.cells) {
    next[(step.row + dy) * GRID_SIZE + (step.col + dx)] = FILLED;
  }

  const fullRows = new Uint8Array(GRID_SIZE);
  const fullCols = new Uint8Array(GRID_SIZE);
  for (let r = 0; r < GRID_SIZE; r++) {
    let full = true;
    for (let c = 0; c < GRID_SIZE; c++) {
      if (next[r * GRID_SIZE + c] === EMPTY) {
        full = false;
        break;
      }
    }
    fullRows[r] = full ? 1 : 0;
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (next[r * GRID_SIZE + c] === EMPTY) {
        full = false;
        break;
      }
    }
    fullCols[c] = full ? 1 : 0;
  }
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (fullRows[r] || fullCols[c]) {
        next[r * GRID_SIZE + c] = EMPTY;
      }
    }
  }
  return next;
}

// Weighted random permutation: higher-weight shapes are more likely to be tried first.
function weightedPlacements(
  state: BoardState,
  random: () => number,
): PlacementStep[] {
  const placements: PlacementStep[] = [];
  for (const shape of SHAPES) {
    for (const step of legalPlacements(state, shape)) {
      placements.push(step);
    }
  }
  return placements
    .map((step) => ({
      step,
      key: -Math.log(1 - random()) / step.shape.weight,
    }))
    .sort((a, b) => a.key - b.key)
    .map(({ step }) => step);
}

/**
 * Finds an order and positions for all `shapes` to be placed without losing.
 * Returns null if no ordering can place every shape (accounting for line clears).
 */
export function findPlacementOrder(
  board: BoardInput,
  shapes: readonly Shape[],
): PlacementStep[] | null {
  const memo = new Map<string, PlacementStep[] | null>();

  function search(state: BoardState, used: number): PlacementStep[] | null {
    if (used === (1 << shapes.length) - 1) return [];
    const key = `${stateKey(state)}|${used}`;
    if (memo.has(key)) return memo.get(key)!;

    let solution: PlacementStep[] | null = null;
    for (let i = 0; i < shapes.length && !solution; i++) {
      if (used & (1 << i)) continue;
      const shape = shapes[i]!;
      for (const step of legalPlacements(state, shape)) {
        const rest = search(applyPlacement(state, step), used | (1 << i));
        if (rest) {
          solution = [step, ...rest];
          break;
        }
      }
    }

    memo.set(key, solution);
    return solution;
  }

  return search(toBoardState(board), 0);
}

/**
 * Finds a sequence of up to `length` legal placements, returning the longest
 * one found. Any sequence returned is placeable in the given order.
 */
export function findPlacementSequence(
  board: BoardInput,
  random: () => number,
  length: number,
): PlacementStep[] {
  const memo = new Map<string, PlacementStep[]>();

  function search(state: BoardState, remaining: number): PlacementStep[] {
    if (remaining === 0) return [];
    const key = `${remaining}:${stateKey(state)}`;
    const cached = memo.get(key);
    if (cached) return cached;

    let best: PlacementStep[] = [];
    for (const step of weightedPlacements(state, random)) {
      const rest = search(applyPlacement(state, step), remaining - 1);
      if (rest.length + 1 > best.length) {
        best = [step, ...rest];
        if (best.length === remaining) break;
      }
    }

    memo.set(key, best);
    return best;
  }

  return search(toBoardState(board), length);
}

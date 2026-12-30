import { GRID_SIZE } from "./config";
import type { Shape } from "./shapes";
import { pickWeightedShape } from "./shapes";
import { findPlacementOrder, findPlacementSequence } from "./solver";

export interface TrayPiece {
  shape: Shape;
  colorIdx: number;
}

type Tray = [TrayPiece | null, TrayPiece | null, TrayPiece | null];

export interface PlacedCell {
  row: number;
  col: number;
  colorIdx: number;
}

export interface PlacePieceResult {
  placedCells: PlacedCell[];
  rows: number[];
  cols: number[];
  clearedCells: PlacedCell[];
  totalLines: number;
  allClear: boolean;
}

export class GameBoard {
  #colors: number;

  constructor(colors: number) {
    this.#colors = colors;
    this.reset();
  }

  #board: number[][] = [];
  get board(): number[][] {
    return this.#board;
  }

  #tray: Tray = [null, null, null];
  get tray(): Tray {
    return this.#tray;
  }

  reset(): void {
    this.#initBoard();
    this.refillTray();
  }

  #initBoard(): void {
    this.#board = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        row.push(-1);
      }
      this.#board.push(row);
    }
  }

  canPlaceShapeAt(shape: Shape, row: number, col: number): boolean {
    for (const cell of shape.cells) {
      const nr = row + cell[1];
      const nc = col + cell[0];
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) {
        return false;
      }
      if (this.#board[nr]?.[nc] !== -1) {
        return false;
      }
    }
    return true;
  }

  canShapeFitAnywhere(shape: Shape): boolean {
    const maxR = GRID_SIZE - shape.h;
    const maxC = GRID_SIZE - shape.w;
    for (let r = 0; r <= maxR; r++) {
      for (let c = 0; c <= maxC; c++) {
        if (this.canPlaceShapeAt(shape, r, c)) {
          return true;
        }
      }
    }
    return false;
  }

  #createTrayPiece(shape: Shape, random: () => number): TrayPiece {
    const colorIdx = Math.min(
      Math.floor(random() * this.#colors),
      this.#colors - 1,
    );
    return { shape, colorIdx };
  }

  #setTray(shapes: Shape[], random: () => number): void {
    for (let i = shapes.length - 1; i > 0; i--) {
      const j = Math.min(Math.floor(random() * (i + 1)), i);
      [shapes[i], shapes[j]] = [shapes[j]!, shapes[i]!];
    }
    for (let j = 0; j < 3; j++) {
      this.#tray[j] = this.#createTrayPiece(shapes[j]!, random);
    }
  }

  refillTray(random: () => number = Math.random): void {
    // Prefer the original weighted random draw whenever it is already solvable.
    for (let attempt = 0; attempt < 8; attempt++) {
      const newShapes = [
        pickWeightedShape(random),
        pickWeightedShape(random),
        pickWeightedShape(random),
      ];
      if (findPlacementOrder(this.#board, newShapes)) {
        this.#setTray(newShapes, random);
        return;
      }
    }

    // Otherwise construct the tray from a real sequence of legal placements so
    // that all three pieces can be placed in some order without losing. On a
    // board where no such sequence exists, keep the longest possible sequence.
    const newShapes = findPlacementSequence(this.#board, random, 3).map(
      (step) => step.shape,
    );
    while (newShapes.length < 3) {
      newShapes.push(pickWeightedShape(random));
    }
    this.#setTray(newShapes, random);
  }

  computePotentialClears(
    shape: Shape,
    row: number,
    col: number,
  ): { rows: number[]; cols: number[] } {
    // Temporarily mark cells to check completed rows/cols
    const tempSet = new Set<string>();
    for (const [dx, dy] of shape.cells) {
      tempSet.add(`${row + dy},${col + dx}`);
    }

    const fullRows = [];
    const fullCols = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      let rowFull = true;
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.#board[r]![c] === -1 && !tempSet.has(`${r},${c}`)) {
          rowFull = false;
          break;
        }
      }
      if (rowFull) fullRows.push(r);
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let colFull = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.#board[r]![c] === -1 && !tempSet.has(`${r},${c}`)) {
          colFull = false;
          break;
        }
      }
      if (colFull) fullCols.push(c);
    }

    return { rows: fullRows, cols: fullCols };
  }

  placePiece(
    slotIndex: number,
    row: number,
    col: number,
  ): PlacePieceResult | null {
    const piece = this.#tray[slotIndex];
    if (!piece || !this.canPlaceShapeAt(piece.shape, row, col)) {
      return null;
    }

    this.#tray[slotIndex] = null;

    const placedCells: PlacedCell[] = [];
    for (const [dx, dy] of piece.shape.cells) {
      const r = row + dy;
      const c = col + dx;
      this.#board[r]![c] = piece.colorIdx;
      placedCells.push({ row: r, col: c, colorIdx: piece.colorIdx });
    }

    const rows: number[] = [];
    const cols: number[] = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      if (this.#board[r]!.every((v) => v !== -1)) rows.push(r);
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.#board[r]![c] === -1) {
          full = false;
          break;
        }
      }
      if (full) cols.push(c);
    }

    const clearedMap = new Map<string, PlacedCell>();
    for (const r of rows) {
      for (let c = 0; c < GRID_SIZE; c++) {
        clearedMap.set(`${r},${c}`, {
          row: r,
          col: c,
          colorIdx: this.#board[r]![c]!,
        });
      }
    }
    for (const c of cols) {
      for (let r = 0; r < GRID_SIZE; r++) {
        clearedMap.set(`${r},${c}`, {
          row: r,
          col: c,
          colorIdx: this.#board[r]![c]!,
        });
      }
    }

    const clearedCells = [...clearedMap.values()];
    for (const cell of clearedCells) {
      this.#board[cell.row]![cell.col] = -1;
    }

    const totalLines = rows.length + cols.length;
    const allClear =
      totalLines > 0 &&
      this.#board.every((rowCells) => rowCells.every((v) => v === -1));

    return {
      placedCells,
      rows,
      cols,
      clearedCells,
      totalLines,
      allClear,
    };
  }
}

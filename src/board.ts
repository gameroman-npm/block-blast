import { GRID_SIZE } from "./config";
import { pickWeightedShape, SHAPES, type Shape } from "./shapes";

export interface TrayPiece {
  shape: Shape;
  colorIdx: number;
}

type Tray = [TrayPiece | null, TrayPiece | null, TrayPiece | null];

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
    const colorIdx = Math.floor(random() * this.#colors);
    return { shape, colorIdx };
  }

  refillTray(random: () => number = Math.random): void {
    const newShapes = [
      pickWeightedShape(random),
      pickWeightedShape(random),
      pickWeightedShape(random),
    ];

    // Smart Piece Generator: ensure at least one piece can legally fit if any shape fits
    let anyFits = false;
    for (const newShape of newShapes) {
      if (this.canShapeFitAnywhere(newShape)) {
        anyFits = true;
        break;
      }
    }

    if (!anyFits) {
      const fittingShapes = [];
      for (const shape of SHAPES) {
        if (this.canShapeFitAnywhere(shape)) {
          fittingShapes.push(shape);
        }
      }
      if (fittingShapes.length > 0) {
        const replaceSlot = Math.floor(random() * 3);
        const chosen =
          fittingShapes[Math.floor(random() * fittingShapes.length)]!;
        newShapes[replaceSlot] = chosen;
      }
    }

    for (let j = 0; j < 3; j++) {
      this.#tray[j] = this.#createTrayPiece(newShapes[j]!, random);
    }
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

  consumeTrayPiece(slotIndex: number): TrayPiece | null {
    if (slotIndex < 0 || slotIndex >= this.#tray.length) return null;
    const piece = this.#tray[slotIndex] ?? null;
    this.#tray[slotIndex] = null;
    return piece;
  }
}

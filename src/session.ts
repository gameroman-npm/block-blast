import type { PlacePieceResult } from "./board";
import { GameBoard } from "./board";

interface GameSessionStorage {
  getBestScore(): number;
  setBestScore(score: number): void;
}

type GameState = "playing" | "nomoves" | "gameover";

export interface PlayPieceOutcome {
  result: PlacePieceResult;
  pointsEarned: number;
  basePoints: number;
  linePoints: number;
  allClearBonus: number;
  comboCount: number;
  isNewBest: boolean;
}

export class GameSession {
  #storage: GameSessionStorage;

  constructor(storage: GameSessionStorage, colors: number) {
    this.#storage = storage;
    this.#bestScore = storage.getBestScore();
    this.#gameBoard = new GameBoard(colors);
    this.newGame();
  }

  #gameBoard: GameBoard;
  get gameBoard(): GameBoard {
    return this.#gameBoard;
  }

  #score = 0;
  get score(): number {
    return this.#score;
  }

  #bestScore;
  get bestScore(): number {
    return this.#bestScore;
  }

  #isNewBest = false;
  get isNewBest(): boolean {
    return this.#isNewBest;
  }

  #gameState: GameState = "playing";
  get gameState(): GameState {
    return this.#gameState;
  }
  set gameState(state: GameState) {
    this.#gameState = state;
  }

  #comboCount = 0;
  get comboCount(): number {
    return this.#comboCount;
  }

  #movesSinceClear = 0;

  newGame(): void {
    this.#score = 0;
    this.#isNewBest = false;
    this.#comboCount = 0;
    this.#movesSinceClear = 0;
    this.#gameState = "playing";
    this.#gameBoard.reset();
  }

  addScore(points: number): boolean {
    this.#score += points;
    if (this.#score > this.#bestScore) {
      this.#isNewBest = true;
      this.#storage.setBestScore((this.#bestScore = this.#score));
      return true;
    }
    return false;
  }

  playPiece(
    slotIndex: number,
    row: number,
    col: number,
  ): PlayPieceOutcome | null {
    const result = this.#gameBoard.placePiece(slotIndex, row, col);
    if (!result) return null;

    const basePoints = result.placedCells.length;
    const allClearBonus = result.allClear ? 300 : 0;
    let linePoints = 0;

    if (result.totalLines > 0) {
      this.#comboCount += 1;
      this.#movesSinceClear = 0;

      const lineBase = result.totalLines * 10;
      const multiMult =
        result.totalLines === 1
          ? 1
          : result.totalLines === 2
            ? 1.5
            : result.totalLines === 3
              ? 2.2
              : 3.0;
      const comboMult = 1 + (this.#comboCount - 1) * 0.5;
      linePoints = Math.round(lineBase * multiMult * comboMult);
    } else {
      this.#movesSinceClear += 1;
      if (this.#movesSinceClear >= 3) {
        this.#comboCount = 0;
      }
    }

    const pointsEarned = basePoints + linePoints + allClearBonus;
    const isNewBest = this.addScore(pointsEarned);

    return {
      result,
      pointsEarned,
      basePoints,
      linePoints,
      allClearBonus,
      comboCount: this.#comboCount,
      isNewBest,
    };
  }
}

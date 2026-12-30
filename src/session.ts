import { GameBoard } from "./board";

interface GameSessionStorage {
  getBestScore(): number;
  setBestScore(score: number): void;
}

type GameState = "playing" | "nomoves" | "gameover";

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
}

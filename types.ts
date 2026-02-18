
export enum GameStatus {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAMEOVER = 'GAMEOVER',
  VICTORY = 'VICTORY'
}

export interface TileData {
  id: string;
  type: string;
  icon: string;
  // Added missing label property from TILE_TYPES
  label: string;
  color: string;
  x: number;
  y: number;
  z: number;
  isBlocked: boolean;
  status: 'board' | 'slot' | 'cleared';
}

export interface LevelConfig {
  id: number;
  name: string;
  tileTypes: number;
  totalTriplets: number;
  layers: number;
}

import React, { useState, useEffect, useCallback } from 'react';
import { GameStatus, TileData } from './types';
import { LEVELS, TILE_TYPES, SLOT_SIZE } from './constants';
import GameBoard from './components/GameBoard';
import Slot from './components/Slot';
import { getNewYearBlessing } from './services/geminiService';
import { audioService } from './services/audioService';

const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.MENU);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [tiles, setTiles] = useState<TileData[]>([]);
  const [slot, setSlot] = useState<TileData[]>([]);
  const [blessing, setBlessing] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMusicOn, setIsMusicOn] = useState(false);

  /**
   * Calculates which tiles are blocked by tiles in higher layers.
   * A tile is blocked if any tile in a higher 'z' layer overlaps its area.
   * Logic: distance in grid units < 0.9 (since tiles are wider than one grid unit).
   */
  const updateBlockStatus = useCallback((allTiles: TileData[]) => {
    return allTiles.map(tile => {
      if (tile.status !== 'board') return { ...tile, isBlocked: false };
      
      const isBlocked = allTiles.some(other => {
        return (
          other.status === 'board' &&
          other.z > tile.z &&
          Math.abs(other.x - tile.x) < 0.9 &&
          Math.abs(other.y - tile.y) < 0.9
        );
      });
      return { ...tile, isBlocked };
    });
  }, []);

  const generateTiles = useCallback(() => {
    const level = LEVELS[currentLevelIdx];
    const pool: Omit<TileData, 'id' | 'x' | 'y' | 'z' | 'isBlocked' | 'status'>[] = [];
    const availableTypes = TILE_TYPES.slice(0, level.tileTypes);
    
    // Create triplets to guarantee solvability
    for (let i = 0; i < level.totalTriplets; i++) {
      const type = availableTypes[i % availableTypes.length];
      for (let j = 0; j < 3; j++) {
        pool.push(type);
      }
    }

    // Shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const newTiles: TileData[] = [];
    const gridMaxX = 5.5; 
    const gridMaxY = 6.5;

    pool.forEach((type, index) => {
      // Assign layer based on index for variety
      const z = Math.floor(index / (pool.length / level.layers));
      let x, y;
      
      // Level 1 is simple, higher levels cluster more towards the center
      if (currentLevelIdx === 0) {
        x = (Math.floor(Math.random() * gridMaxX * 2) / 2);
        y = (Math.floor(Math.random() * gridMaxY * 2) / 2);
      } else {
        const bias = 0.7;
        if (Math.random() < bias) {
            const centerX = gridMaxX / 2;
            const centerY = gridMaxY / 2;
            x = centerX + (Math.floor((Math.random() - 0.5) * 6) / 2);
            y = centerY + (Math.floor((Math.random() - 0.5) * 8) / 2);
        } else {
            x = (Math.floor(Math.random() * gridMaxX * 2) / 2);
            y = (Math.floor(Math.random() * gridMaxY * 2) / 2);
        }
      }

      newTiles.push({
        ...type,
        id: `tile-${index}-${Math.random()}`,
        x,
        y,
        z,
        isBlocked: false,
        status: 'board'
      });
    });

    return updateBlockStatus(newTiles);
  }, [currentLevelIdx, updateBlockStatus]);

  const toggleMusic = () => {
    const playing = audioService.toggle();
    setIsMusicOn(!!playing);
  };

  const startGame = (levelIdx: number = 0) => {
    setCurrentLevelIdx(levelIdx);
    setSlot([]);
    setBlessing('');
    const initialTiles = generateTiles();
    setTiles(initialTiles);
    setStatus(GameStatus.PLAYING);
    if (!isMusicOn) {
      const playing = audioService.toggle();
      setIsMusicOn(!!playing);
    }
  };

  const handleTileClick = (clickedTile: TileData) => {
    // Final safety check: if obscured, cannot pick up
    if (clickedTile.isBlocked || clickedTile.status !== 'board' || slot.length >= SLOT_SIZE) return;

    // 1. Update slot
    const newSlotItem = { ...clickedTile, status: 'slot' as const };
    const tempSlot = [...slot, newSlotItem];
    
    // Sort logic: Group by type, but keep new items appearing clearly
    const typeGroups: Record<string, TileData[]> = {};
    tempSlot.forEach(item => {
      if (!typeGroups[item.type]) typeGroups[item.type] = [];
      typeGroups[item.type].push(item);
    });

    let finalSlot: TileData[] = [];
    let matchedType: string | null = null;
    
    // Check for 3-of-a-kind
    Object.keys(typeGroups).forEach(type => {
      if (typeGroups[type].length === 3) {
        matchedType = type;
        delete typeGroups[type];
      }
    });

    // Reconstruct slot without matched items, sorted by type
    Object.values(typeGroups).flat().forEach(item => finalSlot.push(item));
    finalSlot.sort((a, b) => a.type.localeCompare(b.type));

    // 2. Update all tiles status
    const updatedTiles = tiles.map(t => {
      if (t.id === clickedTile.id) return { ...t, status: 'slot' as const };
      if (matchedType && t.type === matchedType && t.status === 'slot') return { ...t, status: 'cleared' as const };
      return t;
    });

    setSlot(finalSlot);
    // 3. Recalculate block status immediately so underlying tiles become available
    setTiles(updateBlockStatus(updatedTiles));

    // Check Win/Loss
    const remainingOnBoard = updatedTiles.filter(t => t.status === 'board').length;
    if (remainingOnBoard === 0 && finalSlot.length === 0) {
      handleVictory();
    } else if (finalSlot.length >= SLOT_SIZE) {
      setStatus(GameStatus.GAMEOVER);
    }
  };

  const handleVictory = async () => {
    setStatus(GameStatus.VICTORY);
    setIsLoading(true);
    const msg = await getNewYearBlessing(LEVELS[currentLevelIdx].name);
    setBlessing(msg);
    setIsLoading(false);
  };

  const nextLevel = () => {
    if (currentLevelIdx < LEVELS.length - 1) {
      startGame(currentLevelIdx + 1);
    } else {
      setStatus(GameStatus.MENU);
    }
  };

  return (
    <div className="relative w-full h-screen bg-[#aa1e1e] overflow-hidden flex flex-col items-center select-none touch-none">
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
        <div className="absolute top-10 left-10 text-8xl md:text-9xl animate-pulse">🏮</div>
        <div className="absolute top-10 right-10 text-8xl md:text-9xl animate-pulse delay-700">🏮</div>
        <div className="absolute bottom-40 left-10 text-8xl md:text-9xl">🧧</div>
        <div className="absolute bottom-40 right-10 text-8xl md:text-9xl">🧧</div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[20rem] md:text-[40rem] font-bold text-yellow-500 opacity-10 chinese-font select-none">马</div>
      </div>

      {/* Music Toggle */}
      <button 
        onClick={toggleMusic}
        className={`fixed top-4 right-4 z-50 w-12 h-12 flex items-center justify-center rounded-full bg-red-800 bg-opacity-80 border-2 border-yellow-500 text-2xl transition-all shadow-lg ${isMusicOn ? 'animate-spin-slow' : 'opacity-40 scale-90'}`}
      >
        {isMusicOn ? '🎵' : '🔇'}
      </button>

      {status === GameStatus.MENU && (
        <div className="z-10 flex flex-col items-center justify-center w-full h-full text-white text-center p-6 space-y-8 animate-in fade-in duration-700">
          <div className="animate-bounce text-8xl md:text-9xl drop-shadow-2xl">🐎</div>
          <div className="space-y-2">
            <h1 className="text-7xl md:text-9xl font-extrabold drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)] text-yellow-400 chinese-font">马了个马</h1>
            <p className="text-2xl md:text-3xl opacity-90 font-light italic tracking-widest text-yellow-100">" 2026 马年新春限定 "</p>
          </div>
          <div className="bg-black bg-opacity-30 px-6 py-3 rounded-2xl border border-yellow-500 border-opacity-30 backdrop-blur-sm">
             <p className="text-yellow-300 text-lg">第二关通过率仅 <span className="font-bold text-3xl text-yellow-400 underline decoration-red-500">0.05%</span></p>
          </div>
          <button 
            onClick={() => startGame(0)}
            className="group relative px-16 py-5 bg-gradient-to-b from-yellow-400 to-yellow-600 hover:from-yellow-300 hover:to-yellow-500 text-red-900 rounded-full text-3xl md:text-4xl font-black transition-all transform hover:scale-110 active:scale-95 shadow-[0_0_30px_rgba(234,179,8,0.5)]"
          >
            <span className="relative z-10">马年开运</span>
            <div className="absolute inset-0 rounded-full bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
          </button>
          <p className="text-red-200 text-sm opacity-60">祝大家马到成功 · 万事胜意</p>
        </div>
      )}

      {status === GameStatus.PLAYING && (
        <div className="flex flex-col w-full h-full animate-in zoom-in-95 duration-500">
          <header className="z-20 w-full flex justify-between items-center px-6 py-4 text-yellow-400 safe-top">
            <button onClick={() => setStatus(GameStatus.MENU)} className="text-lg bg-red-800 bg-opacity-60 px-4 py-1.5 rounded-full border border-yellow-600 active:scale-90 transition-transform">首页</button>
            <div className="flex flex-col items-center">
                <h2 className="text-3xl md:text-4xl font-bold chinese-font tracking-widest drop-shadow-md">{LEVELS[currentLevelIdx].name}</h2>
                <div className="px-3 bg-yellow-500 text-red-900 text-[10px] font-bold rounded-full mt-1">第 {currentLevelIdx + 1} 关</div>
            </div>
            <button onClick={() => startGame(currentLevelIdx)} className="text-lg bg-red-800 bg-opacity-60 px-4 py-1.5 rounded-full border border-yellow-600 active:scale-90 transition-transform">重开</button>
          </header>

          <main className="flex-1 w-full flex items-center justify-center relative overflow-hidden">
            <GameBoard tiles={tiles} onTileClick={handleTileClick} />
          </main>

          <footer className="z-20 w-full pb-8 pt-4 px-4 bg-gradient-to-t from-black via-black/40 to-transparent backdrop-blur-sm safe-bottom">
            <Slot items={slot} />
          </footer>
        </div>
      )}

      {(status === GameStatus.GAMEOVER || status === GameStatus.VICTORY) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-90 p-6 backdrop-blur-md">
          <div className="bg-red-50 p-10 rounded-[3rem] shadow-[0_0_50px_rgba(234,179,8,0.4)] text-center max-w-sm w-full border-4 border-yellow-400 transform animate-in fade-in zoom-in duration-500">
            <h2 className={`text-6xl font-black mb-6 chinese-font ${status === GameStatus.VICTORY ? 'text-green-600' : 'text-red-600'}`}>
              {status === GameStatus.VICTORY ? '大吉大利' : '再接再厉'}
            </h2>
            
            {status === GameStatus.VICTORY ? (
              <div className="flex flex-col gap-6">
                <div className="text-8xl animate-bounce">🐎✨</div>
                <p className="text-gray-700 text-xl font-bold">恭喜你，马到成功！</p>
                {isLoading ? (
                  <div className="flex justify-center py-6">
                    <div className="animate-spin rounded-full h-10 w-10 border-t-4 border-b-4 border-red-600"></div>
                  </div>
                ) : (
                  <div className="bg-yellow-100 p-6 rounded-3xl border-2 border-yellow-300 text-red-800 font-bold italic text-xl shadow-inner leading-relaxed">
                    "{blessing}"
                  </div>
                )}
                <button 
                  onClick={nextLevel}
                  className="w-full py-5 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl text-2xl font-black hover:from-red-500 hover:to-red-600 active:scale-95 transition-all shadow-xl"
                >
                  {currentLevelIdx < LEVELS.length - 1 ? '挑战下一关' : '回到首页'}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                <div className="text-8xl grayscale opacity-30 animate-pulse">🐴💨</div>
                <p className="text-gray-700 text-xl font-bold">棋差一着，马有失蹄！</p>
                <div className="bg-gray-100 p-4 rounded-2xl text-gray-500 text-sm italic">
                  别灰心，这关只有 0.05% 的人能过...
                </div>
                <button 
                  onClick={() => startGame(currentLevelIdx)}
                  className="w-full py-5 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl text-2xl font-black hover:from-red-500 hover:to-red-600 active:scale-95 transition-all shadow-xl mt-2"
                >
                  不服重来
                </button>
                <button 
                  onClick={() => setStatus(GameStatus.MENU)}
                  className="w-full py-2 text-gray-400 hover:text-red-600 font-bold text-lg transition-colors"
                >
                  认输返回
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        .safe-top { padding-top: max(1rem, env(safe-area-inset-top)); }
        .safe-bottom { padding-bottom: max(2rem, env(safe-area-inset-bottom)); }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 6s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default App;


import React, { useState } from 'react';
import { TileData } from '../types';
import { TILE_SIZE } from '../constants';

interface TileProps {
  tile: TileData;
  onClick: (tile: TileData) => void;
  isSlot?: boolean;
}

const Tile: React.FC<TileProps> = ({ tile, onClick, isSlot = false }) => {
  const [isShaking, setIsShaking] = useState(false);

  // Stacking logic: x/y grid units converted to pixels.
  // We use TILE_SIZE/1.5 to allow for overlapping "stacks".
  const styles: React.CSSProperties = isSlot ? {} : {
    position: 'absolute',
    left: `${tile.x * (TILE_SIZE / 1.5)}px`,
    top: `${tile.y * (TILE_SIZE / 1.5)}px`,
    zIndex: tile.z * 10,
    transition: 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)'
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    // Strict block check: Absolutely prevents any interaction if blocked
    if (tile.isBlocked && !isSlot) {
      setIsShaking(true);
      // Brief vibration to indicate it's locked
      setTimeout(() => setIsShaking(false), 300);
      return;
    }
    
    onClick(tile);
  };

  if (tile.status === 'cleared') return null;

  return (
    <div
      onClick={handleClick}
      style={styles}
      className={`
        relative w-14 h-14 md:w-16 md:h-16 flex flex-col items-center justify-center rounded-xl shadow-lg border-b-[6px] 
        ${tile.color} 
        ${tile.isBlocked && !isSlot 
          ? 'brightness-[0.25] saturate-[0.1] cursor-not-allowed opacity-90' 
          : 'brightness-100 hover:-translate-y-1 active:scale-90 cursor-pointer'}
        ${isShaking ? 'animate-shake' : ''}
        border-white border-opacity-40 border-2 select-none touch-manipulation
      `}
    >
      <span className="text-3xl md:text-4xl drop-shadow-md">{tile.icon}</span>
      <span className="text-[10px] md:text-xs font-bold text-red-900 opacity-80 mt-1 chinese-font tracking-tighter">
        {tile.label}
      </span>
      
      {/* 3D Depth Shadow Effect */}
      {!isSlot && (
         <div 
          className="absolute inset-0 bg-black opacity-30 rounded-xl -z-10 translate-x-1 translate-y-3 blur-[2px]"
          style={{ transform: `translateY(${tile.z * 2}px)` }}
         ></div>
      )}
      
      {/* Locked Overlay for blocked tiles - satisfy user request "cannot be selected" */}
      {tile.isBlocked && !isSlot && (
        <div className="absolute inset-0 bg-black bg-opacity-30 rounded-xl flex items-center justify-center pointer-events-none">
           <span className="text-white text-opacity-40 text-xl">🔒</span>
        </div>
      )}

      {/* Layer highlight */}
      {!isSlot && !tile.isBlocked && (
        <div className="absolute top-0 left-0 w-full h-1/3 bg-white opacity-20 rounded-t-xl pointer-events-none"></div>
      )}

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-3px); }
          75% { transform: translateX(3px); }
        }
        .animate-shake {
          animation: shake 0.15s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default Tile;

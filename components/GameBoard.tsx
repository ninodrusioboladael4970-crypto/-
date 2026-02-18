
import React, { useLayoutEffect, useState, useRef, useEffect } from 'react';
import { TileData } from '../types';
import Tile from './Tile';

interface GameBoardProps {
  tiles: TileData[];
  onTileClick: (tile: TileData) => void;
}

const GameBoard: React.FC<GameBoardProps> = ({ tiles, onTileClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const boardTiles = tiles.filter(t => t.status === 'board');

  useLayoutEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      const parent = containerRef.current.parentElement;
      if (!parent) return;

      const padding = 32;
      const targetWidth = 340; 
      const targetHeight = 440; 
      
      const widthScale = (parent.clientWidth - padding) / targetWidth;
      const heightScale = (parent.clientHeight - padding) / targetHeight;
      
      // Increased max scale from 1.2 to 2.5 to handle large screens better
      const newScale = Math.min(widthScale, heightScale, 2.5);
      if (newScale > 0) {
        setScale(newScale);
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      // Use requestAnimationFrame to ensure we measure after layout
      window.requestAnimationFrame(updateScale);
    });

    if (containerRef.current?.parentElement) {
      resizeObserver.observe(containerRef.current.parentElement);
    }

    // Initial call
    updateScale();

    return () => resizeObserver.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center pointer-events-none">
      <div 
        className="relative w-[340px] h-[440px] bg-red-900 bg-opacity-30 rounded-[3rem] p-4 border-4 border-yellow-600 border-opacity-30 shadow-2xl pointer-events-auto"
        style={{ 
          transform: `scale(${scale})`,
          transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
          transformStyle: 'preserve-3d',
          perspective: '1200px'
        }}
      >
        <div className="absolute inset-8 border border-white border-opacity-5 rounded-[2rem] pointer-events-none"></div>
        
        {boardTiles.map((tile) => (
          <Tile key={tile.id} tile={tile} onClick={onTileClick} />
        ))}
        
        {boardTiles.length === 0 && (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-yellow-400 opacity-20 text-8xl chinese-font animate-pulse">福</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GameBoard;

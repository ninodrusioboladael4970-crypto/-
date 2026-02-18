
import React from 'react';
import { TileData } from '../types';
import { SLOT_SIZE } from '../constants';
import Tile from './Tile';

interface SlotProps {
  items: TileData[];
}

const Slot: React.FC<SlotProps> = ({ items }) => {
  const placeholders = Array.from({ length: SLOT_SIZE - items.length });

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex gap-1 md:gap-2 p-2 bg-red-950 bg-opacity-40 rounded-2xl border-2 border-yellow-600 border-opacity-50 shadow-2xl w-full justify-center min-h-[4.5rem] md:min-h-[5.5rem] relative">
        {items.map((item, idx) => (
          <div key={`slot-item-${idx}-${item.id}`} className="flex-shrink-0 animate-pop-in">
            <Tile tile={item} onClick={() => {}} isSlot />
          </div>
        ))}
        {placeholders.map((_, idx) => (
          <div 
            key={`placeholder-${idx}`} 
            className="w-12 h-12 md:w-16 md:h-16 bg-red-900 bg-opacity-10 rounded-xl border border-red-900 border-dashed"
          />
        ))}
      </div>
      
      <div className="mt-3 flex items-center gap-3">
         <div className="h-[2px] w-8 bg-gradient-to-r from-transparent to-yellow-600 opacity-50"></div>
         <div className="text-yellow-500 font-bold text-xs tracking-[0.2em] uppercase chinese-font flex items-center gap-1">
            <span>吉祥槽位 {items.length} / {SLOT_SIZE}</span>
         </div>
         <div className="h-[2px] w-8 bg-gradient-to-l from-transparent to-yellow-600 opacity-50"></div>
      </div>
      
      <style>{`
        @keyframes pop-in {
          0% { transform: scale(1.5) translateY(-20px); opacity: 0; }
          70% { transform: scale(0.9); }
          100% { transform: scale(1); opacity: 1; }
        }
        .animate-pop-in {
          animation: pop-in 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
        }
      `}</style>
    </div>
  );
};

export default Slot;

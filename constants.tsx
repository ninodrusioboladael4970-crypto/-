
import React from 'react';

export const TILE_TYPES = [
  { type: 'horse', icon: '🐎', label: '祥马', color: 'bg-orange-100' },
  { type: 'envelope', icon: '🧧', label: '红包', color: 'bg-red-100' },
  { type: 'firecracker', icon: '🧨', label: '鞭炮', color: 'bg-red-50' },
  { type: 'lantern', icon: '🏮', label: '灯笼', color: 'bg-orange-50' },
  { type: 'ingot', icon: '💰', label: '金元宝', color: 'bg-yellow-100' },
  { type: 'orange', icon: '🍊', label: '大吉', color: 'bg-orange-200' },
  { type: 'lion', icon: '🦁', label: '舞狮', color: 'bg-yellow-50' },
  { type: 'knot', icon: '🪢', label: '中国结', color: 'bg-red-200' },
  { type: 'scroll', icon: '📜', label: '春联', color: 'bg-red-100' },
  { type: 'drum', icon: '🥁', label: '福鼓', color: 'bg-red-50' },
  { type: 'fan', icon: '🪭', label: '折扇', color: 'bg-pink-100' },
  { type: 'temple', icon: '⛩️', label: '福门', color: 'bg-red-50' },
];

export const LEVELS = [
  { id: 1, name: '初出茅庐', tileTypes: 4, totalTriplets: 8, layers: 3 },
  { id: 2, name: '马到成功', tileTypes: 12, totalTriplets: 45, layers: 12 }, // Massive jump in density
  { id: 3, name: '一马当先', tileTypes: 12, totalTriplets: 60, layers: 18 }, // The ultimate challenge
];

export const SLOT_SIZE = 7;
export const TILE_SIZE = 64; // Logical units

import React from 'react';
import { VibeStrategy } from '../types';
import { Sparkles, Loader2 } from 'lucide-react';

interface StrategySelectorProps {
  strategies: VibeStrategy[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  isLoading: boolean;
}

export const StrategySelector: React.FC<StrategySelectorProps> = ({
  strategies,
  selectedId,
  onSelect,
  isLoading
}) => {
  if (isLoading) {
    return (
      <div className="w-full py-8 flex flex-col items-center justify-center border border-gray-800 rounded-xl bg-gray-900/20 border-dashed">
        <Loader2 className="animate-spin text-indigo-500 mb-2" size={24} />
        <p className="text-xs text-gray-500 animate-pulse">正在分析图片并构思剧情...</p>
      </div>
    );
  }

  if (strategies.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-2.5">
      {strategies.map((strategy) => {
        const isSelected = selectedId === strategy.id;
        return (
          <button
            key={strategy.id}
            onClick={() => onSelect(strategy.id)}
            className={`
              relative flex items-center p-3 rounded-xl border text-left transition-all duration-200
              ${isSelected 
                ? 'bg-indigo-900/30 border-indigo-500 ring-1 ring-indigo-500' 
                : 'bg-gray-900/50 border-gray-800 hover:border-gray-600 hover:bg-gray-800'}
            `}
          >
            <div className="w-8 h-8 flex-none rounded-full bg-gray-800 flex items-center justify-center text-lg mr-3 shadow-inner">
              {strategy.emoji}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className={`text-sm font-semibold ${isSelected ? 'text-indigo-200' : 'text-gray-200'}`}>
                {strategy.title}
              </h4>
              <p className="text-xs text-gray-500 truncate">
                {strategy.description}
              </p>
            </div>
            {isSelected && (
               <div className="absolute right-3 top-3">
                 <Sparkles size={14} className="text-indigo-400" />
               </div>
            )}
          </button>
        );
      })}
    </div>
  );
};
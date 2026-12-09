
import React from 'react';
import { Zap, HelpCircle } from 'lucide-react';

interface Props {
    status?: 'Bullish' | 'Bearish';
    onOpenGuide?: (term: string) => void;
}

const SuperTrendStatus: React.FC<Props> = ({ status, onOpenGuide }) => {
    return (
        <div className="bg-gray-800/50 p-2 rounded border border-gray-700/50 flex justify-between items-center text-xs relative group">
             <button 
                onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('SuperTrend')}}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <HelpCircle size={10} />
            </button>
             <span className="text-gray-400 flex items-center gap-1"><Zap size={12}/> SuperTrend:</span>
             <span className={`font-bold mr-3 ${status === 'Bullish' ? 'text-green-400' : status === 'Bearish' ? 'text-red-400' : 'text-gray-400'}`}>
                 {status || 'Neutral'}
             </span>
        </div>
    );
};

export default SuperTrendStatus;

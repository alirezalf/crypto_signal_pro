
import React from 'react';
import { Search, HelpCircle } from 'lucide-react';

interface Props {
    detectedPattern?: string;
    onOpenGuide?: (term: string) => void;
}

const PatternStatus: React.FC<Props> = ({ detectedPattern, onOpenGuide }) => {
    return (
        <div className="bg-gray-800/50 p-2 rounded border border-gray-700/50 flex justify-between items-center text-xs relative group">
             <button 
                onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('Chart Patterns')}}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <HelpCircle size={10} />
            </button>
             <span className="text-gray-400 flex items-center gap-1"><Search size={12}/> Pattern:</span>
             <span className={`font-bold border px-1.5 rounded mr-3 ${detectedPattern?.includes('Bullish') ? 'text-green-400 border-green-500/30 bg-green-500/10' : detectedPattern?.includes('Bearish') ? 'text-red-400 border-red-500/30 bg-red-500/10' : 'text-gray-400 border-gray-600 bg-gray-700/20'}`}>
                 {detectedPattern || 'Scanning...'}
             </span>
        </div>
    );
};

export default PatternStatus;


import React, { useMemo } from 'react';
import { GitMerge, HelpCircle } from 'lucide-react';
import { Candle } from '../../types';
import { calculateCorrelation } from '../../services/indicators';

interface Props {
    candles?: Candle[];
    onOpenGuide?: (term: string) => void;
}

const CorrelationCard: React.FC<Props> = ({ candles, onOpenGuide }) => {
    const btcCorrelation = useMemo(() => {
        if (!candles || candles.length < 30) return 0;
        return calculateCorrelation(candles, 30);
    }, [candles]);

    const formatCorrelation = (val: number) => {
        const color = val > 0.7 ? 'text-green-400' : val < -0.7 ? 'text-red-400' : 'text-yellow-400';
        return <span className={color}>{val.toFixed(2)}</span>;
    };

    return (
        <div className="bg-gray-800/50 p-2 rounded border border-gray-700/50 text-xs relative group">
             <button 
                onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('30D Correlation')}}
                className="absolute top-2 right-2 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <HelpCircle size={10} />
            </button>
             <div className="flex justify-between items-center mb-1">
                <span className="text-gray-400 flex items-center gap-1"><GitMerge size={12}/> 30D Correlation (BTC):</span>
             </div>
             <div className="flex items-center justify-between bg-gray-900 rounded p-1.5">
                 <span className="text-gray-500">Pearson R:</span>
                 <span className="font-mono font-bold">{formatCorrelation(btcCorrelation)}</span>
             </div>
        </div>
    );
};

export default CorrelationCard;


import React from 'react';
import { BarChart, HelpCircle } from 'lucide-react';
import { Coin } from '../../types';

interface Props {
    coin: Coin;
    onOpenGuide?: (term: string) => void;
}

const FundamentalCard: React.FC<Props> = ({ coin, onOpenGuide }) => {
    const formatPrice = (val?: number) => {
        if (val === undefined || !Number.isFinite(val)) return '—';
        if (val < 0.0001) return val.toFixed(8);
        if (val < 1) return val.toFixed(5);
        return val.toFixed(2);
    };

    return (
        <div className="bg-gray-800/50 p-2 rounded border border-gray-700/50 text-xs">
            <div className="flex justify-between items-center mb-1">
                <span className="text-gray-400 flex items-center gap-1"><BarChart size={12}/> Fundamental Data:</span>
            </div>
            <div className="grid grid-cols-2 gap-y-1 gap-x-2 text-[10px]">
                <div className="flex justify-between items-center group cursor-pointer" onClick={() => onOpenGuide && onOpenGuide('M. Cap')}>
                    <span className="text-gray-500 flex gap-1">M.Cap:<HelpCircle size={8} className="opacity-0 group-hover:opacity-100 text-blue-400"/></span>
                    <span className="text-gray-300">{coin.marketCap ?? '—'}</span>
                </div>
                <div className="flex justify-between items-center group cursor-pointer" onClick={() => onOpenGuide && onOpenGuide('Vol 24h')}>
                    <span className="text-gray-500 flex gap-1">Vol 24h:<HelpCircle size={8} className="opacity-0 group-hover:opacity-100 text-blue-400"/></span>
                    <span className="text-gray-300">{coin.vol24h ?? '—'}</span>
                </div>
                <div className="flex justify-between items-center group cursor-pointer" onClick={() => onOpenGuide && onOpenGuide('Dominance')}>
                    <span className="text-gray-500 flex gap-1">Dominance:<HelpCircle size={8} className="opacity-0 group-hover:opacity-100 text-blue-400"/></span>
                    <span className="text-gray-300">{Number.isFinite(coin.dominance) ? `${coin.dominance?.toFixed(1)}%` : '—'}</span>
                </div>
                <div className="flex justify-between items-center group cursor-pointer" onClick={() => onOpenGuide && onOpenGuide('Category')}>
                    <span className="text-gray-500 flex gap-1">Category:<HelpCircle size={8} className="opacity-0 group-hover:opacity-100 text-blue-400"/></span>
                    <span className="text-blue-300">{coin.category}</span>
                </div>
                <div className="flex justify-between col-span-2 border-t border-gray-700 pt-1 mt-1 group cursor-pointer" onClick={() => onOpenGuide && onOpenGuide('AI Fund. Score')}>
                    <span className="text-gray-500 flex gap-1">AI Fund. Score:<HelpCircle size={8} className="opacity-0 group-hover:opacity-100 text-blue-400"/></span>
                    <div className="flex items-center gap-1">
                        {!Number.isFinite(coin.fundamentalScore)
                            ? <span className="text-gray-400">—</span>
                            : <>
                                <div className={`w-2 h-2 rounded-full ${coin.fundamentalScore > 70 ? 'bg-green-500' : coin.fundamentalScore > 40 ? 'bg-yellow-500' : 'bg-red-500'}`}></div>
                                <span className="text-white font-bold">{coin.fundamentalScore.toFixed(0)}/100</span>
                            </>
                        }
                    </div>
                </div>
                
                {/* Support / Resistance */}
                <div className="flex justify-between col-span-2 border-t border-gray-700 pt-1 mt-1 cursor-pointer" onClick={() => onOpenGuide && onOpenGuide('Supp/Res')}>
                    <span className="text-green-500 hover:underline">Supp: {formatPrice(coin.nextSupport)}</span>
                    <span className="text-red-500 hover:underline">Res: {formatPrice(coin.nextResistance)}</span>
                </div>
            </div>
        </div>
    );
};

export default FundamentalCard;


import React, { useState, useEffect, useRef } from 'react';
import { BrainCircuit, ChevronDown, TrendingUp } from 'lucide-react';

interface Props {
    symbol: string;
    viewMode: 'LIVE' | 'PREDICTION' | 'ANALYSIS';
    onChangeViewMode: (mode: 'LIVE' | 'PREDICTION' | 'ANALYSIS') => void;
}

const SymbolTicker: React.FC<Props> = ({ symbol, viewMode, onChangeViewMode }) => {
    const [imgError, setImgError] = useState(false);
    const [open, setOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const baseSymbol = symbol.replace('USDT', '').replace('PERP', '');

    useEffect(() => {
        setImgError(false);
    }, [symbol]);

    useEffect(() => {
        const closeOnOutsideClick = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', closeOnOutsideClick);
        return () => document.removeEventListener('mousedown', closeOnOutsideClick);
    }, []);

    return (
        <div className="relative">
            <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen(value => !value)}
                className="flex items-center gap-2 rounded px-2 py-1 font-bold text-gray-100 hover:bg-gray-800 group"
            >
                {!imgError ? (
                    <img
                        src={`https://cryptologos.cc/logos/${baseSymbol.toLowerCase()}-${baseSymbol.toLowerCase()}-logo.png`}
                        className="h-5 w-5 rounded-full"
                        onError={() => setImgError(true)}
                        alt=""
                    />
                ) : (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-blue-400 bg-blue-600 text-[8px] font-bold text-white">
                        {baseSymbol.substring(0, 2)}
                    </div>
                )}
                {symbol}
                {viewMode === 'PREDICTION' && <span className="rounded bg-amber-500/15 px-1 text-[9px] text-amber-300">پیش‌بینی</span>}
                {viewMode === 'ANALYSIS' && <span className="rounded bg-violet-500/15 px-1 text-[9px] text-violet-300">تحلیل</span>}
                <ChevronDown size={14} className="text-gray-500 group-hover:text-white" />
            </button>
            {open && (
                <div role="menu" className="absolute left-0 top-full z-[100] mt-1 min-w-48 overflow-hidden rounded-lg border border-gray-700 bg-gray-900 p-1 shadow-xl">
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => { onChangeViewMode('LIVE'); setOpen(false); }}
                        className={`flex w-full items-center justify-between rounded px-3 py-2 text-left text-xs ${viewMode === 'LIVE' ? 'bg-gray-800 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
                    >
                        <span>{symbol}</span>
                        <span className="text-[9px] text-emerald-400">نمودار واقعی</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => { onChangeViewMode('PREDICTION'); setOpen(false); }}
                        className={`flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs ${viewMode === 'PREDICTION' ? 'bg-amber-500/10 text-amber-200' : 'text-gray-400 hover:bg-gray-800 hover:text-amber-200'}`}
                    >
                        <TrendingUp size={13} className="text-amber-400" />
                        <span>{symbol} · پیش‌بینی</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => { onChangeViewMode('ANALYSIS'); setOpen(false); }}
                        className={`flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs ${viewMode === 'ANALYSIS' ? 'bg-violet-500/10 text-violet-200' : 'text-gray-300 hover:bg-gray-800 hover:text-violet-200'}`}
                    >
                        <BrainCircuit size={13} className="text-violet-400" />
                        <span>{symbol} · تحلیل</span>
                    </button>
                </div>
            )}
        </div>
    );
};

export default SymbolTicker;

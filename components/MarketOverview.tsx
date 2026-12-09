
import React, { useState } from 'react';
import { Coin } from '../types';
import { Activity, Wallet } from 'lucide-react';
import MarketTable from './market-overview/MarketTable';
import PortfolioView from './market-overview/PortfolioView';

interface Props {
    coins: Coin[];
    onSelectCoin: (coin: Coin) => void;
    onOpenGuide?: (term: string) => void;
}

const MarketOverview: React.FC<Props> = ({ coins, onSelectCoin, onOpenGuide }) => {
    const [activeView, setActiveView] = useState<'MARKET' | 'PORTFOLIO'>('MARKET');

    return (
        <div className="flex flex-col h-full bg-gray-950 overflow-hidden">
            
            {/* View Switcher */}
            <div className="bg-gray-900 border-b border-gray-800 px-4 py-2 flex items-center gap-4 shrink-0">
                <button 
                    onClick={() => setActiveView('MARKET')} 
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeView === 'MARKET' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}
                >
                    <Activity size={16}/> Market Overview
                </button>
                <button 
                    onClick={() => setActiveView('PORTFOLIO')} 
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeView === 'PORTFOLIO' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}
                >
                    <Wallet size={16}/> My Assets (Portfolio)
                </button>
            </div>

            {/* --- MARKET VIEW --- */}
            {activeView === 'MARKET' && <MarketTable coins={coins} onSelectCoin={onSelectCoin} onOpenGuide={onOpenGuide} />}

            {/* --- PORTFOLIO VIEW --- */}
            {activeView === 'PORTFOLIO' && <PortfolioView coins={coins} />}
        </div>
    );
};

export default React.memo(MarketOverview);

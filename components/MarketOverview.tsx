
import React from 'react';
import { Coin, StrategyConfig, StrategyType, StrategyWeights } from '../types';
import MarketTable from './market-overview/MarketTable';
import PortfolioView from './market-overview/PortfolioView';

interface Props {
    coins: Coin[];
    activeView: 'MARKET' | 'PORTFOLIO';
    strategy: StrategyType;
    config: StrategyConfig;
    strategyWeights?: StrategyWeights;
    onSelectCoin: (coin: Coin) => void;
    onOpenGuide?: (term: string) => void;
}

const MarketOverview: React.FC<Props> = ({
    coins,
    activeView,
    strategy,
    config,
    strategyWeights,
    onSelectCoin,
    onOpenGuide
}) => {
    return (
        <div className="flex flex-col h-full bg-gray-950 overflow-hidden">
            {/* --- MARKET VIEW --- */}
            {activeView === 'MARKET' && (
                <MarketTable
                    coins={coins}
                    strategy={strategy}
                    config={config}
                    strategyWeights={strategyWeights}
                    onSelectCoin={onSelectCoin}
                    onOpenGuide={onOpenGuide}
                />
            )}

            {/* --- PORTFOLIO VIEW --- */}
            {activeView === 'PORTFOLIO' && <PortfolioView coins={coins} />}
        </div>
    );
};

export default React.memo(MarketOverview);

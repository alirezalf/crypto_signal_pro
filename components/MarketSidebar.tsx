
import React from 'react';
import { Coin } from '../types';
import { Zap } from 'lucide-react';
import MarketStats from './sidebar/MarketStats';
import CoinFilter from './sidebar/CoinFilter';
import CoinListItem from './sidebar/CoinListItem';
import { useCoinFilter } from '../hooks/useCoinFilter';

interface Props {
  coins: Coin[];
  onSelectCoin: (coin: Coin) => void;
  isOpen: boolean;
  onAddCustomCoin?: (coin: Coin) => void; // Added
  onOpenGuide?: (term: string) => void;
}

const MarketSidebar: React.FC<Props> = ({ coins, onSelectCoin, isOpen, onAddCustomCoin, onOpenGuide }) => {
  const { filter, setFilter, category, setCategory, favorites, toggleFavorite, filteredCoins } = useCoinFilter(coins);

  return (
    <div className={`
      flex flex-col bg-gray-900 border-l border-gray-800 h-full w-full overflow-x-hidden
    `}>
      <div className="p-4 border-b border-gray-800 bg-gray-900 shrink-0">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Zap className="text-yellow-500" fill="currentColor" />
          CryptoSignal <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded font-mono">PRO</span>
        </h1>
      </div>

      <MarketStats onOpenGuide={onOpenGuide} />

      <CoinFilter 
        filter={filter} 
        setFilter={setFilter} 
        category={category} 
        setCategory={setCategory} 
        onAddCustomCoin={onAddCustomCoin} // Pass handler
        filteredCount={filteredCoins.length} // Pass count
      />

      <div className="flex-1 overflow-y-auto hide-scrollbar overflow-x-hidden">
        {filteredCoins.length > 0 ? (
            filteredCoins.map(coin => (
                <CoinListItem 
                    key={coin.id}
                    coin={coin}
                    onSelectCoin={onSelectCoin}
                    isFavorite={favorites.includes(coin.id)}
                    onToggleFavorite={toggleFavorite}
                />
            ))
        ) : (
            <div className="text-center p-4 text-xs text-gray-500">
                در لیست موجود نیست. از دکمه جستجوی آنلاین در بالا استفاده کنید.
            </div>
        )}
      </div>
      
      <div className="p-2 border-t border-gray-800 text-center shrink-0">
          <div className="text-[9px] text-gray-600 font-mono">
              CryptoSignal Pro (Written by Alireza Labbaf)
          </div>
      </div>
    </div>
  );
};

export default MarketSidebar;

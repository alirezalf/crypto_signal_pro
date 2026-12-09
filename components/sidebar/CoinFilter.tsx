import React, { useState } from 'react';
import { Star, Search, Globe, Loader2 } from 'lucide-react';
import { searchCoinsOnAPI } from '../../services/api';
import { Coin } from '../../types';

interface Props {
    filter: string;
    setFilter: (val: string) => void;
    category: string;
    setCategory: (val: string) => void;
    onAddCustomCoin?: (coin: Coin) => void;
    filteredCount: number;
}

const CoinFilter: React.FC<Props> = ({ filter, setFilter, category, setCategory, onAddCustomCoin, filteredCount }) => {
    const categories = ['All', 'Major', 'Layer1', 'DeFi', 'AI', 'Meme', 'Metaverse'];
    const [isSearching, setIsSearching] = useState(false);

    const handleGlobalSearch = async () => {
        if (!filter || filter.length < 2) return;
        setIsSearching(true);
        try {
            const results = await searchCoinsOnAPI(filter);
            if (results && results.length > 0 && onAddCustomCoin) {
                // Add the first matching result that isn't already there
                const match = results[0];
                onAddCustomCoin(match);
                // Clear filter to show it (optional, or keep filter to show just added)
                alert(`ارز ${match.name} پیدا و به لیست اضافه شد.`);
            } else {
                alert('ارزی با این نام در API پیدا نشد.');
            }
        } catch (e) {
            alert('خطا در جستجو.');
        } finally {
            setIsSearching(false);
        }
    };

    return (
      <div className="p-2 w-full flex flex-col shrink-0">
        <div className="relative mb-2 w-full flex gap-1">
            <div className="relative flex-1">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none z-10">
                   <Search size={14} className={`transition-opacity ${filter ? 'opacity-0' : 'opacity-100'}`} />
                </div>
                
                <input 
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    type="text"
                    placeholder="Search Assets..."
                    className="w-full bg-gray-800 text-gray-200 text-xs rounded-lg pl-9 pr-2 py-2 border border-gray-700 hover:border-blue-500 transition-all h-8 outline-none focus:ring-1 focus:ring-blue-500"
                />
            </div>
            
            {/* Show Global Search button if filter exists but no results locally OR explicit request */}
            {filter.length > 1 && (filteredCount === 0) && (
                <button 
                    onClick={handleGlobalSearch}
                    disabled={isSearching}
                    className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-500 transition-colors flex items-center justify-center w-8 shrink-0"
                    title="جستجوی آنلاین در سرور"
                >
                    {isSearching ? <Loader2 size={14} className="animate-spin"/> : <Globe size={14}/>}
                </button>
            )}
        </div>

        {/* Filter Buttons */}
        <div className="relative w-full group">
            <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-gray-900 to-transparent z-10 pointer-events-none"></div>
            <div className="absolute right-0 top-0 bottom-0 w-4 bg-gradient-to-l from-gray-900 to-transparent z-10 pointer-events-none"></div>
            
            <div className="flex gap-2 overflow-x-auto pb-2 w-full hide-scrollbar snap-x px-1" dir="ltr" style={{ scrollbarWidth: 'none' }}>
                <button 
                    onClick={() => setCategory('Fav')}
                    className={`text-[10px] px-2 py-1 rounded-full whitespace-nowrap flex items-center gap-1 transition-all shrink-0 snap-start border ${category === 'Fav' ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50' : 'bg-gray-800 text-gray-400 hover:bg-gray-700 border-transparent'}`}
                    title="Favorites"
                >
                    <Star size={10} fill={category === 'Fav' ? "currentColor" : "none"} />
                </button>
                {categories.map(cat => (
                    <button 
                        key={cat}
                        onClick={() => setCategory(cat)}
                        className={`text-[10px] px-2.5 py-1 rounded-full whitespace-nowrap border shrink-0 snap-start transition-all ${category === cat ? 'bg-blue-600 text-white border-blue-500 shadow-sm' : 'bg-gray-800 text-gray-400 border-gray-700 hover:bg-gray-700'}`}
                    >
                        {cat}
                    </button>
                ))}
            </div>
        </div>
      </div>
    );
};

export default CoinFilter;

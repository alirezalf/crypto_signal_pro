
import React, { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Newspaper } from 'lucide-react';
import { fetchCryptoNews } from '../services/api';

const NewsTicker: React.FC = () => {
  const [news, setNews] = useState<{ id: string, title: string, sentiment: string }[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
      const getNews = async () => {
          const data = await fetchCryptoNews();
          if (data.length > 0) {
              setNews(data);
          } else {
              // Fallback Mock if API fails
              setNews([
                  { id: '1', title: 'Bitcoin breaks key resistance level amid ETF inflows', sentiment: 'Bullish' },
                  { id: '2', title: 'SEC delays decision on Ethereum ETF applications', sentiment: 'Bearish' },
                  { id: '3', title: 'Solana network sees record transaction volume this week', sentiment: 'Bullish' },
                  { id: '4', title: 'Fed Chair Powell hints at interest rate cuts later this year', sentiment: 'Bullish' },
                  { id: '5', title: 'Market volatility increases as whale wallets move funds', sentiment: 'Neutral' },
              ]);
          }
      };
      getNews();
      const interval = setInterval(getNews, 300000); // Refresh data every 5 min
      return () => clearInterval(interval);
  }, []);

  // Carousel Effect
  useEffect(() => {
      if (news.length === 0) return;
      const interval = setInterval(() => {
          setCurrentIndex((prev) => (prev + 1) % news.length);
      }, 4000); // Change news every 4 seconds
      return () => clearInterval(interval);
  }, [news.length]);

  const currentItem = news[currentIndex];

  return (
    <div className="bg-gray-950 border-b border-gray-800 h-8 flex items-center overflow-hidden relative z-20">
      <div className="bg-blue-600 px-3 h-full flex items-center text-xs font-bold text-white z-10 shrink-0 shadow-lg gap-2">
        <Newspaper size={14} />
        News
      </div>
      
      <div className="flex-1 px-4 relative h-full flex items-center bg-gray-900/50">
          {currentItem && (
            <div key={currentItem.id} className="flex items-center gap-2 text-xs text-gray-300 animate-fade-in absolute w-full transition-opacity duration-500">
                {currentItem.sentiment === 'Bullish' && <TrendingUp size={14} className="text-green-500 shrink-0" />}
                {currentItem.sentiment === 'Bearish' && <TrendingDown size={14} className="text-red-500 shrink-0" />}
                {currentItem.sentiment === 'Neutral' && <Minus size={14} className="text-gray-500 shrink-0" />}
                <span className="truncate font-medium">{currentItem.title}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded border ${
                    currentItem.sentiment === 'Bullish' ? 'border-green-500/30 text-green-400 bg-green-500/10' : 
                    currentItem.sentiment === 'Bearish' ? 'border-red-500/30 text-red-400 bg-red-500/10' : 
                    'border-gray-600 text-gray-400'
                }`}>
                    {currentItem.sentiment}
                </span>
            </div>
          )}
      </div>
      
      {/* Pagination Dots */}
      <div className="px-2 flex gap-1 hidden md:flex">
          {news.map((_, idx) => (
              <div key={idx} className={`w-1 h-1 rounded-full transition-all ${idx === currentIndex ? 'bg-blue-500 w-2' : 'bg-gray-700'}`}></div>
          ))}
      </div>
    </div>
  );
};

export default NewsTicker;

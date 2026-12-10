import React, { useEffect, useMemo, useState } from 'react';
import { Newspaper } from 'lucide-react';
import { CryptoNewsItem } from '../types';
import { DEFAULT_NEWS_PROVIDER_ID, NEWS_FEED_PROVIDERS } from '../constants';
import { fetchCryptoNews } from '../services/api';

interface Props {
    primaryProvider?: string;
    fallbackProviders?: string[];
}

const NewsTicker: React.FC<Props> = ({ primaryProvider, fallbackProviders }) => {
    const [news, setNews] = useState<CryptoNewsItem[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const providerOrder = useMemo(() => {
        const primary = NEWS_FEED_PROVIDERS.some(provider => provider.id === primaryProvider)
            ? primaryProvider!
            : DEFAULT_NEWS_PROVIDER_ID;
        const fallbacks = fallbackProviders?.filter(provider =>
            provider !== primary && NEWS_FEED_PROVIDERS.some(source => source.id === provider)
        ) ?? NEWS_FEED_PROVIDERS.map(provider => provider.id).filter(provider => provider !== primary);
        return [primary, ...fallbacks];
    }, [primaryProvider, fallbackProviders]);

    useEffect(() => {
        let isCurrent = true;
        const getNews = async () => {
            setLoading(true);
            try {
                const data = await fetchCryptoNews(providerOrder);
                if (!isCurrent) return;
                setNews(data);
                setCurrentIndex(0);
                setError(null);
            } catch (caught) {
                if (!isCurrent) return;
                setNews([]);
                setError(caught instanceof Error ? caught.message : 'All configured news feeds failed.');
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        void getNews();
        const interval = setInterval(() => void getNews(), 300_000);
        return () => {
            isCurrent = false;
            clearInterval(interval);
        };
    }, [providerOrder]);

    useEffect(() => {
        if (news.length < 2) return;
        const interval = setInterval(() => {
            setCurrentIndex(previous => (previous + 1) % news.length);
        }, 4000);
        return () => clearInterval(interval);
    }, [news.length]);

    const currentItem = news[currentIndex];

    return (
        <div className="bg-gray-950 border-b border-gray-800 h-8 flex items-center overflow-hidden relative z-20">
            <div className="bg-blue-600 px-3 h-full flex items-center text-xs font-bold text-white z-10 shrink-0 shadow-lg gap-2">
                <Newspaper size={14} />
                News
            </div>

            <div className="flex-1 px-4 relative h-full flex items-center bg-gray-900/50 min-w-0">
                {currentItem ? (
                    <div key={currentItem.id} className="flex items-center gap-2 text-xs text-gray-300 animate-fade-in absolute w-full transition-opacity duration-500">
                        {currentItem.url ? (
                            <a
                                href={currentItem.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="truncate font-medium hover:text-blue-300"
                                title={`${currentItem.title} — ${currentItem.source}`}
                            >
                                {currentItem.title}
                            </a>
                        ) : (
                            <span className="truncate font-medium">{currentItem.title}</span>
                        )}
                        <span className="text-[10px] text-gray-500 shrink-0">{currentItem.source}</span>
                    </div>
                ) : (
                    <span role="status" className={`truncate text-xs ${error ? 'text-rose-300' : 'text-gray-500'}`}>
                        {loading ? 'Loading live news…' : error ? `Live news unavailable: ${error}` : 'No live news available.'}
                    </span>
                )}
            </div>

            <div className="px-2 flex gap-1 hidden md:flex" aria-hidden="true">
                {news.map((item, index) => (
                    <div key={item.id} className={`w-1 h-1 rounded-full transition-all ${index === currentIndex ? 'bg-blue-500 w-2' : 'bg-gray-700'}`}></div>
                ))}
            </div>
        </div>
    );
};

export default NewsTicker;

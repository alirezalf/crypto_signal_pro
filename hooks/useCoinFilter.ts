import React, { useState, useMemo } from 'react';
import { Coin } from '../types';

export const useCoinFilter = (coins: Coin[]) => {
    const [filter, setFilter] = useState('');
    const [category, setCategory] = useState<string>('All');
    const [favorites, setFavorites] = useState<string[]>([]);

    const toggleFavorite = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (favorites.includes(id)) setFavorites(favorites.filter(f => f !== id));
        else setFavorites([...favorites, id]);
    };

    const filteredCoins = useMemo(() => {
        return coins.filter(c => {
            const matchesFilter = c.name.toLowerCase().includes(filter.toLowerCase()) || c.symbol.toLowerCase().includes(filter.toLowerCase());
            if (category === 'Fav') return favorites.includes(c.id) && matchesFilter;
            if (category === 'All') return matchesFilter;
            return c.category === category && matchesFilter;
        });
    }, [coins, filter, category, favorites]);

    return { 
        filter, setFilter, 
        category, setCategory, 
        favorites, toggleFavorite, 
        filteredCoins 
    };
};
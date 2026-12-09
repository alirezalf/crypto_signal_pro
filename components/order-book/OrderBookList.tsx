
import React from 'react';
import { OrderBookEntry } from '../../types';

interface Props {
    entries: OrderBookEntry[];
    type: 'ask' | 'bid';
    formatPrice: (val: number) => string;
}

const OrderBookList: React.FC<Props> = ({ entries, type, formatPrice }) => {
    const isAsk = type === 'ask';
    const colorClass = isAsk ? 'text-red-400' : 'text-green-400';
    const bgClass = isAsk ? 'bg-red-500/10' : 'bg-green-500/10';

    // If Ask, we usually show reverse order visually in some layouts, 
    // but here we assume the data is already sorted or handled by parent flex direction.
    // Parent OrderBook uses flex-col-reverse for Asks.

    return (
        <>
            {entries.map((entry) => (
              <div key={`${type}-${entry.price}`} className="flex justify-between px-2 py-0.5 relative hover:bg-gray-800 cursor-pointer group">
                   <div className={`absolute right-0 top-0 bottom-0 transition-all ${bgClass}`} style={{ width: `${entry.percent}%` }}></div>
                   <span className={`z-10 ${colorClass}`}>{formatPrice(entry.price)}</span>
                   <span className="text-gray-300 z-10">{entry.amount.toFixed(3)}</span>
                   <span className="text-gray-500 z-10">{entry.total.toFixed(2)}</span>
              </div>
            ))}
        </>
    );
};

export default OrderBookList;

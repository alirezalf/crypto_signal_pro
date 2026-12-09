
import React from 'react';
import OrderBook from './OrderBook';
import DepthChart from './DepthChart';
import RecentTrades from './RecentTrades';
import { OrderBookEntry, RecentTrade } from '../types';

interface Props {
    orderBookTab: 'BOOK' | 'DEPTH';
    setOrderBookTab: (tab: 'BOOK' | 'DEPTH') => void;
    orderBookData: { asks: OrderBookEntry[], bids: OrderBookEntry[] };
    recentTrades: RecentTrade[];
    orderBookStatus: 'connecting' | 'live' | 'disconnected';
    orderBookSource: string | null;
    orderBookUpdatedAt: number | null;
    orderBookError: string | null;
    fillAvailable?: boolean;
}

const BottomPanel: React.FC<Props> = ({ 
    orderBookTab, setOrderBookTab, orderBookData, recentTrades,
    orderBookStatus, orderBookSource, orderBookUpdatedAt, orderBookError, fillAvailable = false
}) => {
    const sourceNames: Record<string, string> = { binance: 'Binance', kucoin: 'KuCoin', bybit: 'Bybit' };
    const sourceName = orderBookSource ? sourceNames[orderBookSource] ?? orderBookSource : '';
    const connectionLabel = orderBookStatus === 'live'
        ? `Book live${sourceName ? ` - ${sourceName}` : ''}`
        : orderBookStatus === 'connecting'
            ? 'Connecting'
            : orderBookUpdatedAt
                ? `Stale${sourceName ? ` - ${sourceName}` : ''}`
                : 'Disconnected';

    return (
      <div className={`${fillAvailable ? 'min-h-0 flex-1' : 'h-[220px] shrink-0'} border-t border-gray-800 flex bg-gray-900 z-20 w-full`}>
            <div className="w-[60%] border-r border-gray-800 flex flex-col min-w-0">
                <div className="flex border-b border-gray-800 shrink-0">
                    <button onClick={()=>setOrderBookTab('BOOK')} className={`flex-1 py-1 text-[10px] font-bold ${orderBookTab==='BOOK'?'bg-gray-800 text-blue-400 border-b-2 border-blue-500':'text-gray-500 hover:bg-gray-800'}`}>Order Book</button>
                    <button onClick={()=>setOrderBookTab('DEPTH')} className={`flex-1 py-1 text-[10px] font-bold ${orderBookTab==='DEPTH'?'bg-gray-800 text-blue-400 border-b-2 border-blue-500':'text-gray-500 hover:bg-gray-800'}`}>Depth Chart</button>
                </div>
                <div className="flex-1 overflow-hidden relative">
                    {orderBookTab === 'BOOK' ? 
                        <OrderBook data={orderBookData} connectionStatus={orderBookStatus} /> :
                        <DepthChart
                            data={orderBookData}
                            connectionStatus={orderBookStatus}
                            connectionError={orderBookError}
                        />
                    }
                </div>
            </div>
            <div className="w-[40%] flex flex-col min-w-0">
                 <div className="flex items-center justify-between px-2 py-1 text-[10px] font-bold border-b border-gray-800 text-gray-500 shrink-0 bg-gray-850">
                    <span>Last Trades</span>
                    <span
                        className={`flex items-center gap-1 ${orderBookStatus === 'live' ? 'text-emerald-400' : orderBookStatus === 'connecting' ? 'text-amber-400' : 'text-red-400'}`}
                        title={orderBookError ?? (orderBookUpdatedAt ? `Updated ${new Date(orderBookUpdatedAt).toLocaleTimeString()}` : 'No successful live connection yet')}
                    >
                        <span className={`h-1.5 w-1.5 rounded-full ${orderBookStatus === 'live' ? 'bg-emerald-400' : orderBookStatus === 'connecting' ? 'bg-amber-400' : 'bg-red-400'}`} />
                        {connectionLabel}
                        {orderBookUpdatedAt && <span className="font-normal text-gray-600">{new Date(orderBookUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>}
                    </span>
                 </div>
                 <div className="flex-1 overflow-hidden">
                    <RecentTrades trades={recentTrades} />
                 </div>
            </div>
      </div>
    );
};

export default BottomPanel;

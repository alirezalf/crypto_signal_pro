import React, { useState, useMemo, useEffect } from 'react';
import { Coin, PortfolioItem } from '../../types';
import { List, PlusCircle, PieChart, Trash2 } from 'lucide-react';

interface Props {
    coins: Coin[];
}

const PortfolioView: React.FC<Props> = ({ coins }) => {
    // Portfolio State
    const [portfolio, setPortfolio] = useState<PortfolioItem[]>(() => {
        try {
            const saved = localStorage.getItem('crypto_portfolio');
            return saved ? JSON.parse(saved) : [];
        } catch (e) { return []; }
    });
    const [newAssetId, setNewAssetId] = useState<string>('');
    const [newAssetPrice, setNewAssetPrice] = useState<string>('');
    const [newAssetAmount, setNewAssetAmount] = useState<string>('');

    // Save Portfolio Persistence
    useEffect(() => {
        localStorage.setItem('crypto_portfolio', JSON.stringify(portfolio));
    }, [portfolio]);

    const formatPrice = (val: number) => {
        if (!val) return '0.00';
        if (val < 0.0001) return val.toFixed(8);
        if (val < 1) return val.toFixed(5);
        return val.toLocaleString();
    };

    const handleAddAsset = () => {
        if (!newAssetId || !newAssetPrice || !newAssetAmount) return;
        const coin = coins.find(c => c.id === newAssetId);
        if (!coin) return;

        const newItem: PortfolioItem = {
            id: Date.now().toString(),
            coinId: coin.id,
            symbol: coin.symbol,
            buyPrice: parseFloat(newAssetPrice),
            amount: parseFloat(newAssetAmount),
            dateAdded: Date.now()
        };

        setPortfolio([...portfolio, newItem]);
        setNewAssetId(''); setNewAssetPrice(''); setNewAssetAmount('');
    };

    const handleRemoveAsset = (id: string) => {
        setPortfolio(portfolio.filter(p => p.id !== id));
    };

    const portfolioCalculations = useMemo(() => {
        let totalInvested = 0;
        let currentValue = 0;
        
        const items = portfolio.map(item => {
            const coin = coins.find(c => c.id === item.coinId);
            const currentPrice = coin ? coin.currentPrice : item.buyPrice;
            const invested = item.buyPrice * item.amount;
            const current = currentPrice * item.amount;
            const pnl = current - invested;
            const pnlPercent = invested > 0 ? (pnl / invested) * 100 : 0;
            
            totalInvested += invested;
            currentValue += current;

            return { ...item, currentPrice, current, pnl, pnlPercent };
        });

        const totalPnL = currentValue - totalInvested;
        const totalPnLPercent = totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0;

        return { items, totalInvested, currentValue, totalPnL, totalPnLPercent };
    }, [portfolio, coins]);

    return (
        <div 
            className="flex-1 overflow-auto bg-gray-950 p-6 animate-fade-in" 
            onClick={(e) => e.stopPropagation()} 
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
        >
            
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
                    <span className="text-gray-400 text-xs">Total Balance</span>
                    <div className="text-2xl font-mono font-bold text-white mt-1">${portfolioCalculations.currentValue.toLocaleString()}</div>
                </div>
                <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
                    <span className="text-gray-400 text-xs">Invested Amount</span>
                    <div className="text-2xl font-mono font-bold text-gray-300 mt-1">${portfolioCalculations.totalInvested.toLocaleString()}</div>
                </div>
                <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
                    <span className="text-gray-400 text-xs">Total Profit/Loss ($)</span>
                    <div className={`text-2xl font-mono font-bold mt-1 ${portfolioCalculations.totalPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {portfolioCalculations.totalPnL >= 0 ? '+' : ''}{portfolioCalculations.totalPnL.toFixed(2)}
                    </div>
                </div>
                <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
                    <span className="text-gray-400 text-xs">Total Return (%)</span>
                    <div className={`text-2xl font-mono font-bold mt-1 ${portfolioCalculations.totalPnLPercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {portfolioCalculations.totalPnLPercent >= 0 ? '+' : ''}{portfolioCalculations.totalPnLPercent.toFixed(2)}%
                    </div>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
                
                {/* Asset List */}
                <div className="flex-1 bg-gray-900 border border-gray-800 rounded-xl overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-800 font-bold flex items-center gap-2">
                        <List size={18} className="text-blue-500"/> Your Assets
                    </div>
                    <div className="flex-1 overflow-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-gray-850 text-xs text-gray-500 uppercase sticky top-0">
                                <tr>
                                    <th className="p-3">Asset</th>
                                    <th className="p-3">Buy Price</th>
                                    <th className="p-3">Amount</th>
                                    <th className="p-3">Current Price</th>
                                    <th className="p-3">Value</th>
                                    <th className="p-3">PnL</th>
                                    <th className="p-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800 text-sm">
                                {portfolioCalculations.items.map(item => (
                                    <tr key={item.id} className="hover:bg-gray-800/50">
                                        <td className="p-3 font-bold text-white">{item.symbol}</td>
                                        <td className="p-3 text-gray-400 font-mono">${formatPrice(item.buyPrice)}</td>
                                        <td className="p-3 text-white font-mono">{item.amount}</td>
                                        <td className="p-3 text-white font-mono">${formatPrice(item.currentPrice)}</td>
                                        <td className="p-3 text-white font-mono">${item.current.toFixed(2)}</td>
                                        <td className={`p-3 font-mono font-bold ${item.pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                            {item.pnl >= 0 ? '+' : ''}{item.pnl.toFixed(2)} ({item.pnlPercent.toFixed(2)}%)
                                        </td>
                                        <td className="p-3 text-right">
                                            <button onClick={() => handleRemoveAsset(item.id)} className="p-1.5 bg-red-500/10 text-red-500 rounded hover:bg-red-500 hover:text-white transition-colors">
                                                <Trash2 size={14}/>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {portfolio.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="p-8 text-center text-gray-500">No assets added yet. Add one from the right panel.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Add Asset Form */}
                <div className="w-full lg:w-80 bg-gray-900 border border-gray-800 rounded-xl p-4 h-fit">
                    <div className="font-bold mb-4 flex items-center gap-2 border-b border-gray-800 pb-2">
                        <PlusCircle size={18} className="text-green-500"/> Add Transaction
                    </div>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Select Asset</label>
                            <select 
                                className="w-full bg-[#111827] border border-gray-700 rounded p-2 text-sm text-white focus:border-blue-500 outline-none"
                                value={newAssetId}
                                onClick={(e) => e.stopPropagation()} 
                                onChange={(e) => {
                                    setNewAssetId(e.target.value);
                                    const c = coins.find(x => x.id === e.target.value);
                                    if(c) setNewAssetPrice(c.currentPrice.toString());
                                }}
                                style={{ backgroundColor: '#111827', color: 'white' }}
                            >
                                <option value="">-- Select Coin --</option>
                                {coins.map(c => <option key={c.id} value={c.id}>{c.name} ({c.symbol})</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Buy Price ($)</label>
                            <input 
                                type="number" 
                                className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-sm text-white focus:border-blue-500 transition-colors h-9 outline-none"
                                placeholder="0.00"
                                value={newAssetPrice}
                                onChange={(e) => setNewAssetPrice(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Amount (Qty)</label>
                            <input 
                                type="number" 
                                className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-sm text-white focus:border-blue-500 transition-colors h-9 outline-none"
                                placeholder="0.00"
                                value={newAssetAmount}
                                onChange={(e) => setNewAssetAmount(e.target.value)}
                            />
                        </div>
                        <button 
                            onClick={handleAddAsset}
                            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded-lg mt-2 shadow-lg transition-all"
                        >
                            Add to Portfolio
                        </button>
                    </div>
                    
                    <div className="mt-6 border-t border-gray-800 pt-4">
                        <div className="text-xs text-gray-500 mb-2 flex items-center gap-2"><PieChart size={14}/> Allocation Estimate</div>
                        <div className="flex h-2 w-full rounded-full overflow-hidden bg-gray-800">
                            {portfolioCalculations.items.slice(0,5).map((item, i) => (
                                <div 
                                    key={item.id} 
                                    className={`h-full ${['bg-blue-500','bg-green-500','bg-yellow-500','bg-red-500','bg-purple-500'][i%5]}`} 
                                    style={{width: `${(item.current / (portfolioCalculations.currentValue || 1)) * 100}%`}}
                                ></div>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default PortfolioView;

import React from 'react';
import { AlertCircle, History, Percent } from 'lucide-react';
import { StrategyConfig } from '../../types';

interface Props {
    appConfig: StrategyConfig;
    handleConfigChange: (key: keyof StrategyConfig, value: number) => void;
}

const StrategySettings: React.FC<Props> = ({ appConfig, handleConfigChange }) => {
    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h4 className="text-sm font-bold text-gray-400 mb-4 uppercase flex items-center gap-2">
                    <AlertCircle size={14}/> مدیریت ریسک و سرمایه
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">سرمایهٔ حساب (USD)</label>
                        <input
                            type="number"
                            min="1"
                            value={appConfig.investmentAmount}
                            onChange={(e) => handleConfigChange('investmentAmount', Math.max(1, Number(e.target.value)))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white h-9 outline-none focus:border-blue-500"
                        />
                    </div>
                    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">ریسک هر معامله (%)</label>
                        <input
                            type="number"
                            min="0.1"
                            max="5"
                            step="0.1"
                            value={appConfig.riskPerTradePercent ?? 1}
                            onChange={(e) => handleConfigChange('riskPerTradePercent', Math.max(0.1, Math.min(5, Number(e.target.value))))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white h-9 outline-none focus:border-blue-500"
                        />
                    </div>
                    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">ریسک به ریوارد (R/R)</label>
                        <input 
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={appConfig.riskRewardRatio}
                            onChange={(e) => handleConfigChange('riskRewardRatio', Number(e.target.value))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white h-9 outline-none focus:border-blue-500"
                        />
                    </div>
                    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">اهرم معاملاتی (Leverage)</label>
                        <input 
                            type="number"
                            min="1"
                            max="100"
                            value={appConfig.leverage}
                            onChange={(e) => handleConfigChange('leverage', Math.max(1, Math.min(100, Number(e.target.value))))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white h-9 outline-none focus:border-blue-500"
                        />
                    </div>
                     <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">کارمزد صرافی در هر سمت (%)</label>
                        <div className="relative">
                            <input 
                                type="number" 
                                value={appConfig.tradingFees ?? 0.1}
                                min="0"
                                onChange={(e) => handleConfigChange('tradingFees', Math.max(0, Number(e.target.value)))}
                                className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white h-9 outline-none focus:border-blue-500"
                            />
                            <Percent size={14} className="absolute left-3 top-3 text-gray-500 pointer-events-none"/>
                        </div>
                    </div>
                    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">لغزش قیمت در هر سمت (%)</label>
                        <div className="relative">
                            <input 
                                type="number" 
                                value={appConfig.slippage ?? 0.05}
                                min="0"
                                onChange={(e) => handleConfigChange('slippage', Math.max(0, Number(e.target.value)))}
                                className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white h-9 outline-none focus:border-blue-500"
                            />
                            <Percent size={14} className="absolute left-3 top-3 text-gray-500 pointer-events-none"/>
                        </div>
                    </div>
                </div>
            </div>

            <div>
                <h4 className="text-sm font-bold text-gray-400 mb-4 uppercase border-t border-gray-800 pt-4 flex items-center gap-2">
                    <History size={14}/> تنظیمات تکنیکال
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-500 block mb-1">تعداد کندل بک‌تست</label>
                        <input 
                            type="number"
                            value={appConfig.backtestCandles || 300}
                            min="150"
                            max="1000"
                            onChange={(e) => handleConfigChange('backtestCandles', Math.max(150, Math.min(1000, Number(e.target.value))))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-white h-8 outline-none focus:border-blue-500"
                        />
                    </div>
                     <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-500 block mb-1">RSI Period</label>
                        <input 
                            type="number" 
                            min="2"
                            max="100"
                            step="1"
                            value={appConfig.rsiPeriod}
                            onChange={(e) => handleConfigChange('rsiPeriod', Number(e.target.value))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-white h-8 outline-none focus:border-blue-500"
                        />
                    </div>
                    <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-500 block mb-1">MACD Fast</label>
                        <input 
                            type="number" 
                            min="1"
                            max={appConfig.macdSlow - 1}
                            step="1"
                            value={appConfig.macdFast}
                            onChange={(e) => handleConfigChange('macdFast', Number(e.target.value))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-white h-8 outline-none focus:border-blue-500"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StrategySettings;

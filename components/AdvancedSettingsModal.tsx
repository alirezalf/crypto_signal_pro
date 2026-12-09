
import React from 'react';
import { StrategyConfig } from '../types';
import { Sliders, X, Save, Percent, AlertCircle, History } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  config: StrategyConfig;
  setConfig: (c: StrategyConfig) => void;
}

const AdvancedSettingsModal: React.FC<Props> = ({ isOpen, onClose, config, setConfig }) => {
  if (!isOpen) return null;

  const handleChange = (key: keyof StrategyConfig, value: number) => {
    setConfig({ ...config, [key]: value });
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-gray-800 bg-gray-850 rounded-t-xl">
            <h3 className="text-xl font-bold flex items-center gap-2 text-white">
                <Sliders size={20} className="text-blue-500" />
                تنظیمات پیشرفته استراتژی
            </h3>
            <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors p-1 hover:bg-gray-800 rounded">
                <X size={24} />
            </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-6 space-y-6 scroll-smooth custom-scrollbar">
            
            {/* Risk Management Section */}
            <div>
                <h4 className="text-sm font-bold text-gray-400 mb-4 uppercase flex items-center gap-2">
                    <AlertCircle size={14}/> مدیریت ریسک و سرمایه
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">ریسک به ریوارد (R/R)</label>
                        <input 
                            type="number" 
                            step="0.1"
                            value={config.riskRewardRatio}
                            onChange={(e) => handleChange('riskRewardRatio', Number(e.target.value))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white focus:border-blue-500 outline-none"
                        />
                    </div>
                    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">اهرم معاملاتی (Leverage)</label>
                        <input 
                            type="number" 
                            value={config.leverage}
                            onChange={(e) => handleChange('leverage', Number(e.target.value))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white focus:border-blue-500 outline-none"
                        />
                    </div>
                     <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">کارمزد صرافی (%)</label>
                        <div className="relative">
                            <input 
                                type="number" 
                                step="0.01"
                                value={config.tradingFees || 0.1}
                                onChange={(e) => handleChange('tradingFees', Number(e.target.value))}
                                className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white focus:border-blue-500 outline-none"
                            />
                            <Percent size={14} className="absolute left-3 top-3 text-gray-500"/>
                        </div>
                    </div>
                    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-400 block mb-2">لغزش قیمت (Slippage)</label>
                        <div className="relative">
                            <input 
                                type="number" 
                                step="0.01"
                                value={config.slippage || 0.05}
                                onChange={(e) => handleChange('slippage', Number(e.target.value))}
                                className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white focus:border-blue-500 outline-none"
                            />
                            <Percent size={14} className="absolute left-3 top-3 text-gray-500"/>
                        </div>
                    </div>
                </div>
            </div>

            {/* Indicators Config */}
            <div>
                <h4 className="text-sm font-bold text-gray-400 mb-4 uppercase border-t border-gray-800 pt-4 flex items-center gap-2">
                    <History size={14}/> تنظیمات تکنیکال
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-500 block mb-1">تعداد کندل بک‌تست</label>
                        <input 
                            type="number" 
                            min="50"
                            max="1000"
                            value={config.backtestCandles || 300}
                            onChange={(e) => handleChange('backtestCandles', Math.max(50, Math.min(1000, Number(e.target.value))))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-white"
                        />
                        <span className="text-[9px] text-gray-500 mt-1 block">Max: 1000 (API Limitation)</span>
                    </div>
                     <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-500 block mb-1">RSI Period</label>
                        <input 
                            type="number" 
                            value={config.rsiPeriod}
                            onChange={(e) => handleChange('rsiPeriod', Number(e.target.value))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-white"
                        />
                    </div>
                    <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-500 block mb-1">MACD Fast</label>
                        <input 
                            type="number" 
                            value={config.macdFast}
                            onChange={(e) => handleChange('macdFast', Number(e.target.value))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-white"
                        />
                    </div>
                     <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                        <label className="text-xs text-gray-500 block mb-1">MACD Slow</label>
                        <input 
                            type="number" 
                            value={config.macdSlow}
                            onChange={(e) => handleChange('macdSlow', Number(e.target.value))}
                            className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-white"
                        />
                    </div>
                </div>
            </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-gray-850 rounded-b-xl flex justify-end gap-3">
            <button onClick={onClose} className="px-6 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
                انصراف
            </button>
            <button onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 flex items-center gap-2">
                <Save size={16} /> ذخیره تغییرات
            </button>
        </div>

      </div>
    </div>
  );
};

export default AdvancedSettingsModal;

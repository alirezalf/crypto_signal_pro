
import React from 'react';
import { StrategyConfig, StrategyType } from '../types';
import { Activity, Bell, Zap, ZapOff, BellOff } from 'lucide-react';

interface Props {
  config: StrategyConfig;
  setConfig: (config: StrategyConfig) => void;
  strategy: StrategyType;
  setStrategy: (s: StrategyType) => void;
  onOpenAdvanced: () => void;
  autoSignalEnabled: boolean;
  setAutoSignalEnabled: (enabled: boolean) => void;
  alertsEnabled: boolean;
  setAlertsEnabled: (enabled: boolean) => void;
}

const StrategyToolbar: React.FC<Props> = ({ 
    config, setConfig, strategy, setStrategy, 
    onOpenAdvanced, autoSignalEnabled, setAutoSignalEnabled,
    alertsEnabled, setAlertsEnabled
}) => {
  return (
    <div className="bg-gray-850 border-b border-gray-750 p-2 md:p-3 flex flex-wrap md:flex-nowrap gap-3 items-center justify-between sticky top-0 z-30 shadow-lg">
      
      {/* Left: Strategy Selection */}
      <div className="flex items-center gap-2 flex-1 min-w-[200px]">
        <div className="flex items-center gap-2 bg-gray-950 p-1.5 rounded-lg border border-gray-750 w-full md:w-auto">
          <Activity size={16} className="text-blue-500 ml-1" />
          <select 
            value={strategy} 
            onChange={(e) => setStrategy(e.target.value as StrategyType)}
            className="bg-[#111827] text-xs md:text-sm focus:outline-none text-white border-none outline-none w-full"
            style={{ backgroundColor: '#111827', color: 'white' }}
          >
            <option value={StrategyType.HYBRID}>Hybrid Strategy (PRO)</option>
            <option value={StrategyType.SUPERTREND}>SuperTrend Strategy</option>
            <option value={StrategyType.BOLLINGER}>Bollinger Bands Strategy</option>
            <option value={StrategyType.PRICE_ACTION}>Price Action</option>
            <option value={StrategyType.SMC}>Smart Money (SMC)</option>
            <option value={StrategyType.ICHIMOKU}>Ichimoku Cloud</option>
            <option value={StrategyType.RSI}>RSI Momentum</option>
            <option value={StrategyType.MACD}>MACD Trend</option>
          </select>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 ml-auto">
        {/* Auto Signal Toggle */}
        <button 
            onClick={() => setAutoSignalEnabled(!autoSignalEnabled)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] md:text-xs font-bold transition-colors border ${autoSignalEnabled ? 'bg-purple-600 text-white border-purple-500 shadow-lg shadow-purple-500/20' : 'bg-gray-800 text-gray-400 border-gray-700 hover:bg-gray-700'}`}
            title="Automatically track valid signals in Active on the next background scan after candle close. Does not place exchange orders."
        >
            {autoSignalEnabled ? <Zap size={14} className="fill-current"/> : <ZapOff size={14}/>}
            <span>{autoSignalEnabled ? 'Auto Track ON' : 'Auto Track OFF'}</span>
        </button>

        {/* Alert Toggle */}
        <button 
            onClick={() => setAlertsEnabled(!alertsEnabled)}
            className={`p-1.5 rounded-lg transition-colors border ${alertsEnabled ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' : 'bg-gray-800 text-gray-500 border-gray-700 hover:text-gray-300'}`} 
            title={alertsEnabled ? "Alarms Enabled" : "Alarms Muted"}
        >
             {alertsEnabled ? <Bell size={16} /> : <BellOff size={16}/>}
        </button>
      </div>
    </div>
  );
};

export default StrategyToolbar;

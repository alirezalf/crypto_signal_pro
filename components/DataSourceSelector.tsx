
import React from 'react';
import { StrategyConfig } from '../types';
import { Server, Database } from 'lucide-react';
import { EXCHANGES } from '../constants';

interface Props {
  config: StrategyConfig;
  setConfig: (c: StrategyConfig) => void;
}

const DataSourceSelector: React.FC<Props> = ({ config, setConfig }) => {
  return (
    <div className="flex flex-col gap-1 bg-gray-900 border border-gray-800 rounded-lg px-2 py-1 text-[10px] min-w-[120px]">
        {/* Exchange Selector */}
        <div className="flex items-center justify-between gap-2 border-b border-gray-800 pb-1">
            <div className="flex items-center gap-1.5">
                <Server size={10} className="text-blue-500" />
                <select 
                    value={config.exchange} 
                    onChange={(e) => setConfig({...config, exchange: e.target.value})}
                    className="bg-transparent text-gray-300 focus:outline-none cursor-pointer border-none appearance-none font-bold w-16 truncate bg-[#111827]"
                    style={{ backgroundColor: '#111827', color: 'white' }}
                >
                    {EXCHANGES.map(ex => (
                        <option key={ex.id} value={ex.id} className="bg-gray-900 text-white">
                            {ex.name}
                        </option>
                    ))}
                </select>
            </div>
            {EXCHANGES.find(e => e.id === config.exchange)?.status === 'Operational' ? 
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]"></div> : 
                <div className="w-1.5 h-1.5 rounded-full bg-yellow-500"></div>
            }
        </div>

        {/* API Source Selector */}
        <div className="flex items-center gap-1.5 pt-0.5">
            <Database size={10} className="text-purple-500" />
            <select 
                value={config.apiSource} 
                onChange={(e) => setConfig({...config, apiSource: e.target.value as any})}
                className="bg-transparent text-gray-400 focus:outline-none cursor-pointer border-none appearance-none w-full hover:text-white transition-colors bg-[#111827]"
                style={{ backgroundColor: '#111827', color: '#9ca3af' }}
            >
                <option value="WebSocket" className="bg-gray-900 text-white">WebSocket</option>
                <option value="REST" className="bg-gray-900 text-white">REST API</option>
                <option value="Mock" className="bg-gray-900 text-white">Simulation</option>
            </select>
        </div>
    </div>
  );
};

export default DataSourceSelector;

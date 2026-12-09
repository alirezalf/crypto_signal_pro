
import React from 'react';
import { TimeFrame } from '../../types';
import { ChevronDown } from 'lucide-react';

interface Props {
    timeFrame: TimeFrame;
    setTimeFrame: (t: TimeFrame) => void;
}

const TimeframeSelector: React.FC<Props> = ({ timeFrame, setTimeFrame }) => {
    return (
        <>
            {/* Desktop View */}
            <div className="hidden md:flex items-center gap-1 bg-gray-950 p-0.5 rounded-lg border border-gray-800">
                 {[TimeFrame.M1, TimeFrame.M15, TimeFrame.H1, TimeFrame.H4, TimeFrame.D1, TimeFrame.W1, TimeFrame.MN1].map(tf => (
                   <button 
                      key={tf}
                      onClick={(e) => { e.stopPropagation(); setTimeFrame(tf); }}
                      className={`text-[10px] px-2 py-1 rounded transition-all font-bold ${timeFrame === tf ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                   >
                     {tf}
                   </button>
                 ))}
            </div>

            {/* Mobile View - Native Select */}
            <div className="md:hidden relative">
                <select 
                    value={timeFrame}
                    onChange={(e) => setTimeFrame(e.target.value as TimeFrame)}
                    className="appearance-none bg-gray-950 border border-gray-800 text-white text-[10px] font-bold py-1 px-3 pr-7 rounded-lg focus:outline-none focus:border-blue-500"
                >
                    {[TimeFrame.M1, TimeFrame.M15, TimeFrame.H1, TimeFrame.H4, TimeFrame.D1, TimeFrame.W1, TimeFrame.MN1].map(tf => (
                        <option key={tf} value={tf}>{tf}</option>
                    ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-gray-400">
                    <ChevronDown size={12} />
                </div>
            </div>
        </>
    );
};

export default TimeframeSelector;


import React from 'react';
import { calculateSessionStatus, MARKET_SESSIONS } from '../../services/timeUtils';

const SessionInfo: React.FC = () => {
    return (
        <div className="flex gap-2">
            {MARKET_SESSIONS.map(s => {
                const { isOpen, label, timeString } = calculateSessionStatus(s.start, s.end);
                return (
                    <div key={s.name} className="flex flex-col items-center min-w-[50px] group relative">
                        <span className={`${isOpen ? 'text-white font-bold' : 'text-gray-600 grayscale'}`}>{s.name}</span>
                        <span className={`text-[8px] px-1 rounded cursor-help ${isOpen ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'text-gray-500 border border-gray-800'}`}>
                            {isOpen ? 'OPEN' : 'CLOSED'}
                        </span>
                        
                        {/* Hover Countdown */}
                        <div className="absolute top-full mt-1 bg-gray-800 text-white text-[9px] px-2 py-1 rounded shadow-xl border border-gray-700 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
                            {label}: {timeString}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default SessionInfo;

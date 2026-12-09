
import React from 'react';

export const Sparkline = ({ data, color }: { data: number[], color: string }) => {
    if (!data || data.length === 0) return null;
    
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const points = data.map((d, i) => {
        const x = (i / (data.length - 1)) * 60;
        const y = 20 - ((d - min) / range) * 20;
        return `${x},${y}`;
    }).join(' ');
    
    return (
        <svg width="60" height="20" className="overflow-visible">
            <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" />
        </svg>
    );
};

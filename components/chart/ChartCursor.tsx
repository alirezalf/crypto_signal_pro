
import React from 'react';
import { Tooltip, ReferenceLine } from 'recharts';
import { CustomTooltip } from './CustomTooltip';
import { ChartSettings } from '../../types';

interface Props {
    settings: ChartSettings;
    crosshair: { x: any, y: any } | null;
}

export const ChartCursor: React.FC<Props> = ({ settings, crosshair }) => {
    // If tooltip is disabled via toolbar, render nothing
    if (!settings.showTooltip) return null;

    return (
        <>
            <Tooltip 
                content={<CustomTooltip settings={settings} />} 
                cursor={{ stroke: '#787B86', strokeWidth: 1, strokeDasharray: '4 4' }} 
                isAnimationActive={false}
                position={{ y: 0 }} // Optional: Sticky top tooltip or follow mouse
                // Recharts automatically handles the vertical cursor line via the 'cursor' prop above
            />
            
            {/* Additional Crosshair Label on X-Axis (Time) */}
            {crosshair && (
                <ReferenceLine 
                    yAxisId="main" 
                    x={crosshair.x} 
                    stroke="none" // We use the Tooltip's cursor for the line itself
                    isFront={true}
                    label={{ 
                        value: crosshair.x, 
                        position: 'insideBottom', 
                        fill: '#111827', 
                        fontSize: 10, 
                        dy: 12,
                        className: 'bg-white px-2 py-0.5 rounded font-bold shadow-lg' 
                        // Note: className support in Recharts labels varies, usually fill/fontSize is key
                    }} 
                />
            )}
        </>
    );
};

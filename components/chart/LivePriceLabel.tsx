
import React from 'react';
import { ReferenceLine } from 'recharts';

interface Props {
    price: number;
    isUp: boolean;
    domain: [number, number];
}

export const LivePriceLabel: React.FC<Props> = ({ price, isUp, domain }) => {
    const color = isUp ? '#089981' : '#F23645';
    const [min, max] = domain;

    // Visibility Check (using a small epsilon for float precision)
    const isInRange = price >= min && price <= max;
    const isAbove = price > max;
    const isBelow = price < min;

    // Logic: 
    // 1. If in range, pass the EXACT 'price' to ReferenceLine 'y'. Recharts handles the scale.
    // 2. If out of range, we must clamp the Y value to the edge (min or max) so Recharts draws it at the border.
    
    const renderY = isInRange ? price : (isAbove ? max : min);

    const formatPrice = (val: number) => {
        if (!val) return '0.00';
        if (val < 1) return val.toFixed(5);
        return val.toFixed(2);
    };

    return (
        <ReferenceLine 
            yAxisId="main" 
            y={renderY} 
            stroke={isInRange ? color : "none"} // Hide the dotted line if off-screen to avoid confusion
            strokeDasharray="3 3" 
            strokeWidth={1} 
            isFront={true}
            label={({ viewBox }) => {
                // Recharts passes the line coordinates in viewBox
                // y is the pixel position of the line on the chart
                const { y, width } = viewBox;
                const labelX = width; // Right side
                
                return (
                    <g transform={`translate(${labelX}, ${y})`} style={{ pointerEvents: 'none' }}>
                        
                        {/* 1. Pulsing Dot (Only if line is visible/in-range) */}
                        {isInRange && (
                            <circle cx={0} cy={0} r={3} fill={color}>
                                <animate attributeName="r" values="2;4;2" dur="1.5s" repeatCount="indefinite" />
                                <animate attributeName="opacity" values="1;0.6;1" dur="1.5s" repeatCount="indefinite" />
                            </circle>
                        )}

                        {/* 2. Price Tag Background */}
                        <path 
                            d="M 0 0 L 8 -10 L 58 -10 C 60 -10 62 -8 62 -6 L 62 6 C 62 8 60 10 58 10 L 8 10 Z" 
                            fill={isInRange ? color : (isAbove ? '#089981' : '#F23645')} 
                            stroke="none"
                            opacity={isInRange ? 1 : 0.9}
                        />
                        
                        {/* 3. Price Text (Always show ACTUAL price, not clamped value) */}
                        <text 
                            x={35} 
                            y={4} 
                            textAnchor="middle" 
                            fill="white" 
                            fontSize={11} 
                            fontWeight="bold" 
                            fontFamily="monospace"
                        >
                            {formatPrice(price)}
                        </text>

                        {/* 4. Direction Indicators for Off-Screen */}
                        {isAbove && (
                            // Arrow pointing UP
                            <path d="M 35 -14 L 30 -8 L 40 -8 Z" fill="#089981" />
                        )}
                        {isBelow && (
                            // Arrow pointing DOWN
                            <path d="M 35 14 L 30 8 L 40 8 Z" fill="#F23645" />
                        )}
                    </g>
                );
            }}
        />
    );
};

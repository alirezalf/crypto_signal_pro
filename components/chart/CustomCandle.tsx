
import React from 'react';

interface CustomCandleProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: {
    candleHigh: number;
    candleLow: number;
    candleBody: [number, number];
    candleOpen: number;
    candleClose: number;
    [key: string]: any;
  };
}

export const CustomCandle: React.FC<CustomCandleProps> = (props) => {
  const { x, y, width, height, payload } = props;
  
  if (
      x === undefined || y === undefined || width === undefined || height === undefined || 
      !payload
  ) return null;

  const { candleHigh, candleLow, candleOpen, candleClose } = payload;

  const isUp = candleClose >= candleOpen;
  const color = isUp ? '#089981' : '#F23645'; 
  const strokeColor = color;
  
  // Coordinate calculations
  // Recharts passes 'y' as the top of the body, and 'height' as the body height.
  const bodyTop = y;
  const bodyBottom = y + height;
  
  // Calculate price range of the body
  const bodyMax = Math.max(candleOpen, candleClose);
  const bodyMin = Math.min(candleOpen, candleClose);
  const bodyRange = bodyMax - bodyMin;
  
  // SAFEGUARD: Avoid division by zero or massive multipliers for flat candles (Doji)
  // If height is provided but bodyRange is near zero (e.g. data epsilon), 
  // we must be careful.
  
  let pixelsPerUnit = 0;
  if (bodyRange > 0.00000001) {
      pixelsPerUnit = height / bodyRange;
  } else {
      // Fallback: If body is flat, we can't infer scale from body height/range.
      // We essentially skip drawing wicks based on body scale to avoid "infinite shadow" bug.
      // However, usually chartUtils adds an epsilon to bodyRange so it's rarely 0.
      // The bug happens if 'height' is rendered as 1px (min visual) but range is 0.000001.
      // We clamp pixelsPerUnit to a sane limit relative to typical screen coordinates? 
      // Better: assume linear scale if body is too small.
      pixelsPerUnit = 0; 
  }

  // Calculate Wick Lengths
  // If pixelsPerUnit is 0 (flat body safety), we won't draw wicks unless we had chart scale.
  // Since we are inside a shape, if scale is broken, better to hide wicks than fill the screen.
  
  const highWickLen = (candleHigh - bodyMax) * pixelsPerUnit;
  const lowWickLen = (bodyMin - candleLow) * pixelsPerUnit;
  
  // Sanity Check: If a wick is calculated to be larger than 5000px, it's likely a calculation error/glitch.
  const MAX_WICK_RENDER = 5000;
  const safeHighWickLen = Math.min(highWickLen, MAX_WICK_RENDER);
  const safeLowWickLen = Math.min(lowWickLen, MAX_WICK_RENDER);

  const wickX = x + width / 2;
  const wickTopY = bodyTop - safeHighWickLen;
  const wickBottomY = bodyBottom + safeLowWickLen;

  // Visual Min Height for Body
  const minHeight = 1;
  const visualHeight = Math.max(height, minHeight);
  const visualY = height < minHeight ? y - (minHeight - height)/2 : y;

  return (
      <g>
          {/* Main Body */}
          <rect 
            x={x + 1} 
            y={visualY} 
            width={Math.max(1, width - 2)} 
            height={visualHeight} 
            fill={color} 
            stroke="none"
            rx={1}
          />
          
          {/* Upper Wick */}
          {pixelsPerUnit > 0 && (
              <line 
                x1={wickX} 
                y1={wickTopY} 
                x2={wickX} 
                y2={visualY} 
                stroke={strokeColor} 
                strokeWidth={1} 
              />
          )}
          
          {/* Lower Wick */}
          {pixelsPerUnit > 0 && (
              <line 
                x1={wickX} 
                y1={visualY + visualHeight} 
                x2={wickX} 
                y2={wickBottomY} 
                stroke={strokeColor} 
                strokeWidth={1} 
              />
          )}
      </g>
  );
};

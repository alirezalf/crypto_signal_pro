
import React, { useState, useRef, useEffect, useCallback } from 'react';

// --- CONFIGURATION ---
const MIN_ZOOM_CANDLES = 15; // Minimum visible candles (Max Zoom In)
const INITIAL_VIEW_CANDLES = 70; // Default zoom level

interface ViewState {
    start: number;
    end: number;
    initialized: boolean;
}

export const useChartInteraction = (
    dataLength: number, 
    containerRef: React.RefObject<HTMLDivElement>, 
    isActive: boolean
) => {
    // 1. STATE: Keeps track of the visible window (slice of data)
    const [viewState, setViewState] = useState<ViewState>({ start: 0, end: 0, initialized: false });
    
    // 2. REFS: For tracking gestures without triggering re-renders
    const dragRef = useRef<{ x: number, start: number, end: number, windowSize: number } | null>(null);
    const touchRef = useRef<{ dist: number, start: number, end: number, center: number, mode: 'PAN' | 'PINCH' } | null>(null);

    // --- INITIALIZATION ---
    useEffect(() => {
        // Initialize view only when data arrives or resets
        if (dataLength > 0) {
            // If not initialized, set default view to the rightmost candles
            if (!viewState.initialized) {
                setViewState({ 
                    start: Math.max(0, dataLength - INITIAL_VIEW_CANDLES), 
                    end: dataLength,
                    initialized: true 
                });
            } 
            // If already initialized (live update), keep locked to right edge IF user was already there
            else {
                const currentWindowSize = viewState.end - viewState.start;
                const distFromRight = dataLength - viewState.end;
                
                // If user is watching the live edge (within 3 candles), auto-scroll
                if (distFromRight <= 3) {
                    setViewState(prev => ({
                        ...prev,
                        start: Math.max(0, dataLength - currentWindowSize),
                        end: dataLength
                    }));
                }
            }
        }
    }, [dataLength]);

    // --- LOGIC: ZOOMING (Center Focus) ---
    const zoom = useCallback((zoomFactor: number, focusPointRatio: number = 0.5) => {
        setViewState(prev => {
            const currentLength = prev.end - prev.start;
            const newLength = currentLength * zoomFactor; // >1 zooms out, <1 zooms in
            
            // Limit Zoom
            if (newLength < MIN_ZOOM_CANDLES) return prev;
            if (newLength > dataLength) return prev;

            const lengthDiff = newLength - currentLength;
            
            // Distribute the change based on focus (mouse position)
            let newStart = prev.start - (lengthDiff * focusPointRatio);
            let newEnd = prev.end + (lengthDiff * (1 - focusPointRatio));

            // Clamp bounds
            if (newStart < 0) {
                newStart = 0;
                newEnd = Math.min(dataLength, newLength);
            }
            if (newEnd > dataLength) {
                newEnd = dataLength;
                newStart = Math.max(0, dataLength - newLength);
            }

            return { ...prev, start: newStart, end: newEnd };
        });
    }, [dataLength]);


    // ===========================
    // DESKTOP EVENTS (Mouse)
    // ===========================

    const handleWheel = useCallback((e: React.WheelEvent) => {
        if (!isActive) return;
        e.preventDefault();
        // Zoom intensity
        const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;
        zoom(zoomFactor, 0.5); // Zoom to center
    }, [isActive, zoom]);

    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        if (!isActive) return;
        dragRef.current = { 
            x: e.clientX, 
            start: viewState.start, 
            end: viewState.end,
            windowSize: viewState.end - viewState.start 
        };
    }, [isActive, viewState]);

    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        if (!dragRef.current) return;
        
        const deltaX = dragRef.current.x - e.clientX;
        const containerWidth = containerRef.current?.clientWidth || 1000;
        
        // Pixel to Candle conversion
        // IMPORTANT: Use the INITIAL window size to calculate sensitivity, keeping it constant during drag
        const candlesPerPixel = dragRef.current.windowSize / containerWidth;
        const shift = deltaX * candlesPerPixel;

        let newStart = dragRef.current.start + shift;
        let newEnd = dragRef.current.end + shift;
        const fixedWindow = dragRef.current.windowSize;

        // Strict Clamping that PRESERVES window size (No squishing/zooming at edges)
        if (newEnd > dataLength) {
            newEnd = dataLength;
            newStart = dataLength - fixedWindow;
        }
        if (newStart < 0) {
            newStart = 0;
            newEnd = fixedWindow;
        }
        
        setViewState({ start: newStart, end: newEnd, initialized: true });

    }, [dataLength, isActive]);

    const handleMouseUp = useCallback(() => {
        dragRef.current = null;
    }, []);

    // ===========================
    // MOBILE EVENTS (Touch)
    // ===========================

    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        if (!isActive) return;
        
        if (e.touches.length === 1) {
            touchRef.current = { 
                mode: 'PAN',
                dist: 0,
                center: 0,
                start: viewState.start, 
                end: viewState.end,
            };
            dragRef.current = { 
                x: e.touches[0].clientX, 
                start: viewState.start, 
                end: viewState.end,
                windowSize: viewState.end - viewState.start
            };
        } 
        else if (e.touches.length === 2) {
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
            
            dragRef.current = null; // Cancel pan
            touchRef.current = { 
                mode: 'PINCH',
                dist, 
                start: viewState.start, 
                end: viewState.end, 
                center: (viewState.start + viewState.end) / 2 
            };
        }
    }, [isActive, viewState]);

    const handleTouchMove = useCallback((e: React.TouchEvent) => {
        if (!isActive) return;

        // 1. PAN (1 Finger)
        // Strict check: Must have dragRef initialized as PAN
        if (e.touches.length === 1 && dragRef.current && (!touchRef.current || touchRef.current.mode === 'PAN')) {
            const deltaX = dragRef.current.x - e.touches[0].clientX;
            const containerWidth = containerRef.current?.clientWidth || 300;
            
            const candlesPerPixel = dragRef.current.windowSize / containerWidth;
            const shift = deltaX * candlesPerPixel;
            
            let finalStart = dragRef.current.start + shift;
            let finalEnd = dragRef.current.end + shift;
            const fixedWindow = dragRef.current.windowSize;
            
            // STRICT CLAMP: Ensure window size never changes (no zoom effect)
            if (finalEnd > dataLength) {
                finalEnd = dataLength;
                finalStart = dataLength - fixedWindow;
            }
            if (finalStart < 0) {
                finalStart = 0;
                finalEnd = fixedWindow;
            }
            
            setViewState({ start: finalStart, end: finalEnd, initialized: true });
        } 
        // 2. ZOOM (2 Fingers)
        else if (e.touches.length === 2 && touchRef.current && touchRef.current.mode === 'PINCH') {
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const newDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
            
            if (touchRef.current.dist > 0) {
                const scale = touchRef.current.dist / newDist; 
                const range = touchRef.current.end - touchRef.current.start;
                const newRange = range * scale;
                
                // Limit Zoom
                if (newRange >= MIN_ZOOM_CANDLES && newRange <= dataLength) {
                    const change = (newRange - range) / 2;
                    let s = touchRef.current.start - change;
                    let e = touchRef.current.end + change;
                    
                    if (s < 0) s = 0;
                    if (e > dataLength) e = dataLength;
                    
                    setViewState(prev => ({ ...prev, start: s, end: e }));
                }
            }
        }
    }, [isActive, dataLength]);

    const handleTouchEnd = useCallback(() => {
        dragRef.current = null;
        touchRef.current = null;
    }, []);

    // --- CONTROLS ---
    const resetZoom = useCallback(() => {
        // Force jump to exact end
        setViewState({ 
            start: Math.max(0, dataLength - INITIAL_VIEW_CANDLES), 
            end: dataLength, 
            initialized: true 
        });
    }, [dataLength]);

    const zoomIn = () => zoom(0.9);
    const zoomOut = () => zoom(1.1);

    return {
        viewState,
        handlers: {
            onWheel: handleWheel,
            onMouseDown: handleMouseDown,
            onMouseMove: handleMouseMove,
            onMouseUp: handleMouseUp,
            onMouseLeave: handleMouseUp,
            onTouchStart: handleTouchStart,
            onTouchMove: handleTouchMove,
            onTouchEnd: handleTouchEnd
        },
        controls: {
            zoomIn,
            zoomOut,
            resetZoom
        }
    };
};

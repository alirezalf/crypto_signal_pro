
import React, { useState, useEffect, useRef } from 'react';
import { SignalResult, Coin, SignalType } from '../types';
import { NotificationToast } from './ui/NotificationToast';

interface Props {
    activeCoinId: string;
    activeCoinData: { signal: SignalResult; candles: any[] } | null;
    marketCoins: Coin[];
}

export const AlertsSystem: React.FC<Props> = ({ activeCoinId, activeCoinData, marketCoins }) => {
    const [alerts, setAlerts] = useState<{id: number, msg: string, type: 'info'|'warning'|'success'|'danger', coinId: string}[]>([]);
    
    const alertHistory = useRef<Map<string, number>>(new Map());
    const mutedCoins = useRef<Set<string>>(new Set());

    // --- MANUAL TEST LISTENER ---
    useEffect(() => {
        const handleTestAlert = () => {
            const now = Date.now();
            addAlert({
                id: now,
                msg: "🔔 Test Notification: System is Operational",
                type: 'success',
                coinId: 'TEST'
            });
        };
        window.addEventListener('trigger-test-alert', handleTestAlert);
        return () => window.removeEventListener('trigger-test-alert', handleTestAlert);
    }, []);

    useEffect(() => {
        if (!activeCoinData || !activeCoinData.candles || activeCoinData.candles.length < 2 || activeCoinId === 'OVERVIEW') return;
        
        const now = Date.now();
        if (mutedCoins.current.has(activeCoinId)) return;

        const currentPrice = activeCoinData.candles[activeCoinData.candles.length - 1].close;
        const prevPrice = activeCoinData.candles[activeCoinData.candles.length - 2].close;
        const coinName = marketCoins.find(c => c.id === activeCoinId)?.name || activeCoinId;
        
        // --- 1. Volatility Alert Logic ---
        const changePct = ((currentPrice - prevPrice) / prevPrice) * 100;
        if (Math.abs(changePct) > 1.2) { 
            const alertKey = `${activeCoinId}-VOLATILITY`;
            const lastTime = alertHistory.current.get(alertKey) || 0;

            if (now - lastTime > 60000) {
                const direction = changePct > 0 ? 'PUMP 🚀' : 'DUMP 🔻';
                addAlert({ 
                    id: now, 
                    msg: `${coinName}: ${direction} (${Math.abs(changePct).toFixed(2)}%)`, 
                    type: 'warning',
                    coinId: activeCoinId
                });
                alertHistory.current.set(alertKey, now);
            }
        }

        // --- 2. Strong Signal Alert Logic ---
        const sigType = activeCoinData.signal.type;
        if (sigType === SignalType.STRONG_BUY || sigType === SignalType.STRONG_SELL) {
             const alertKey = `${activeCoinId}-${sigType}`;
             const lastTime = alertHistory.current.get(alertKey) || 0;

             if (now - lastTime > 60000) {
                 addAlert({ 
                    id: now + 1, 
                    msg: `Signal Detected: ${coinName} ${sigType.replace('STRONG_', '')}`, 
                    type: sigType === SignalType.STRONG_BUY ? 'success' : 'danger',
                    coinId: activeCoinId
                 });
                 alertHistory.current.set(alertKey, now);
             }
        }

    }, [activeCoinData, activeCoinId, marketCoins]);

    const addAlert = (alert: {id: number, msg: string, type: 'info'|'warning'|'success'|'danger', coinId: string}) => {
        setAlerts(prev => {
            const cleanPrev = prev.filter(a => a.msg !== alert.msg); 
            return [alert, ...cleanPrev].slice(0, 3); 
        });
        
        setTimeout(() => {
            setAlerts(prev => prev.filter(a => a.id !== alert.id));
        }, 6000);
    };

    const handleMuteCoin = (coinId: string, alertId: number) => {
        if(coinId !== 'TEST') mutedCoins.current.add(coinId);
        setAlerts(prev => prev.filter(a => a.id !== alertId)); 
    };

    return (
        <div className="fixed bottom-4 left-4 z-[200] flex w-[90%] max-w-sm flex-col-reverse items-start gap-2 pointer-events-none">
            {alerts.map(alert => (
                <NotificationToast 
                    key={alert.id}
                    alert={alert}
                    onDismiss={(id) => setAlerts(p => p.filter(a => a.id !== id))}
                    onMute={handleMuteCoin}
                />
            ))}
        </div>
    );
};

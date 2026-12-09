
import React from 'react';
import { Bell, X, AlertTriangle, Zap, CheckCircle2, EyeOff } from 'lucide-react';

interface AlertProps {
    id: number;
    msg: string;
    type: 'info'|'warning'|'success'|'danger';
    coinId: string;
}

interface Props {
    alert: AlertProps;
    onDismiss: (id: number) => void;
    onMute: (coinId: string, id: number) => void;
}

export const NotificationToast: React.FC<Props> = ({ alert, onDismiss, onMute }) => {
    const getStyles = () => {
        switch (alert.type) {
            case 'warning': return 'bg-yellow-900/95 border-yellow-500 text-yellow-100 shadow-yellow-900/20';
            case 'success': return 'bg-green-900/95 border-green-500 text-green-100 shadow-green-900/20';
            case 'danger': return 'bg-red-900/95 border-red-500 text-red-100 shadow-red-900/20';
            default: return 'bg-gray-800/95 border-gray-600 text-white shadow-black/50';
        }
    };

    const getIcon = () => {
        switch (alert.type) {
            case 'warning': return <AlertTriangle size={20} className="animate-pulse shrink-0" />;
            case 'success': return <CheckCircle2 size={20} className="shrink-0" />;
            case 'danger': return <Zap size={20} className="shrink-0" />;
            default: return <Bell size={20} className="shrink-0" />;
        }
    };

    return (
        <div className={`pointer-events-auto w-full border pl-3 pr-2 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-slide-in-up backdrop-blur-md transition-all ${getStyles()}`}>
            {getIcon()}
            
            <span className="text-xs font-bold flex-1 text-left truncate leading-tight">
                {alert.msg}
            </span>
            
            <div className="flex items-center gap-1 border-l border-white/20 pl-2 shrink-0">
                <button 
                    onClick={() => onMute(alert.coinId, alert.id)} 
                    className="text-white/60 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
                    title="Mute Alerts for this Coin"
                >
                    <EyeOff size={16}/>
                </button>
                <button 
                    onClick={() => onDismiss(alert.id)} 
                    className="text-white/60 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
                >
                    <X size={16}/>
                </button>
            </div>
        </div>
    );
};

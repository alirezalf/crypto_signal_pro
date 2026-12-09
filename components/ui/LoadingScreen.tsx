
import React from 'react';
import { Loader2, Zap } from 'lucide-react';
import { APP_INFO } from '../../constants';

interface Props {
    message: string;
}

const LoadingScreen: React.FC<Props> = ({ message }) => {
    return (
        <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0b0e14] text-white relative overflow-hidden font-sans" dir="ltr">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-gray-900 to-black pointer-events-none"></div>
            <div className="relative z-10 flex flex-col items-center gap-6 animate-fade-in">
                <div className="relative group cursor-default">
                    <div className="absolute inset-0 bg-blue-500 blur-3xl opacity-20 rounded-full animate-pulse group-hover:opacity-30 transition-opacity"></div>
                    <div className="bg-gray-900/80 p-6 rounded-3xl border border-gray-800 shadow-2xl relative backdrop-blur-md flex items-center justify-center">
                        <Zap size={64} className="text-blue-500 fill-blue-500/10 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]" />
                    </div>
                </div>
                <div className="text-center space-y-3">
                    <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-white drop-shadow-2xl">
                        CryptoSignal <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">Pro</span>
                    </h1>
                    <div className="flex flex-col items-center justify-center gap-2">
                        <span className="h-px w-16 bg-gradient-to-r from-transparent via-gray-700 to-transparent"></span>
                        <p className="text-xs text-gray-400 font-mono tracking-[0.3em] uppercase">
                            Written by Alireza Labbaf
                        </p>
                        <span className="h-px w-16 bg-gradient-to-r from-transparent via-gray-700 to-transparent"></span>
                    </div>
                </div>
                <div className="flex flex-col items-center gap-3 mt-8 w-64">
                    <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden relative">
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-500 to-blue-600 animate-loading-bar rounded-full w-full opacity-80"></div>
                    </div>
                    <span className="text-[10px] text-gray-500 font-mono animate-pulse flex items-center gap-2">
                        <Loader2 size={10} className="animate-spin"/> {message}
                    </span>
                </div>
            </div>
            <div className="absolute bottom-6 text-[9px] text-gray-600 font-mono flex gap-4">
                <span>v{APP_INFO.version}</span>
                <span>•</span>
                <span>Secure Connection</span>
            </div>
        </div>
    );
};

export default LoadingScreen;


import React from 'react';
import { Info, User, Mail, Phone } from 'lucide-react';
import { APP_INFO } from '../../constants';

const AboutTab: React.FC = () => {
    return (
        <div className="space-y-6 animate-fade-in text-center">
            <div className="flex flex-col items-center gap-2 mb-4">
                <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mb-2 animate-pulse">
                    <Info size={32} className="text-blue-500"/>
                </div>
                <h2 className="text-2xl font-black text-white">{APP_INFO.name}</h2>
                <span className="text-sm bg-gray-800 px-3 py-1 rounded-full text-blue-300 font-mono border border-gray-700">
                    Version {APP_INFO.version}
                </span>
            </div>

            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700 space-y-3 max-w-sm mx-auto">
                <div className="flex items-center gap-3 p-2 bg-gray-900 rounded-lg border border-gray-800">
                    <User size={18} className="text-gray-400"/>
                    <div className="text-right">
                        <span className="block text-[10px] text-gray-500">طراح و توسعه‌دهنده</span>
                        <span className="text-sm font-bold text-white">{APP_INFO.author}</span>
                    </div>
                </div>
                
                <a href={`mailto:${APP_INFO.email}`} className="flex items-center gap-3 p-2 bg-gray-900 rounded-lg border border-gray-800 hover:border-blue-500/50 transition-colors group">
                    <Mail size={18} className="text-blue-400 group-hover:text-blue-300"/>
                    <div className="text-right">
                        <span className="block text-[10px] text-gray-500">پست الکترونیک</span>
                        <span className="text-sm font-mono text-gray-300 group-hover:text-white">{APP_INFO.email}</span>
                    </div>
                </a>

                <div className="flex items-center gap-3 p-2 bg-gray-900 rounded-lg border border-gray-800">
                    <Phone size={18} className="text-green-400"/>
                    <div className="text-right w-full">
                        <span className="block text-[10px] text-gray-500">شماره تماس</span>
                        <span className="text-sm font-mono text-gray-300 block text-left" dir="ltr">{APP_INFO.phone}</span>
                    </div>
                </div>
            </div>

            <p className="text-xs text-gray-600 mt-4">
                © {APP_INFO.year} تمامی حقوق برای {APP_INFO.author} محفوظ است.
            </p>
        </div>
    );
};

export default AboutTab;

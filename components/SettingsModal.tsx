import React, { useState } from 'react';
import { TelegramConfig, StrategyConfig } from '../types';
import { Settings, X, Send, Server, Sliders, Save, AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { fetchWithRetry } from '../services/api';
import { requestLocalApi } from '../services/localApiClient';
import { DEFAULT_ECONOMIC_CALENDAR_URL } from '../constants';

// Sub-components
import TelegramSettings from './settings/TelegramSettings';
import ApiSettings from './settings/ApiSettings';
import StrategySettings from './settings/StrategySettings';
import AboutTab from './settings/AboutTab';
import AdminSettings from './settings/AdminSettings';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  config: TelegramConfig;
  setConfig: (config: TelegramConfig) => void;
  appConfig: StrategyConfig;
  setAppConfig: (c: StrategyConfig) => void;
  onSave?: () => void; 
}

const SettingsModal: React.FC<Props> = ({ isOpen, onClose, config, setConfig, appConfig, setAppConfig, onSave }) => {
  const [activeTab, setActiveTab] = useState<'TELEGRAM' | 'API' | 'STRATEGY' | 'ABOUT' | 'ADMIN'>('TELEGRAM');
  const [userRole, setUserRole] = useState<string>('user');

  React.useEffect(() => {
      const role = sessionStorage.getItem('user_role');
      if (role) setUserRole(role);
  }, [isOpen]);

  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState<{type: 'success'|'error', text: string} | null>(null);

  if (!isOpen) return null;

  // --- HANDLERS ---
  const handleConfigChange = (key: keyof StrategyConfig, value: number) => {
    const safeValue = Number.isFinite(value) ? value : 0;
    if (key === 'rsiPeriod') {
        value = Math.max(2, Math.min(100, Math.floor(safeValue)));
    } else if (key === 'macdFast') {
        value = Math.max(1, Math.min(appConfig.macdSlow - 1, Math.floor(safeValue)));
    }
    setAppConfig({ ...appConfig, [key]: value });
  };

  const handleTestTelegram = async () => {
      if (!config.botToken || !config.chatId) {
          setTestMessage({type: 'error', text: 'لطفا توکن و آیدی چت را وارد کنید.'});
          return;
      }
      setTesting(true);
      setTestMessage(null);
      
      const message = encodeURIComponent("✅ اتصال ربات CryptoSignal Pro به کانال شما با موفقیت انجام شد.");
      const directUrl = `https://api.telegram.org/bot${config.botToken}/sendMessage?chat_id=${config.chatId}&text=${message}`;
      
      try {
          const data = await fetchWithRetry(directUrl);
          if (data.ok) {
              setConfig({ ...config, isVerified: true });
              setTestMessage({type: 'success', text: `اتصال برقرار شد! ارسال به: ${data.result.chat.title || 'کاربر'}`});
          } else {
              setConfig({ ...config, isVerified: false });
              setTestMessage({type: 'error', text: `خطای تلگرام: ${data.description}`});
          }
      } catch (error) {
          setConfig({ ...config, isVerified: false });
          setTestMessage({ type: 'error', text: 'خطا در برقراری ارتباط. لطفا فیلترشکن خود را بررسی کنید.' });
      } finally {
          setTesting(false);
      }
  };

  const handleTestApi = async (url: string) => {
      setTesting(true);
      setTestMessage(null);
      try {
          if (url === DEFAULT_ECONOMIC_CALENDAR_URL) {
              const response = await fetch('/api/market/economic-calendar', { cache: 'no-store' });
              const payload = await response.json();
              if (!response.ok) {
                  throw new Error(
                      payload && typeof payload === 'object' && typeof payload.error === 'string'
                          ? payload.error
                          : `Economic calendar endpoint returned HTTP ${response.status}`
                  );
              }
              if (!payload || !Array.isArray(payload.data)) {
                  throw new Error('Economic calendar endpoint returned invalid data.');
              }
          } else {
              await fetchWithRetry(url);
          }
          setTestMessage({type: 'success', text: 'ارتباط با API موفقیت آمیز بود.'});
      } catch (error) {
          setTestMessage({
              type: 'error',
              text: error instanceof Error ? error.message : 'عدم دسترسی به API (خطای شبکه/CORS).'
          });
      } finally {
          setTesting(false);
      }
  };

  const handleTestDatabase = async () => {
      setTesting(true);
      setTestMessage(null);
      try {
          const result = await requestLocalApi<{ success: boolean; storage: string }>('/api/health');
          setTestMessage({type: 'success', text: `ذخیره‌سازی محلی ${result.storage} فعال است.`});
      } catch (error) {
          setTestMessage({type: 'error', text: error instanceof Error ? error.message : 'ارتباط با سرور محلی برقرار نشد.'});
      } finally {
          setTesting(false);
      }
  };

  const handleSelectApi = (id: string, url: string) => {
      setAppConfig({ ...appConfig, activeApiId: id, customApiUrl: '' });
      setTestMessage({type: 'success', text: `منبع داده به ${id.toUpperCase()} تغییر یافت.`});
  };

  const handleSaveAndClose = () => {
      if (onSave) onSave();
      onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in" dir="rtl" onClick={onClose}>
      <div 
        className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()} 
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-850">
            <h3 className="text-lg font-bold flex items-center gap-2 text-white">
                <Settings size={20} className="text-blue-500" />
                تنظیمات جامع برنامه
            </h3>
            <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors"><X size={20} /></button>
        </div>

        {/* Tabs */}
        <div className="flex bg-gray-900 border-b border-gray-800 overflow-x-auto hide-scrollbar">
            <button 
                onClick={() => { setActiveTab('TELEGRAM'); setTestMessage(null); }}
                className={`flex-1 py-3 px-4 text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'TELEGRAM' ? 'text-blue-400 border-b-2 border-blue-500 bg-gray-800/50' : 'text-gray-500 hover:bg-gray-800'}`}
            >
                <Send size={16}/> تلگرام
            </button>
            <button 
                onClick={() => { setActiveTab('API'); setTestMessage(null); }}
                className={`flex-1 py-3 px-4 text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'API' ? 'text-purple-400 border-b-2 border-purple-500 bg-gray-800/50' : 'text-gray-500 hover:bg-gray-800'}`}
            >
                <Server size={16}/> API
            </button>
            <button 
                onClick={() => { setActiveTab('STRATEGY'); setTestMessage(null); }}
                className={`flex-1 py-3 px-4 text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'STRATEGY' ? 'text-green-400 border-b-2 border-green-500 bg-gray-800/50' : 'text-gray-500 hover:bg-gray-800'}`}
            >
                <Sliders size={16}/> استراتژی
            </button>
            <button 
                onClick={() => { setActiveTab('ABOUT'); setTestMessage(null); }}
                className={`flex-1 py-3 px-4 text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'ABOUT' ? 'text-cyan-400 border-b-2 border-cyan-500 bg-gray-800/50' : 'text-gray-500 hover:bg-gray-800'}`}
            >
                <Info size={16}/> درباره ما
            </button>
            {userRole === 'admin' && (
                <button 
                    onClick={() => { setActiveTab('ADMIN'); setTestMessage(null); }}
                    className={`flex-1 py-3 px-4 text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap ${activeTab === 'ADMIN' ? 'text-red-400 border-b-2 border-red-500 bg-gray-800/50' : 'text-gray-500 hover:bg-gray-800'}`}
                >
                    <ShieldCheck size={16}/> مدیریت
                </button>
            )}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
            
            {activeTab === 'TELEGRAM' && (
                <TelegramSettings 
                    config={config} 
                    setConfig={setConfig} 
                    testing={testing} 
                    handleTestTelegram={handleTestTelegram} 
                />
            )}

            {activeTab === 'API' && (
                <ApiSettings 
                    appConfig={appConfig} 
                    setAppConfig={setAppConfig} 
                    handleTestApi={handleTestApi} 
                    handleSelectApi={handleSelectApi} 
                    handleTestDatabase={handleTestDatabase}
                />
            )}

            {activeTab === 'STRATEGY' && (
                <StrategySettings 
                    appConfig={appConfig} 
                    handleConfigChange={handleConfigChange} 
                />
            )}

            {activeTab === 'ABOUT' && <AboutTab />}
            
            {activeTab === 'ADMIN' && userRole === 'admin' && <AdminSettings />}

            {/* Status Messages */}
            {testMessage && (
                <div className={`mt-4 text-xs p-3 rounded flex items-center gap-2 ${testMessage.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                    {testMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                    <span className="leading-snug">{testMessage.text}</span>
                </div>
            )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-gray-850 flex justify-end gap-3">
            <button onClick={onClose} className="px-6 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
                بستن
            </button>
            {activeTab !== 'ABOUT' && (
                <button onClick={handleSaveAndClose} className="px-6 py-2 rounded-lg text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 flex items-center gap-2">
                    <Save size={16} /> ذخیره در SQLite
                </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;


import React, { useState, useEffect } from 'react';
import { Coin } from '../types';
import { Menu, X, Settings, LayoutGrid, Clock, BookOpen, BookOpenText, Eye, Maximize, Minimize, Workflow, LogOut } from 'lucide-react';
import SessionInfo from './header/SessionInfo';
import LogoutModal from './LogoutModal';

interface Props {
  coins: Coin[];
  openTabs: string[];
  activeTab: string;
  onTabSelect: (id: string) => void;
  onTabClose: (e: React.MouseEvent, id: string) => void;
  onOpenSidebar: () => void;
  showMarketSidebar: boolean;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onOpenStrategyMethods: () => void;
  onOpenDashboardView: () => void;
  onToggleFullScreen?: () => void;
  isFullScreen?: boolean;
  onOpenTracer?: () => void;
  onLogout?: () => void;
}

const DashboardHeader: React.FC<Props> = ({ 
  coins, 
  openTabs, 
  activeTab, 
  onTabSelect, 
  onTabClose, 
  onOpenSidebar, 
  showMarketSidebar,
  onOpenSettings,
  onOpenGuide,
  onOpenStrategyMethods,
  onOpenDashboardView,
  onToggleFullScreen,
  isFullScreen,
  onOpenTracer,
  onLogout
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
      const timer = setInterval(() => setCurrentTime(new Date()), 1000);
      return () => clearInterval(timer);
  }, []);
  
  return (
    <>
    <div className="h-12 bg-gray-900 border-b border-gray-800 flex items-center px-4 gap-4 select-none">
      {showMarketSidebar && (
        <button className="lg:hidden text-gray-400 hover:text-white transition-colors" onClick={onOpenSidebar}>
          <Menu />
        </button>
      )}
      
      <div className="flex-1 flex items-center gap-1 overflow-x-auto hide-scrollbar">
        {/* Mother Tab (Overview) */}
        <div 
            onClick={() => onTabSelect('OVERVIEW')}
            className={`
                group flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-sm cursor-pointer transition-all border-r border-gray-800 min-w-max mr-1
                ${activeTab === 'OVERVIEW' 
                  ? 'bg-gray-850 border-t-2 border-blue-500 text-blue-400 shadow-sm' 
                  : 'bg-transparent border-t-2 border-transparent text-gray-400 hover:text-white hover:bg-gray-800/50'
                }
            `}
        >
            <LayoutGrid size={14} />
            <span className="font-bold">Market Overview</span>
        </div>

        {/* Dynamic Chart Tabs */}
        {openTabs.map(tabId => {
          if (tabId === 'OVERVIEW') return null;
          const c = coins.find(x => x.id === tabId);
          const fallbackSymbol = tabId.toUpperCase().replace('USDT', '');
          const isActive = activeTab === tabId;
          const displaySymbol = c ? c.symbol.replace('USDT', '') : fallbackSymbol;

          return (
            <div 
              key={tabId}
              onClick={() => onTabSelect(tabId)}
              className={`
                group flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-sm cursor-pointer transition-all min-w-[100px] max-w-[140px]
                ${isActive 
                  ? 'bg-gray-850 border-t-2 border-blue-500 text-white shadow-sm' 
                  : 'bg-transparent border-t-2 border-transparent text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
                }
              `}
            >
              {c && <img src={c.logo} className="w-4 h-4 rounded-full shrink-0" alt="" onError={(e) => e.currentTarget.style.display='none'} />}
              <span className="truncate flex-1 font-bold">{displaySymbol}</span>
              <X 
                size={12} 
                className={`ml-auto cursor-pointer hover:text-red-500 transition-opacity shrink-0 ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                onClick={(e) => onTabClose(e, tabId)}
              />
            </div>
          );
        })}
      </div>

      <div className="hidden xl:flex items-center gap-4 text-[10px] font-mono border-l border-r border-gray-800 px-4">
           {/* Date & Time */}
           <div className="flex flex-col items-end leading-tight text-gray-400">
               <span>{currentTime.toLocaleDateString('fa-IR')}</span>
               <span>{currentTime.toLocaleDateString('en-US')}</span>
           </div>
           <div className="flex items-center gap-1 text-lg font-bold text-white">
               <Clock size={16} className="text-blue-500"/>
               {currentTime.toLocaleTimeString('fa-IR', {hour: '2-digit', minute:'2-digit'})}
           </div>
           {/* Sessions with Reverse Timer */}
           <SessionInfo />
      </div>

      <div className="border-l border-gray-800 pl-2 ml-2 flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenStrategyMethods}
            className="flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1.5 text-purple-200 hover:bg-purple-500/20"
            title="روش محاسبه و فایل منبع همهٔ استراتژی‌ها"
          >
            <BookOpenText size={15} />
            <span className="hidden lg:inline text-[10px] font-bold">روش استراتژی‌ها</span>
          </button>

          <button 
            onClick={() => onOpenGuide()} 
            className="flex text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800 transition-colors items-center gap-2 bg-gray-800 border border-gray-700 shadow-sm"
            title="راهنمای اصطلاحات"
          >
            <BookOpen size={16} />
          </button>

          <button
            type="button"
            onClick={onOpenDashboardView}
            className="flex items-center gap-1.5 rounded-full border border-gray-700 bg-gray-800 p-2 text-gray-300 shadow-sm transition-colors hover:bg-gray-700 hover:text-white"
            title="نمایش یا پنهان‌کردن بخش‌های صفحه"
          >
            <Eye size={16} />
            <span className="hidden md:inline text-xs font-bold">View</span>
          </button>

          {/* Strategy Tracer Button - ALWAYS VISIBLE */}
          <button 
            onClick={onOpenTracer} 
            className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800 transition-colors flex items-center gap-2 bg-gray-800 border border-gray-700 shadow-sm group relative"
            title="Strategy Logic Tracer"
          >
            <Workflow size={16} />
            <span className="absolute top-0 right-0 w-2 h-2 bg-blue-500 rounded-full animate-ping opacity-0 group-hover:opacity-100"></span>
          </button>

          {/* Full Screen Toggle */}
          <button 
            onClick={onToggleFullScreen} 
            className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800 transition-colors flex items-center gap-2 bg-gray-800 border border-gray-700 shadow-sm"
            title={isFullScreen ? "Exit Full Screen" : "Full Screen"}
          >
            {isFullScreen ? <Minimize size={16} /> : <Maximize size={16} />}
          </button>

          <button 
            onClick={onOpenSettings} 
            className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800 transition-colors flex items-center gap-2 bg-gray-800 border border-gray-700 shadow-sm"
            title="Global Settings"
          >
            <Settings size={16} />
            <span className="text-xs font-bold hidden md:inline">Settings</span>
          </button>

          <button 
              onClick={() => setShowLogoutModal(true)} 
              className="text-red-400 hover:text-red-300 p-2 rounded-full hover:bg-red-900/20 transition-colors flex items-center gap-2 bg-gray-800 border border-gray-700 shadow-sm ml-2"
              title="Logout"
          >
              <LogOut size={16} />
              <span className="text-xs font-bold hidden md:inline">Logout</span>
          </button>
      </div>
    </div>

    <LogoutModal 
        isOpen={showLogoutModal} 
        onClose={() => setShowLogoutModal(false)} 
        onConfirm={() => {
            console.log("Logout confirmed by user.");
            setShowLogoutModal(false);
            if (onLogout) {
                console.log("Calling onLogout prop...");
                onLogout();
            } else {
                console.error("onLogout prop is undefined!");
            }
        }} 
    />
    </>
  );
};

export default DashboardHeader;

import React, { useState, useEffect } from 'react';
import { Coin } from '../types';
import {
  Settings, LayoutGrid, Wallet, Clock, BookOpen, BookOpenText, Eye, Maximize, Minimize,
  Workflow, LogOut, X, PanelLeftClose, PanelLeftOpen, PanelRightClose,
  PanelRightOpen, Zap, ZapOff, Bell, BellOff, MoreHorizontal
} from 'lucide-react';
import SessionInfo from './header/SessionInfo';
import LogoutModal from './LogoutModal';

interface Props {
  coins: Coin[];
  openTabs: string[];
  activeTab: string;
  onTabSelect: (id: string) => void;
  marketOverviewView: 'MARKET' | 'PORTFOLIO';
  onMarketViewChange: (view: 'MARKET' | 'PORTFOLIO') => void;
  onTabClose: (e: React.MouseEvent, id: string) => void;
  onOpenSidebar: () => void;
  leftSidebarOpen: boolean;
  showMarketSidebar: boolean;
  rightSidebarOpen: boolean;
  showSignalSidebar: boolean;
  onToggleRightSidebar: () => void;
  autoSignalEnabled: boolean;
  setAutoSignalEnabled: (enabled: boolean) => void;
  alertsEnabled: boolean;
  setAlertsEnabled: (enabled: boolean) => void;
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
  marketOverviewView,
  onMarketViewChange,
  onTabClose,
  onOpenSidebar,
  leftSidebarOpen,
  showMarketSidebar,
  rightSidebarOpen,
  showSignalSidebar,
  onToggleRightSidebar,
  autoSignalEnabled,
  setAutoSignalEnabled,
  alertsEnabled,
  setAlertsEnabled,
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
  const [showMobileActions, setShowMobileActions] = useState(false);

  useEffect(() => {
      const timer = setInterval(() => setCurrentTime(new Date()), 1000);
      return () => clearInterval(timer);
  }, []);

  const runMobileAction = (action: () => void) => {
      setShowMobileActions(false);
      action();
  };

  const selectMarketView = (view: 'MARKET' | 'PORTFOLIO') => {
    onMarketViewChange(view);
    onTabSelect('OVERVIEW');
  };

  const renderAutoTrackButton = () => (
    <button
      type="button"
      onClick={() => setAutoSignalEnabled(!autoSignalEnabled)}
      className={`rounded-lg border p-1.5 transition-colors ${
        autoSignalEnabled
          ? 'border-purple-500/50 bg-purple-600/20 text-purple-300'
          : 'border-gray-700 bg-gray-800 text-gray-400 hover:text-white'
      }`}
      title={autoSignalEnabled ? 'خاموش‌کردن پیگیری خودکار' : 'روشن‌کردن پیگیری خودکار'}
      aria-label={autoSignalEnabled ? 'خاموش‌کردن پیگیری خودکار' : 'روشن‌کردن پیگیری خودکار'}
      aria-pressed={autoSignalEnabled}
    >
      {autoSignalEnabled ? <Zap size={16} /> : <ZapOff size={16} />}
    </button>
  );

  const renderAlertsButton = () => (
    <button
      type="button"
      onClick={() => setAlertsEnabled(!alertsEnabled)}
      className={`rounded-lg border p-1.5 transition-colors ${
        alertsEnabled
          ? 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400'
          : 'border-gray-700 bg-gray-800 text-gray-500 hover:text-gray-300'
      }`}
      title={alertsEnabled ? 'خاموش‌کردن هشدارها' : 'روشن‌کردن هشدارها'}
      aria-label={alertsEnabled ? 'خاموش‌کردن هشدارها' : 'روشن‌کردن هشدارها'}
      aria-pressed={alertsEnabled}
    >
      {alertsEnabled ? <Bell size={16} /> : <BellOff size={16} />}
    </button>
  );

  const renderSidebarButtons = () => (
    <>
      {showMarketSidebar && (
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg border border-gray-700 bg-gray-800 p-1.5 text-gray-400 transition-colors hover:text-white"
          title={leftSidebarOpen ? 'بستن فهرست بازار' : 'بازکردن فهرست بازار'}
          aria-label={leftSidebarOpen ? 'بستن فهرست بازار' : 'بازکردن فهرست بازار'}
          aria-pressed={leftSidebarOpen}
        >
          {leftSidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        </button>
      )}
      {showSignalSidebar && (
        <button
          type="button"
          onClick={onToggleRightSidebar}
          className="rounded-lg border border-gray-700 bg-gray-800 p-1.5 text-gray-400 transition-colors hover:text-white"
          title={rightSidebarOpen ? 'بستن پنل تحلیل' : 'بازکردن پنل تحلیل'}
          aria-label={rightSidebarOpen ? 'بستن پنل تحلیل' : 'بازکردن پنل تحلیل'}
          aria-pressed={rightSidebarOpen}
        >
          {rightSidebarOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
        </button>
      )}
    </>
  );

  const renderDesktopActions = () => (
    <div className="hidden lg:flex shrink-0 items-center gap-1 border-l border-gray-800 pl-2">
      {renderSidebarButtons()}
      {renderAutoTrackButton()}
      {renderAlertsButton()}
      <button
        type="button"
        onClick={onOpenStrategyMethods}
        className="rounded-lg border border-purple-500/30 bg-purple-500/10 p-1.5 text-purple-200 transition-colors hover:bg-purple-500/20"
        title="روش استراتژی‌ها"
        aria-label="روش استراتژی‌ها"
      >
        <BookOpenText size={16} />
      </button>
      <button
        type="button"
        onClick={onOpenGuide}
        className="rounded-lg border border-gray-700 bg-gray-800 p-1.5 text-gray-400 transition-colors hover:text-white"
        title="راهنمای اصطلاحات"
        aria-label="راهنمای اصطلاحات"
      >
        <BookOpen size={16} />
      </button>
      <button
        type="button"
        onClick={onOpenDashboardView}
        className="rounded-lg border border-gray-700 bg-gray-800 p-1.5 text-gray-300 transition-colors hover:bg-gray-700 hover:text-white"
        title="نمایش یا پنهان‌کردن بخش‌های صفحه"
        aria-label="نمایش یا پنهان‌کردن بخش‌های صفحه"
      >
        <Eye size={16} />
      </button>
      <button
        type="button"
        onClick={onOpenTracer}
        className="group relative rounded-lg border border-gray-700 bg-gray-800 p-1.5 text-gray-400 transition-colors hover:text-white"
        title="ردیاب منطق استراتژی"
        aria-label="ردیاب منطق استراتژی"
      >
        <Workflow size={16} />
        <span className="absolute right-0 top-0 h-2 w-2 rounded-full bg-blue-500 opacity-0 group-hover:opacity-100" />
      </button>
      <button
        type="button"
        onClick={onToggleFullScreen}
        className="rounded-lg border border-gray-700 bg-gray-800 p-1.5 text-gray-400 transition-colors hover:text-white"
        title={isFullScreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
        aria-label={isFullScreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
      >
        {isFullScreen ? <Minimize size={16} /> : <Maximize size={16} />}
      </button>
      <button
        type="button"
        onClick={onOpenSettings}
        className="rounded-lg border border-gray-700 bg-gray-800 p-1.5 text-gray-400 transition-colors hover:text-white"
        title="تنظیمات"
        aria-label="تنظیمات"
      >
        <Settings size={16} />
      </button>
      <button
        type="button"
        onClick={() => setShowLogoutModal(true)}
        className="ml-1 rounded-lg border border-red-900/40 bg-gray-800 p-1.5 text-red-400 transition-colors hover:bg-red-900/20 hover:text-red-300"
        title="خروج"
        aria-label="خروج"
      >
        <LogOut size={16} />
      </button>
    </div>
  );

  return (
    <>
      <div className="flex h-12 min-w-0 items-center gap-2 bg-gray-900 px-2 select-none md:px-4">
        <div className="flex shrink-0 items-center gap-1 border-r border-gray-800 pr-2">
          <button
            type="button"
            onClick={() => selectMarketView('MARKET')}
            aria-current={activeTab === 'OVERVIEW' && marketOverviewView === 'MARKET' ? 'page' : undefined}
            aria-pressed={activeTab === 'OVERVIEW' && marketOverviewView === 'MARKET'}
            aria-label="Market Overview"
            title="Market Overview"
            className={`rounded-lg border p-1.5 transition-colors ${
              activeTab === 'OVERVIEW' && marketOverviewView === 'MARKET'
                ? 'border-blue-500/50 bg-blue-600/20 text-blue-300'
                : 'border-gray-700 bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            type="button"
            onClick={() => selectMarketView('PORTFOLIO')}
            aria-current={activeTab === 'OVERVIEW' && marketOverviewView === 'PORTFOLIO' ? 'page' : undefined}
            aria-pressed={activeTab === 'OVERVIEW' && marketOverviewView === 'PORTFOLIO'}
            aria-label="Portfolio"
            title="My Assets (Portfolio)"
            className={`rounded-lg border p-1.5 transition-colors ${
              activeTab === 'OVERVIEW' && marketOverviewView === 'PORTFOLIO'
                ? 'border-purple-500/50 bg-purple-600/20 text-purple-300'
                : 'border-gray-700 bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            <Wallet size={16} />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto hide-scrollbar">
          {openTabs.map(tabId => {
            if (tabId === 'OVERVIEW') return null;
            const coin = coins.find(item => item.id === tabId);
            const fallbackSymbol = tabId.toUpperCase().replace('USDT', '');
            const isActive = activeTab === tabId;
            const displaySymbol = coin ? coin.symbol.replace('USDT', '') : fallbackSymbol;

            return (
              <div
                key={tabId}
                onClick={() => onTabSelect(tabId)}
                role="tab"
                aria-selected={isActive}
                className={`group flex min-w-[84px] max-w-[140px] shrink-0 cursor-pointer items-center gap-2 rounded-t-lg border-t-2 px-2 py-1.5 text-xs transition-all sm:px-3 sm:text-sm ${
                  isActive
                    ? 'border-t-blue-500 bg-gray-850 text-white shadow-sm'
                    : 'border-t-transparent text-gray-500 hover:bg-gray-800/50 hover:text-gray-300'
                }`}
              >
                {coin && (
                  <img
                    src={coin.logo}
                    className="h-4 w-4 shrink-0 rounded-full"
                    alt=""
                    onError={event => { event.currentTarget.style.display = 'none'; }}
                  />
                )}
                <span className="flex-1 truncate font-bold">{displaySymbol}</span>
                <button
                  type="button"
                  className={`ml-auto shrink-0 cursor-pointer transition-opacity hover:text-red-500 ${
                    isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                  aria-label={`بستن تب ${displaySymbol}`}
                  onClick={event => onTabClose(event, tabId)}
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="hidden shrink-0 items-center gap-4 border-x border-gray-800 px-4 text-[10px] font-mono xl:flex">
          <div className="flex flex-col items-end leading-tight text-gray-400">
            <span>{currentTime.toLocaleDateString('fa-IR')}</span>
            <span>{currentTime.toLocaleDateString('en-US')}</span>
          </div>
          <div className="flex items-center gap-1 text-lg font-bold text-white">
            <Clock size={16} className="text-blue-500" />
            {currentTime.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
          </div>
          <SessionInfo />
        </div>

        {renderDesktopActions()}

        <div className="relative flex shrink-0 items-center gap-1 border-l border-gray-800 pl-1 lg:hidden">
          {renderSidebarButtons()}
          {renderAutoTrackButton()}
          {renderAlertsButton()}
          <button
            type="button"
            onClick={() => setShowMobileActions(previous => !previous)}
            className="rounded-lg border border-gray-700 bg-gray-800 p-1.5 text-gray-400 transition-colors hover:text-white"
            title="گزینه‌های بیشتر"
            aria-label="گزینه‌های بیشتر"
            aria-expanded={showMobileActions}
          >
            <MoreHorizontal size={16} />
          </button>

          {showMobileActions && (
            <div
              dir="rtl"
              className="absolute right-0 top-full z-[80] mt-1 min-w-48 rounded-lg border border-gray-700 bg-gray-900 p-1.5 shadow-xl"
            >
              <button
                type="button"
                onClick={() => runMobileAction(onOpenStrategyMethods)}
                className="flex w-full items-center gap-2 rounded px-2 py-2 text-right text-xs text-gray-300 hover:bg-gray-800"
              >
                <BookOpenText size={14} /> روش استراتژی‌ها
              </button>
              <button
                type="button"
                onClick={() => runMobileAction(onOpenGuide)}
                className="flex w-full items-center gap-2 rounded px-2 py-2 text-right text-xs text-gray-300 hover:bg-gray-800"
              >
                <BookOpen size={14} /> راهنمای اصطلاحات
              </button>
              <button
                type="button"
                onClick={() => runMobileAction(onOpenDashboardView)}
                className="flex w-full items-center gap-2 rounded px-2 py-2 text-right text-xs text-gray-300 hover:bg-gray-800"
              >
                <Eye size={14} /> نمایش بخش‌های صفحه
              </button>
              <button
                type="button"
                onClick={() => runMobileAction(() => onOpenTracer?.())}
                className="flex w-full items-center gap-2 rounded px-2 py-2 text-right text-xs text-gray-300 hover:bg-gray-800"
              >
                <Workflow size={14} /> ردیاب استراتژی
              </button>
              <button
                type="button"
                onClick={() => runMobileAction(() => onToggleFullScreen?.())}
                className="flex w-full items-center gap-2 rounded px-2 py-2 text-right text-xs text-gray-300 hover:bg-gray-800"
              >
                {isFullScreen ? <Minimize size={14} /> : <Maximize size={14} />}
                {isFullScreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
              </button>
              <button
                type="button"
                onClick={() => runMobileAction(onOpenSettings)}
                className="flex w-full items-center gap-2 rounded px-2 py-2 text-right text-xs text-gray-300 hover:bg-gray-800"
              >
                <Settings size={14} /> تنظیمات
              </button>
              <button
                type="button"
                onClick={() => runMobileAction(() => setShowLogoutModal(true))}
                className="flex w-full items-center gap-2 rounded px-2 py-2 text-right text-xs text-red-300 hover:bg-red-950/50"
              >
                <LogOut size={14} /> خروج
              </button>
            </div>
          )}
        </div>
      </div>

      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={() => {
          setShowLogoutModal(false);
          onLogout?.();
        }}
      />
    </>
  );
};

export default DashboardHeader;

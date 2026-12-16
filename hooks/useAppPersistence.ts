import { useState, useEffect, useRef, useCallback } from 'react';
import {
    DashboardVisibility,
    loadAllSettings,
    saveUserConfig,
    updateUIState,
    saveUIState,
    UserConfigState,
    UIState
} from '../services/serverStorage';
import { StrategyConfig, TelegramConfig, ChartSettings, StrategyType, TimeFrame } from '../types';

export const useAppPersistence = (
    isAuthenticated: boolean,
    openTabs: string[],
    chartSettings: ChartSettings,
    autoSignalEnabled: boolean,
    alertsEnabled: boolean,
    dashboardVisibility: DashboardVisibility,
    strategy: StrategyType,
    timeFrame: TimeFrame
) => {
    const isLoadedRef = useRef(false);
    const [isReady, setIsReady] = useState(false);
    const [persistenceError, setPersistenceError] = useState<string | null>(null);
    const [loadedConfig, setLoadedConfig] = useState<UserConfigState | null>(null);
    const [loadedUI, setLoadedUI] = useState<UIState | null>(null);

    useEffect(() => {
        let active = true;
        isLoadedRef.current = false;
        setIsReady(false);
        setPersistenceError(null);
        setLoadedConfig(null);
        setLoadedUI(null);

        if (!isAuthenticated) return () => { active = false; };

        const bootApp = async () => {
            try {
                const { config, ui } = await loadAllSettings();
                let initialConfig = config;
                let initialUI = ui;
                if (!initialConfig) {
                    const legacyConfig = localStorage.getItem('userConfig');
                    if (legacyConfig) {
                        const parsed = JSON.parse(legacyConfig) as UserConfigState;
                        if (!parsed || typeof parsed !== 'object' || !parsed.telegramConfig || !parsed.strategyConfig) {
                            throw new Error('Legacy user settings have an invalid format');
                        }
                        await saveUserConfig(parsed);
                        localStorage.removeItem('userConfig');
                        initialConfig = parsed;
                    }
                }
                if (!initialUI) {
                    const legacyUI = localStorage.getItem('uiState');
                    if (legacyUI) {
                        initialUI = JSON.parse(legacyUI) as UIState;
                        await saveUIState(initialUI);
                        localStorage.removeItem('uiState');
                    }
                }
                if (!active) return;
                setLoadedConfig(initialConfig);
                setLoadedUI(initialUI);
                isLoadedRef.current = true;
            } catch (error) {
                if (!active) return;
                const message = error instanceof Error ? error.message : 'Could not load local settings';
                console.error('Local settings load failed:', error);
                setPersistenceError(message);
            } finally {
                if (active) setIsReady(true);
            }
        };
        void bootApp();
        return () => { active = false; };
    }, [isAuthenticated]);

    const saveUIField = useCallback(async (field: keyof UIState, value: UIState[keyof UIState]) => {
        if (!isAuthenticated || !isLoadedRef.current) return;
        try {
            await updateUIState(field, value);
            setPersistenceError(null);
        } catch (error) {
            isLoadedRef.current = false;
            const message = error instanceof Error ? error.message : 'Could not save local settings';
            setPersistenceError(message);
            console.error('Local UI state save failed:', error);
        }
    }, [isAuthenticated]);

    useEffect(() => { void saveUIField('activeTabs', openTabs); }, [openTabs, saveUIField]);
    useEffect(() => { void saveUIField('chartSettings', chartSettings); }, [chartSettings, saveUIField]);
    useEffect(() => { void saveUIField('autoSignalEnabled', autoSignalEnabled); }, [autoSignalEnabled, saveUIField]);
    useEffect(() => { void saveUIField('alertsEnabled', alertsEnabled); }, [alertsEnabled, saveUIField]);
    useEffect(() => { void saveUIField('dashboardVisibility', dashboardVisibility); }, [dashboardVisibility, saveUIField]);
    useEffect(() => { void saveUIField('strategy', strategy); }, [strategy, saveUIField]);
    useEffect(() => { void saveUIField('timeFrame', timeFrame); }, [timeFrame, saveUIField]);

    const saveConfigManual = useCallback(async (
        telegramConfig: TelegramConfig,
        strategyConfig: StrategyConfig,
        currentUIState?: UIState
    ) => {
        const userConfig: UserConfigState = { telegramConfig, strategyConfig };
        try {
            await saveUserConfig(userConfig);
            if (currentUIState) await saveUIState(currentUIState);
            setPersistenceError(null);
            alert('تنظیمات و وضعیت برنامه با موفقیت در SQLite محلی ذخیره شد.');
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Could not save local settings';
            setPersistenceError(message);
            console.error('Local settings save failed:', error);
            alert(`خطا در ذخیره‌سازی محلی: ${message}`);
        }
    }, []);

    return { isReady, loadedConfig, loadedUI, persistenceError, saveConfigManual };
};

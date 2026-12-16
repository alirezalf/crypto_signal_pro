import {
    SentSignal,
    StrategyWeights,
    TelegramConfig,
    StrategyConfig,
    ChartSettings,
    StrategyType,
    TimeFrame,
    InternalLearningState,
    StoredForecast,
    StoredForecastRecord
} from '../types';
import { requestLocalApi } from './localApiClient';
import { normalizeStoredForecast } from './forecastEngine';

export interface UserConfigState {
    telegramConfig: TelegramConfig;
    strategyConfig: StrategyConfig;
}

export interface DashboardVisibility {
    newsTicker: boolean;
    marketSidebar: boolean;
    signalPanel: boolean;
    strategyToolbar: boolean;
    chartHeader: boolean;
    mainContent: boolean;
    marketDepth: boolean;
}

export const DEFAULT_DASHBOARD_VISIBILITY: DashboardVisibility = {
    newsTicker: true,
    marketSidebar: true,
    signalPanel: true,
    strategyToolbar: true,
    chartHeader: true,
    mainContent: true,
    marketDepth: true
};

export interface UIState {
    chartSettings: ChartSettings;
    activeTabs: string[];
    autoSignalEnabled: boolean;
    alertsEnabled: boolean;
    strategy?: StrategyType;
    timeFrame?: TimeFrame;
    dashboardVisibility?: DashboardVisibility;
}

export interface BackgroundMonitorStatus {
    marketStatus: 'waiting' | 'live' | 'unavailable';
    marketProvider: string | null;
    marketUpdatedAt: number | null;
    scanStatus: 'waiting' | 'running' | 'complete' | 'error';
    lastScanAt: number | null;
    lastError: string | null;
    candidates: Array<{
        symbol: string;
        score: number;
        type: 'Buy' | 'Sell';
        reason: string;
    }>;
}

interface StorageResponse<T> {
    success: boolean;
    data: T | null;
}

const getStorage = async <T>(key: string) => {
    const response = await requestLocalApi<StorageResponse<T>>(`/api/storage/${key}`);
    return response.data;
};

const putStorage = async (key: string, value: unknown) => {
    await requestLocalApi<{ success: boolean }>(`/api/storage/${key}`, {
        method: 'POST',
        headers: { 'X-HTTP-Method-Override': 'PUT' },
        body: JSON.stringify({ value })
    });
};

export const loadBackgroundMonitorStatus = async (): Promise<BackgroundMonitorStatus | null> => {
    const response = await requestLocalApi<StorageResponse<BackgroundMonitorStatus>>('/api/monitor/status');
    return response.data;
};

export const loadAllSettings = async (): Promise<{ config: UserConfigState | null, ui: UIState | null }> => {
    const [config, ui] = await Promise.all([
        getStorage<UserConfigState>('app_config'),
        getStorage<UIState>('app_ui')
    ]);
    return { config, ui };
};

export const saveUserConfig = (config: UserConfigState) =>
    putStorage('app_config', config);

export const saveUIState = (ui: UIState) =>
    putStorage('app_ui', ui);

export const updateUIState = async (field: keyof UIState, value: UIState[keyof UIState]) => {
    await requestLocalApi<{ success: boolean }>('/api/storage/app_ui', {
        method: 'POST',
        headers: { 'X-HTTP-Method-Override': 'PATCH' },
        body: JSON.stringify({ field, value })
    });
};

export const saveSignals = (signals: SentSignal[]) =>
    putStorage('signals', signals);

export const loadSignals = async (): Promise<SentSignal[]> =>
    (await getStorage<SentSignal[]>('signals')) ?? [];

export const saveWeights = (weights: StrategyWeights) =>
    putStorage('weights', weights);

export const loadWeights = ():
    Promise<StrategyWeights | null> => getStorage<StrategyWeights>('weights');

export const loadForecasts = async (): Promise<StoredForecast[]> => {
    const storedForecasts = (await getStorage<StoredForecastRecord[]>('forecasts')) ?? [];
    const forecasts = storedForecasts.map(normalizeStoredForecast);
    if (storedForecasts.some(forecast => !forecast.forecastPoints)) await saveForecasts(forecasts);
    return forecasts;
};

export const saveForecasts = (forecasts: StoredForecast[]) =>
    putStorage('forecasts', forecasts);

export const loadLearningState = async (): Promise<InternalLearningState | null> =>
    getStorage<InternalLearningState>('learning');

export const saveLearningState = (state: InternalLearningState) =>
    putStorage('learning', state);

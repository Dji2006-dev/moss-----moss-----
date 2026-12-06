export interface WindowConfig {
    id: string;
    name: string;
    baseUrl: string;
    apiKey: string;
    account?: string;
    password?: string;
    model: string;
    protocol: 'openai-completions' | 'openai';
    balanceEndpoint: string;
    pollIntervalMs: number;
    isEnabled: boolean;
    createdAt: number;
    updatedAt: number;
}
export interface WindowState {
    x: number;
    y: number;
    width: number;
    height: number;
    isMinimized: boolean;
    zIndex: number;
    isExpanded: boolean;
}
export interface BalanceData {
    total: number;
    used: number;
    available: number;
    currency: string;
    lastUpdated: string;
    sourceWindowId: string;
}
export interface PluginSettings {
    windows: WindowConfig[];
    globalPollIntervalMs: number;
    defaultPosition: {
        x: number;
        y: number;
    };
    overlapOffset: number;
    showInConversations: boolean;
}
export interface OpenAIError {
    error: {
        message: string;
        type: string;
        param?: string;
        code?: string;
    };
}
export declare const DEFAULT_SETTINGS: PluginSettings;
export declare const DEFAULT_WINDOW_CONFIG: Omit<WindowConfig, 'id' | 'createdAt' | 'updatedAt'>;
export declare const DEFAULT_WINDOW_STATE: WindowState;
//# sourceMappingURL=types.d.ts.map
import { Plugin, Service } from 'cordis';
import { OpenAICompatibleAdapter } from './api/adapter';
import type { WindowConfig, WindowState, BalanceData, PluginSettings } from './types';
declare module 'cordis' {
    interface Context {
        mossMonitor: MossMonitorService;
    }
}
export interface MossMonitorService extends Service {
    readonly settings: PluginSettings;
    readonly balances: Map<string, BalanceData>;
    readonly windowStates: Map<string, WindowState>;
    readonly adapters: Map<string, OpenAICompatibleAdapter>;
    getWindowConfig(id: string): WindowConfig | undefined;
    addWindow(config: Omit<WindowConfig, 'id' | 'createdAt' | 'updatedAt'>): Promise<WindowConfig>;
    updateWindow(id: string, config: Partial<WindowConfig>): Promise<WindowConfig | null>;
    deleteWindow(id: string): Promise<boolean>;
    toggleWindow(id: string, enabled: boolean): Promise<void>;
    refreshBalance(windowId: string): Promise<void>;
    refreshAllBalances(): Promise<void>;
    updateWindowState(id: string, state: Partial<WindowState>): void;
    getWindowState(id: string): WindowState | undefined;
    startPolling(): void;
    stopPolling(): void;
}
export declare const mossMonitorPlugin: Plugin<[Partial<PluginSettings>?], {
    mossMonitor: MossMonitorService;
}>;
export default mossMonitorPlugin;
//# sourceMappingURL=index.d.ts.map
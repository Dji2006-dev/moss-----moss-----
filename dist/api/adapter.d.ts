import type { WindowConfig, BalanceData } from '../types';
export declare class OpenAICompatibleAdapter {
    private readonly config;
    private readonly baseUrl;
    constructor(config: WindowConfig);
    private buildHeaders;
    private buildUrl;
    fetchBalance(): Promise<BalanceData>;
    fetchModels(): Promise<string[]>;
    testConnection(): Promise<{
        success: boolean;
        message: string;
    }>;
    private parseError;
    private normalizeBalance;
    private extractNumber;
    getConfig(): Readonly<WindowConfig>;
    updateConfig(config: Partial<WindowConfig>): void;
}
export declare function createAdapter(config: WindowConfig): OpenAICompatibleAdapter;
//# sourceMappingURL=adapter.d.ts.map
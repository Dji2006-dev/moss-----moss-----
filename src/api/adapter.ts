import type { WindowConfig, BalanceData, OpenAIError } from '../types';

export class OpenAICompatibleAdapter {
  private readonly config: WindowConfig;
  private readonly baseUrl: string;

  constructor(config: WindowConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
  }

  private buildHeaders(): Record<string, string> {
    return {
      'Authorization': `Bearer ${this.config.apiKey}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
  }

  private buildUrl(endpoint: string): string {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${this.baseUrl}${cleanEndpoint}`;
  }

  async fetchBalance(): Promise<BalanceData> {
    const url = this.buildUrl(this.config.balanceEndpoint);
    const response = await fetch(url, {
      method: 'GET',
      headers: this.buildHeaders(),
    });

    if (!response.ok) {
      const errorData = await this.parseError(response);
      throw new Error(`Balance query failed: ${errorData.error.message}`);
    }

    const data = await response.json();
    return this.normalizeBalance(data);
  }

  async fetchModels(): Promise<string[]> {
    const url = this.buildUrl('/v1/models');
    const response = await fetch(url, {
      method: 'GET',
      headers: this.buildHeaders(),
    });

    if (!response.ok) {
      const errorData = await this.parseError(response);
      throw new Error(`Models query failed: ${errorData.error.message}`);
    }

    const data = await response.json();
    return Array.isArray(data.data)
      ? data.data.map((model: { id: string }) => model.id)
      : [];
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      await this.fetchModels();
      return { success: true, message: '连接成功' };
    } catch (error) {
      return { success: false, message: error instanceof Error ? error.message : String(error) };
    }
  }

  private async parseError(response: Response): Promise<OpenAIError> {
    try {
      return await response.json();
    } catch {
      return {
        error: {
          message: `HTTP ${response.status}: ${response.statusText}`,
          type: 'api_error',
        },
      };
    }
  }

  private normalizeBalance(data: unknown): BalanceData {
    const record = data as Record<string, unknown>;
    const total = this.extractNumber(record, ['total_granted', 'total', 'credit_limit', 'balance', 'amount']);
    const used = this.extractNumber(record, ['total_used', 'used', 'consumed', 'spent', 'usage']);
    const available = total - used;
    const currency = (record.currency as string) ?? 'USD';

    return {
      total,
      used,
      available: Math.max(0, available),
      currency,
      lastUpdated: new Date().toISOString(),
      sourceWindowId: this.config.id,
    };
  }

  private extractNumber(record: Record<string, unknown>, keys: string[]): number {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
      }
      if (typeof value === 'string') {
        const parsed = Number.parseFloat(value);
        if (Number.isFinite(parsed)) {
          return parsed;
        }
      }
      if (value && typeof value === 'object') {
        const nested = value as Record<string, unknown>;
        for (const nestedKey of ['value', 'amount', 'total', 'used']) {
          const nestedValue = nested[nestedKey];
          if (typeof nestedValue === 'number' && Number.isFinite(nestedValue)) {
            return nestedValue;
          }
        }
      }
    }
    return 0;
  }

  getConfig(): Readonly<WindowConfig> {
    return Object.freeze({ ...this.config });
  }

  updateConfig(config: Partial<WindowConfig>): void {
    Object.assign(this.config, config);
  }
}

export function createAdapter(config: WindowConfig): OpenAICompatibleAdapter {
  return new OpenAICompatibleAdapter(config);
}
export class OpenAICompatibleAdapter {
    config;
    baseUrl;
    constructor(config) {
        this.config = config;
        this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    }
    buildHeaders() {
        return {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        };
    }
    buildUrl(endpoint) {
        const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        return `${this.baseUrl}${cleanEndpoint}`;
    }
    async fetchBalance() {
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
    async fetchModels() {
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
            ? data.data.map((model) => model.id)
            : [];
    }
    async testConnection() {
        try {
            await this.fetchModels();
            return { success: true, message: '连接成功' };
        }
        catch (error) {
            return { success: false, message: error instanceof Error ? error.message : String(error) };
        }
    }
    async parseError(response) {
        try {
            return await response.json();
        }
        catch {
            return {
                error: {
                    message: `HTTP ${response.status}: ${response.statusText}`,
                    type: 'api_error',
                },
            };
        }
    }
    normalizeBalance(data) {
        const record = data;
        const total = this.extractNumber(record, ['total_granted', 'total', 'credit_limit', 'balance', 'amount']);
        const used = this.extractNumber(record, ['total_used', 'used', 'consumed', 'spent', 'usage']);
        const available = total - used;
        const currency = record.currency ?? 'USD';
        return {
            total,
            used,
            available: Math.max(0, available),
            currency,
            lastUpdated: new Date().toISOString(),
            sourceWindowId: this.config.id,
        };
    }
    extractNumber(record, keys) {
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
                const nested = value;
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
    getConfig() {
        return Object.freeze({ ...this.config });
    }
    updateConfig(config) {
        Object.assign(this.config, config);
    }
}
export function createAdapter(config) {
    return new OpenAICompatibleAdapter(config);
}
//# sourceMappingURL=adapter.js.map
import { Context, Schema } from 'cordis';
import { createAdapter } from './api/adapter';
import { DEFAULT_SETTINGS, DEFAULT_WINDOW_STATE } from './types';
class MossMonitorServiceImpl extends Context {
    pollTimers = new Map();
    globalPollTimer = null;
    ctx;
    constructor(ctx, settings) {
        super(ctx, {});
        this.ctx = ctx;
        this.settings = { ...DEFAULT_SETTINGS, ...settings };
        this.balances = new Map();
        this.windowStates = new Map();
        this.adapters = new Map();
    }
    async start() {
        for (const windowConfig of this.settings.windows) {
            if (windowConfig.isEnabled) {
                this.initWindowAdapter(windowConfig);
            }
            this.initWindowState(windowConfig.id);
        }
        this.startGlobalPolling();
        await this.refreshAllBalances();
        this.ctx.logger.info('[moss-monitor] Service started with windows:', this.settings.windows.length);
    }
    async stop() {
        this.stopGlobalPolling();
        for (const timer of this.pollTimers.values()) {
            clearInterval(timer);
        }
        this.pollTimers.clear();
        this.ctx.logger.info('[moss-monitor] Service stopped');
    }
    initWindowAdapter(config) {
        const adapter = createAdapter(config);
        this.adapters.set(config.id, adapter);
    }
    initWindowState(windowId) {
        if (!this.windowStates.has(windowId)) {
            const config = this.settings.windows.find(w => w.id === windowId);
            const baseState = { ...DEFAULT_WINDOW_STATE };
            if (config) {
                baseState.x = this.settings.defaultPosition.x + this.settings.overlapOffset * this.settings.windows.indexOf(config);
                baseState.y = this.settings.defaultPosition.y + this.settings.overlapOffset * this.settings.windows.indexOf(config);
            }
            this.windowStates.set(windowId, baseState);
        }
    }
    getWindowConfig(id) {
        return this.settings.windows.find(w => w.id === id);
    }
    async addWindow(config) {
        const now = Date.now();
        const newWindow = {
            ...config,
            id: `window-${now}-${Math.random().toString(36).slice(2, 9)}`,
            createdAt: now,
            updatedAt: now,
        };
        this.settings.windows.push(newWindow);
        this.initWindowAdapter(newWindow);
        this.initWindowState(newWindow.id);
        if (newWindow.isEnabled) {
            await this.refreshBalance(newWindow.id);
            this.startWindowPolling(newWindow.id);
        }
        this.ctx.emit('moss-monitor/window-added', newWindow);
        this.ctx.logger.info('[moss-monitor] Window added:', newWindow.id);
        return newWindow;
    }
    async updateWindow(id, config) {
        const index = this.settings.windows.findIndex(w => w.id === id);
        if (index === -1)
            return null;
        const wasEnabled = this.settings.windows[index].isEnabled;
        const newConfig = { ...this.settings.windows[index], ...config, updatedAt: Date.now() };
        this.settings.windows[index] = newConfig;
        this.adapters.delete(id);
        this.initWindowAdapter(newConfig);
        if (wasEnabled && !newConfig.isEnabled) {
            this.stopWindowPolling(id);
        }
        else if (!wasEnabled && newConfig.isEnabled) {
            await this.refreshBalance(id);
            this.startWindowPolling(id);
        }
        else if (newConfig.isEnabled) {
            await this.refreshBalance(id);
        }
        this.ctx.emit('moss-monitor/window-updated', newConfig);
        return newConfig;
    }
    async deleteWindow(id) {
        const index = this.settings.windows.findIndex(w => w.id === id);
        if (index === -1)
            return false;
        this.stopWindowPolling(id);
        this.adapters.delete(id);
        this.balances.delete(id);
        this.windowStates.delete(id);
        this.settings.windows.splice(index, 1);
        this.ctx.emit('moss-monitor/window-deleted', id);
        this.ctx.logger.info('[moss-monitor] Window deleted:', id);
        return true;
    }
    async toggleWindow(id, enabled) {
        const window = this.getWindowConfig(id);
        if (!window)
            return;
        await this.updateWindow(id, { isEnabled: enabled });
    }
    async refreshBalance(windowId) {
        const adapter = this.adapters.get(windowId);
        if (!adapter)
            return;
        try {
            const balance = await adapter.fetchBalance();
            this.balances.set(windowId, balance);
            this.ctx.emit('moss-monitor/balance-update', { windowId, balance });
        }
        catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            this.ctx.logger.error(`[moss-monitor] Balance fetch failed for ${windowId}:`, err);
            this.ctx.emit('moss-monitor/balance-error', { windowId, error: err });
        }
    }
    async refreshAllBalances() {
        await Promise.all(this.settings.windows
            .filter(w => w.isEnabled)
            .map(w => this.refreshBalance(w.id)));
    }
    startWindowPolling(windowId) {
        if (this.pollTimers.has(windowId))
            return;
        const window = this.getWindowConfig(windowId);
        if (!window || !window.isEnabled)
            return;
        const timer = setInterval(() => {
            this.refreshBalance(windowId);
        }, window.pollIntervalMs ?? this.settings.globalPollIntervalMs);
        this.pollTimers.set(windowId, timer);
    }
    stopWindowPolling(windowId) {
        const timer = this.pollTimers.get(windowId);
        if (timer) {
            clearInterval(timer);
            this.pollTimers.delete(windowId);
        }
    }
    startGlobalPolling() {
        if (this.globalPollTimer)
            return;
        this.globalPollTimer = setInterval(() => {
            this.refreshAllBalances();
        }, this.settings.globalPollIntervalMs);
    }
    stopGlobalPolling() {
        if (this.globalPollTimer) {
            clearInterval(this.globalPollTimer);
            this.globalPollTimer = null;
        }
    }
    updateWindowState(id, state) {
        const existing = this.windowStates.get(id);
        if (existing) {
            this.windowStates.set(id, { ...existing, ...state });
            this.ctx.emit('moss-monitor/window-state-update', { id, state: this.windowStates.get(id) });
        }
    }
    getWindowState(id) {
        return this.windowStates.get(id);
    }
    startPolling() {
        for (const window of this.settings.windows) {
            if (window.isEnabled) {
                this.startWindowPolling(window.id);
            }
        }
        this.startGlobalPolling();
    }
    stopPolling() {
        this.stopGlobalPolling();
        for (const timer of this.pollTimers.values()) {
            clearInterval(timer);
        }
        this.pollTimers.clear();
    }
}
const WindowConfigSchema = Schema.object({
    name: Schema.string().required().description('窗口显示名称'),
    baseUrl: Schema.string().required().description('API 基础地址').default('https://api.openai.com'),
    apiKey: Schema.string().required().description('API Key').role('secret'),
    account: Schema.string().description('账号（可选）').default(''),
    password: Schema.string().description('密码（可选）').role('secret').default(''),
    model: Schema.string().required().description('模型名称').default('gpt-3.5-turbo'),
    protocol: Schema.union(['openai-completions', 'openai']).required().description('协议类型').default('openai-completions'),
    balanceEndpoint: Schema.string().required().description('余额查询端点').default('/v1/dashboard/billing/credit_grants'),
    pollIntervalMs: Schema.number().required().description('轮询间隔(毫秒)').default(600000),
    isEnabled: Schema.boolean().required().description('启用此窗口').default(true),
});
const PluginSettingsSchema = Schema.object({
    windows: Schema.array(WindowConfigSchema).description('监控窗口列表').default([]),
    globalPollIntervalMs: Schema.number().description('全局轮询间隔(毫秒)').default(600000),
    defaultPosition: Schema.object({
        x: Schema.number().default(20),
        y: Schema.number().default(80),
    }).description('默认窗口位置').default({ x: 20, y: 80 }),
    overlapOffset: Schema.number().description('窗口重叠偏移量').default(30),
    showInConversations: Schema.boolean().description('在会话中显示').default(true),
});
export const mossMonitorPlugin = {
    name: 'moss-monitor',
    description: 'MOSS额度监控台 - 设置面板管理、会话内悬浮窗口',
    version: '1.0.0',
    schema: PluginSettingsSchema,
    async apply(ctx, config = {}) {
        const service = new MossMonitorServiceImpl(ctx, config);
        ctx.provide('mossMonitor', service);
        ctx.on('dispose', () => service.stop());
        ctx.on('ready', () => service.start());
        ctx.router.get('/moss-monitor/settings', (ctx) => {
            ctx.body = service.settings;
        });
        ctx.router.post('/moss-monitor/windows', async (ctx) => {
            const body = ctx.request.body;
            const window = await service.addWindow(body);
            ctx.body = { success: true, window };
        });
        ctx.router.get('/moss-monitor/windows', (ctx) => {
            ctx.body = service.settings.windows;
        });
        ctx.router.get('/moss-monitor/windows/:id', (ctx) => {
            const window = service.getWindowConfig(ctx.params.id);
            if (!window) {
                ctx.status = 404;
                ctx.body = { error: 'Window not found' };
                return;
            }
            ctx.body = window;
        });
        ctx.router.patch('/moss-monitor/windows/:id', async (ctx) => {
            const body = ctx.request.body;
            const window = await service.updateWindow(ctx.params.id, body);
            if (!window) {
                ctx.status = 404;
                ctx.body = { error: 'Window not found' };
                return;
            }
            ctx.body = { success: true, window };
        });
        ctx.router.delete('/moss-monitor/windows/:id', async (ctx) => {
            const success = await service.deleteWindow(ctx.params.id);
            if (!success) {
                ctx.status = 404;
                ctx.body = { error: 'Window not found' };
                return;
            }
            ctx.body = { success: true };
        });
        ctx.router.post('/moss-monitor/windows/:id/toggle', async (ctx) => {
            const { enabled } = ctx.request.body;
            await service.toggleWindow(ctx.params.id, enabled);
            ctx.body = { success: true };
        });
        ctx.router.post('/moss-monitor/windows/:id/refresh', async (ctx) => {
            await service.refreshBalance(ctx.params.id);
            ctx.body = { success: true, balance: service.balances.get(ctx.params.id) };
        });
        ctx.router.post('/moss-monitor/windows/:id/test', async (ctx) => {
            const adapter = service.adapters.get(ctx.params.id);
            if (!adapter) {
                ctx.status = 404;
                ctx.body = { success: false, message: 'Window not found' };
                return;
            }
            const result = await adapter.testConnection();
            ctx.body = result;
        });
        ctx.router.get('/moss-monitor/balances', (ctx) => {
            const balances = {};
            service.balances.forEach((balance, id) => {
                balances[id] = balance;
            });
            ctx.body = balances;
        });
        ctx.router.get('/moss-monitor/window-states', (ctx) => {
            const states = {};
            service.windowStates.forEach((state, id) => {
                states[id] = state;
            });
            ctx.body = states;
        });
        ctx.router.patch('/moss-monitor/window-states/:id', (ctx) => {
            const body = ctx.request.body;
            service.updateWindowState(ctx.params.id, body);
            ctx.body = { success: true, state: service.getWindowState(ctx.params.id) };
        });
        ctx.logger.info('[moss-monitor] Plugin loaded with settings schema');
    },
};
export default mossMonitorPlugin;
//# sourceMappingURL=index.js.map
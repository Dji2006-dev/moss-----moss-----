import { Plugin, Context, Service, Schema } from 'cordis';
import { OpenAICompatibleAdapter, createAdapter } from './api/adapter';
import type { WindowConfig, WindowState, BalanceData, PluginSettings, OpenAIError } from './types';
import { DEFAULT_SETTINGS, DEFAULT_WINDOW_CONFIG, DEFAULT_WINDOW_STATE } from './types';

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

class MossMonitorServiceImpl extends Context implements MossMonitorService {
  declare settings: PluginSettings;
  declare balances: Map<string, BalanceData>;
  declare windowStates: Map<string, WindowState>;
  declare adapters: Map<string, OpenAICompatibleAdapter>;
  private pollTimers: Map<string, ReturnType<typeof setInterval>> = new Map();
  private globalPollTimer: ReturnType<typeof setInterval> | null = null;
  private readonly ctx: Context;

  constructor(ctx: Context, settings: PluginSettings) {
    super(ctx, {});
    this.ctx = ctx;
    this.settings = { ...DEFAULT_SETTINGS, ...settings };
    this.balances = new Map();
    this.windowStates = new Map();
    this.adapters = new Map();
  }

  async start(): Promise<void> {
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

  async stop(): Promise<void> {
    this.stopGlobalPolling();
    for (const timer of this.pollTimers.values()) {
      clearInterval(timer);
    }
    this.pollTimers.clear();
    this.ctx.logger.info('[moss-monitor] Service stopped');
  }

  private initWindowAdapter(config: WindowConfig): void {
    const adapter = createAdapter(config);
    this.adapters.set(config.id, adapter);
  }

  private initWindowState(windowId: string): void {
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

  getWindowConfig(id: string): WindowConfig | undefined {
    return this.settings.windows.find(w => w.id === id);
  }

  async addWindow(config: Omit<WindowConfig, 'id' | 'createdAt' | 'updatedAt'>): Promise<WindowConfig> {
    const now = Date.now();
    const newWindow: WindowConfig = {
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

  async updateWindow(id: string, config: Partial<WindowConfig>): Promise<WindowConfig | null> {
    const index = this.settings.windows.findIndex(w => w.id === id);
    if (index === -1) return null;

    const wasEnabled = this.settings.windows[index].isEnabled;
    const newConfig = { ...this.settings.windows[index], ...config, updatedAt: Date.now() };
    this.settings.windows[index] = newConfig;

    this.adapters.delete(id);
    this.initWindowAdapter(newConfig);

    if (wasEnabled && !newConfig.isEnabled) {
      this.stopWindowPolling(id);
    } else if (!wasEnabled && newConfig.isEnabled) {
      await this.refreshBalance(id);
      this.startWindowPolling(id);
    } else if (newConfig.isEnabled) {
      await this.refreshBalance(id);
    }

    this.ctx.emit('moss-monitor/window-updated', newConfig);
    return newConfig;
  }

  async deleteWindow(id: string): Promise<boolean> {
    const index = this.settings.windows.findIndex(w => w.id === id);
    if (index === -1) return false;

    this.stopWindowPolling(id);
    this.adapters.delete(id);
    this.balances.delete(id);
    this.windowStates.delete(id);
    this.settings.windows.splice(index, 1);

    this.ctx.emit('moss-monitor/window-deleted', id);
    this.ctx.logger.info('[moss-monitor] Window deleted:', id);
    return true;
  }

  async toggleWindow(id: string, enabled: boolean): Promise<void> {
    const window = this.getWindowConfig(id);
    if (!window) return;

    await this.updateWindow(id, { isEnabled: enabled });
  }

  async refreshBalance(windowId: string): Promise<void> {
    const adapter = this.adapters.get(windowId);
    if (!adapter) return;

    try {
      const balance = await adapter.fetchBalance();
      this.balances.set(windowId, balance);
      this.ctx.emit('moss-monitor/balance-update', { windowId, balance });
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.ctx.logger.error(`[moss-monitor] Balance fetch failed for ${windowId}:`, err);
      this.ctx.emit('moss-monitor/balance-error', { windowId, error: err });
    }
  }

  async refreshAllBalances(): Promise<void> {
    await Promise.all(
      this.settings.windows
        .filter(w => w.isEnabled)
        .map(w => this.refreshBalance(w.id))
    );
  }

  private startWindowPolling(windowId: string): void {
    if (this.pollTimers.has(windowId)) return;
    const window = this.getWindowConfig(windowId);
    if (!window || !window.isEnabled) return;

    const timer = setInterval(() => {
      this.refreshBalance(windowId);
    }, window.pollIntervalMs ?? this.settings.globalPollIntervalMs);
    this.pollTimers.set(windowId, timer);
  }

  private stopWindowPolling(windowId: string): void {
    const timer = this.pollTimers.get(windowId);
    if (timer) {
      clearInterval(timer);
      this.pollTimers.delete(windowId);
    }
  }

  private startGlobalPolling(): void {
    if (this.globalPollTimer) return;
    this.globalPollTimer = setInterval(() => {
      this.refreshAllBalances();
    }, this.settings.globalPollIntervalMs);
  }

  private stopGlobalPolling(): void {
    if (this.globalPollTimer) {
      clearInterval(this.globalPollTimer);
      this.globalPollTimer = null;
    }
  }

  updateWindowState(id: string, state: Partial<WindowState>): void {
    const existing = this.windowStates.get(id);
    if (existing) {
      this.windowStates.set(id, { ...existing, ...state });
      this.ctx.emit('moss-monitor/window-state-update', { id, state: this.windowStates.get(id) });
    }
  }

  getWindowState(id: string): WindowState | undefined {
    return this.windowStates.get(id);
  }

  startPolling(): void {
    for (const window of this.settings.windows) {
      if (window.isEnabled) {
        this.startWindowPolling(window.id);
      }
    }
    this.startGlobalPolling();
  }

  stopPolling(): void {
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

export const mossMonitorPlugin: Plugin<[Partial<PluginSettings>?], { mossMonitor: MossMonitorService }> = {
  name: 'moss-monitor',
  description: 'MOSS额度监控台 - 设置面板管理、会话内悬浮窗口',
  version: '1.0.0',

  schema: PluginSettingsSchema,

  async apply(ctx: Context, config: Partial<PluginSettings> = {}) {
    const service = new MossMonitorServiceImpl(ctx, config as PluginSettings);
    ctx.provide('mossMonitor', service);

    ctx.on('dispose', () => service.stop());
    ctx.on('ready', () => service.start());

    ctx.router.get('/moss-monitor/settings', (ctx) => {
      ctx.body = service.settings;
    });

    ctx.router.post('/moss-monitor/windows', async (ctx) => {
      const body = ctx.request.body as Omit<WindowConfig, 'id' | 'createdAt' | 'updatedAt'>;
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
      const body = ctx.request.body as Partial<WindowConfig>;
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
      const { enabled } = ctx.request.body as { enabled: boolean };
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
      const balances: Record<string, BalanceData> = {};
      service.balances.forEach((balance, id) => {
        balances[id] = balance;
      });
      ctx.body = balances;
    });

    ctx.router.get('/moss-monitor/window-states', (ctx) => {
      const states: Record<string, WindowState> = {};
      service.windowStates.forEach((state, id) => {
        states[id] = state;
      });
      ctx.body = states;
    });

    ctx.router.patch('/moss-monitor/window-states/:id', (ctx) => {
      const body = ctx.request.body as Partial<WindowState>;
      service.updateWindowState(ctx.params.id, body);
      ctx.body = { success: true, state: service.getWindowState(ctx.params.id) };
    });

    ctx.logger.info('[moss-monitor] Plugin loaded with settings schema');
  },
};

export default mossMonitorPlugin;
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
  defaultPosition: { x: number; y: number };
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

export const DEFAULT_SETTINGS: PluginSettings = {
  windows: [],
  globalPollIntervalMs: 600000,
  defaultPosition: { x: 20, y: 80 },
  overlapOffset: 30,
  showInConversations: true,
};

export const DEFAULT_WINDOW_CONFIG: Omit<WindowConfig, 'id' | 'createdAt' | 'updatedAt'> = {
  name: '',
  baseUrl: 'https://api.openai.com',
  apiKey: '',
  account: '',
  password: '',
  model: 'gpt-3.5-turbo',
  protocol: 'openai-completions',
  balanceEndpoint: '/v1/dashboard/billing/credit_grants',
  pollIntervalMs: 600000,
  isEnabled: true,
};

export const DEFAULT_WINDOW_STATE: WindowState = {
  x: 20,
  y: 80,
  width: 320,
  height: 180,
  isMinimized: false,
  zIndex: 1000,
  isExpanded: false,
};
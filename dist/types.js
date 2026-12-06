export const DEFAULT_SETTINGS = {
    windows: [],
    globalPollIntervalMs: 600000,
    defaultPosition: { x: 20, y: 80 },
    overlapOffset: 30,
    showInConversations: true,
};
export const DEFAULT_WINDOW_CONFIG = {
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
export const DEFAULT_WINDOW_STATE = {
    x: 20,
    y: 80,
    width: 320,
    height: 180,
    isMinimized: false,
    zIndex: 1000,
    isExpanded: false,
};
//# sourceMappingURL=types.js.map
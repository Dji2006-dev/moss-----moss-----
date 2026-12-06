import React from 'react';
import './client.css';
interface WindowConfig {
    id: string;
    name: string;
    baseUrl: string;
    apiKey: string;
    account: string;
    password: string;
    model: string;
    protocol: 'openai-completions' | 'openai';
    balanceEndpoint: string;
    pollIntervalMs: number;
    isEnabled: boolean;
    createdAt: number;
    updatedAt: number;
}
interface WindowState {
    x: number;
    y: number;
    width: number;
    height: number;
    isMinimized: boolean;
    zIndex: number;
    isExpanded: boolean;
}
interface PluginSettings {
    windows: WindowConfig[];
    globalPollIntervalMs: number;
    defaultPosition: {
        x: number;
        y: number;
    };
    overlapOffset: number;
    showInConversations: boolean;
}
interface MonitorAppProps {
    settings: PluginSettings;
    onStateChange: (id: string, state: Partial<WindowState>) => void;
    onClose: (id: string) => void;
    onRefresh: (id: string) => void;
}
declare const MonitorApp: React.FC<MonitorAppProps>;
export declare function mountConversation(rootElement: HTMLElement, settings: PluginSettings, apiBase: string): void;
export declare function unmountConversation(rootElement: HTMLElement): void;
export default MonitorApp;
//# sourceMappingURL=client.d.ts.map
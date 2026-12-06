import React from 'react';
import './client.css';
interface SettingsPanelProps {
    onClose: () => void;
}
declare const SettingsPanel: React.FC<SettingsPanelProps>;
export declare function mountSettings(rootElement: HTMLElement, onClose: () => void): void;
export declare function unmountSettings(rootElement: HTMLElement): void;
export default SettingsPanel;
//# sourceMappingURL=settings.d.ts.map
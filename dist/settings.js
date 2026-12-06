import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import './client.css';
const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString('zh-CN');
};
const maskApiKey = (key) => {
    if (key.length <= 8)
        return '••••••••';
    return key.slice(0, 4) + '••••••••' + key.slice(-4);
};
const WindowCard = ({ window, onEdit, onDelete, onToggle, onTest, testingId }) => {
    const isTesting = testingId === window.id;
    return (_jsxs("div", { className: `settings-window-card ${window.isEnabled ? 'enabled' : 'disabled'}`, children: [_jsxs("div", { className: "window-card-header", children: [_jsxs("div", { className: "window-info", children: [_jsx("span", { className: "window-name", children: window.name }), _jsx("span", { className: "window-model", children: window.model })] }), _jsx("div", { className: "window-status", children: _jsxs("label", { className: "toggle-switch", children: [_jsx("input", { type: "checkbox", checked: window.isEnabled, onChange: e => onToggle(window.id, e.target.checked) }), _jsx("span", { className: "toggle-slider" })] }) })] }), _jsxs("div", { className: "window-details", children: [_jsxs("div", { className: "detail-row", children: [_jsx("span", { className: "detail-label", children: "Base URL" }), _jsx("span", { className: "detail-value url", children: window.baseUrl })] }), _jsxs("div", { className: "detail-row", children: [_jsx("span", { className: "detail-label", children: "API Key" }), _jsx("span", { className: "detail-value key", children: maskApiKey(window.apiKey) })] }), _jsxs("div", { className: "detail-row", children: [_jsx("span", { className: "detail-label", children: "\u534F\u8BAE" }), _jsx("span", { className: "detail-value protocol", children: window.protocol })] }), _jsxs("div", { className: "detail-row", children: [_jsx("span", { className: "detail-label", children: "\u4F59\u989D\u7AEF\u70B9" }), _jsx("span", { className: "detail-value endpoint", children: window.balanceEndpoint })] }), _jsxs("div", { className: "detail-row", children: [_jsx("span", { className: "detail-label", children: "\u8F6E\u8BE2\u95F4\u9694" }), _jsxs("span", { className: "detail-value interval", children: [(window.pollIntervalMs / 60000).toFixed(0), " \u5206\u949F"] })] }), _jsxs("div", { className: "detail-row", children: [_jsx("span", { className: "detail-label", children: "\u521B\u5EFA\u65F6\u95F4" }), _jsx("span", { className: "detail-value time", children: formatDate(window.createdAt) })] }), _jsxs("div", { className: "detail-row", children: [_jsx("span", { className: "detail-label", children: "\u66F4\u65B0\u65F6\u95F4" }), _jsx("span", { className: "detail-value time", children: formatDate(window.updatedAt) })] })] }), _jsxs("div", { className: "window-actions", children: [_jsx("button", { className: "btn btn-secondary btn-sm", onClick: () => onTest(window.id), disabled: isTesting, children: isTesting ? '测试中...' : '测试连接' }), _jsx("button", { className: "btn btn-secondary btn-sm", onClick: () => onEdit(window), children: "\u7F16\u8F91" }), _jsx("button", { className: "btn btn-danger btn-sm", onClick: () => onDelete(window.id), children: "\u5220\u9664" })] })] }));
};
const AddEditModal = ({ isOpen, onClose, onSave, editingWindow, isSaving }) => {
    const [formData, setFormData] = useState({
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
    });
    const [errors, setErrors] = useState({});
    useEffect(() => {
        if (editingWindow) {
            setFormData({
                name: editingWindow.name,
                baseUrl: editingWindow.baseUrl,
                apiKey: editingWindow.apiKey,
                account: editingWindow.account,
                password: editingWindow.password,
                model: editingWindow.model,
                protocol: editingWindow.protocol,
                balanceEndpoint: editingWindow.balanceEndpoint,
                pollIntervalMs: editingWindow.pollIntervalMs,
                isEnabled: editingWindow.isEnabled,
            });
        }
        else {
            setFormData({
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
            });
        }
        setErrors({});
    }, [editingWindow, isOpen]);
    const validateForm = () => {
        const newErrors = {};
        if (!formData.name.trim())
            newErrors.name = '窗口名称不能为空';
        if (!formData.baseUrl.trim())
            newErrors.baseUrl = 'Base URL 不能为空';
        else if (!/^https?:\/\/.+/.test(formData.baseUrl))
            newErrors.baseUrl = '请输入有效的 URL';
        if (!formData.apiKey.trim())
            newErrors.apiKey = 'API Key 不能为空';
        if (!formData.model.trim())
            newErrors.model = '模型名称不能为空';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!validateForm())
            return;
        onSave(formData);
    };
    const handleChange = (key, value) => {
        setFormData(prev => ({ ...prev, [key]: value }));
        if (errors[key]) {
            setErrors(prev => ({ ...prev, [key]: '' }));
        }
    };
    if (!isOpen)
        return null;
    return (_jsx("div", { className: "modal-overlay", onClick: onClose, children: _jsxs("div", { className: "modal-container", onClick: e => e.stopPropagation(), children: [_jsxs("div", { className: "modal-header", children: [_jsx("h3", { children: editingWindow ? '编辑监控窗口' : '添加新监控窗口' }), _jsx("button", { className: "modal-close", onClick: onClose, children: "\u2715" })] }), _jsxs("form", { className: "modal-form", onSubmit: handleSubmit, children: [_jsxs("div", { className: "form-section", children: [_jsx("h4", { children: "\u57FA\u672C\u4FE1\u606F" }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-group", children: [_jsx("label", { htmlFor: "name", children: "\u7A97\u53E3\u540D\u79F0 *" }), _jsx("input", { id: "name", type: "text", value: formData.name, onChange: e => handleChange('name', e.target.value), placeholder: "\u4F8B\u5982\uFF1AOpenAI \u4E3B\u8D26\u53F7", className: errors.name ? 'error' : '' }), errors.name && _jsx("span", { className: "error-text", children: errors.name })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { htmlFor: "model", children: "\u6A21\u578B\u540D\u79F0 *" }), _jsx("input", { id: "model", type: "text", value: formData.model, onChange: e => handleChange('model', e.target.value), placeholder: "gpt-3.5-turbo", className: errors.model ? 'error' : '' }), errors.model && _jsx("span", { className: "error-text", children: errors.model })] })] })] }), _jsxs("div", { className: "form-section", children: [_jsx("h4", { children: "API \u914D\u7F6E" }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-group full-width", children: [_jsx("label", { htmlFor: "baseUrl", children: "Base URL *" }), _jsx("input", { id: "baseUrl", type: "url", value: formData.baseUrl, onChange: e => handleChange('baseUrl', e.target.value), placeholder: "https://api.openai.com", className: errors.baseUrl ? 'error' : '' }), errors.baseUrl && _jsx("span", { className: "error-text", children: errors.baseUrl })] }), _jsxs("div", { className: "form-group full-width", children: [_jsx("label", { htmlFor: "apiKey", children: "API Key *" }), _jsx("input", { id: "apiKey", type: "password", value: formData.apiKey, onChange: e => handleChange('apiKey', e.target.value), placeholder: "sk-xxxxxxxxxxxxxxxx", className: errors.apiKey ? 'error' : '', autoComplete: "off" }), errors.apiKey && _jsx("span", { className: "error-text", children: errors.apiKey })] })] }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-group", children: [_jsx("label", { htmlFor: "protocol", children: "\u534F\u8BAE\u7C7B\u578B" }), _jsxs("select", { id: "protocol", value: formData.protocol, onChange: e => handleChange('protocol', e.target.value), children: [_jsx("option", { value: "openai-completions", children: "OpenAI Completions" }), _jsx("option", { value: "openai", children: "OpenAI Chat" })] })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { htmlFor: "balanceEndpoint", children: "\u4F59\u989D\u67E5\u8BE2\u7AEF\u70B9" }), _jsx("input", { id: "balanceEndpoint", type: "text", value: formData.balanceEndpoint, onChange: e => handleChange('balanceEndpoint', e.target.value), placeholder: "/v1/dashboard/billing/credit_grants" })] })] })] }), _jsxs("div", { className: "form-section", children: [_jsx("h4", { children: "\u8D26\u53F7\u4FE1\u606F\uFF08\u53EF\u9009\uFF09" }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-group", children: [_jsx("label", { htmlFor: "account", children: "\u8D26\u53F7/\u90AE\u7BB1" }), _jsx("input", { id: "account", type: "text", value: formData.account, onChange: e => handleChange('account', e.target.value), placeholder: "\u767B\u5F55\u8D26\u53F7" })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { htmlFor: "password", children: "\u5BC6\u7801" }), _jsx("input", { id: "password", type: "password", value: formData.password, onChange: e => handleChange('password', e.target.value), placeholder: "\u767B\u5F55\u5BC6\u7801", autoComplete: "off" })] })] })] }), _jsxs("div", { className: "form-section", children: [_jsx("h4", { children: "\u9AD8\u7EA7\u8BBE\u7F6E" }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-group", children: [_jsx("label", { htmlFor: "pollIntervalMs", children: "\u8F6E\u8BE2\u95F4\u9694 (\u5206\u949F)" }), _jsx("input", { id: "pollIntervalMs", type: "number", min: "1", max: "1440", value: formData.pollIntervalMs / 60000, onChange: e => handleChange('pollIntervalMs', parseInt(e.target.value) * 60000) })] }), _jsx("div", { className: "form-group checkbox-group", children: _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: formData.isEnabled, onChange: e => handleChange('isEnabled', e.target.checked) }), "\u542F\u7528\u6B64\u7A97\u53E3"] }) })] })] }), _jsxs("div", { className: "modal-actions", children: [_jsx("button", { type: "button", className: "btn btn-secondary", onClick: onClose, children: "\u53D6\u6D88" }), _jsx("button", { type: "submit", className: "btn btn-primary", disabled: isSaving, children: isSaving ? '保存中...' : (editingWindow ? '更新' : '添加') })] })] })] }) }));
};
const SettingsPanel = ({ onClose }) => {
    const [settings, setSettings] = useState({
        windows: [],
        globalPollIntervalMs: 600000,
        defaultPosition: { x: 20, y: 80 },
        overlapOffset: 30,
        showInConversations: true,
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingWindow, setEditingWindow] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [testingId, setTestingId] = useState(null);
    const [toast, setToast] = useState(null);
    const showToast = (message, type) => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };
    const fetchSettings = useCallback(async () => {
        try {
            const response = await fetch('/plugin/moss-monitor/settings');
            if (response.ok) {
                const data = await response.json();
                setSettings(data);
            }
        }
        catch (error) {
            console.error('Failed to fetch settings:', error);
        }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);
    const handleAddWindow = () => {
        setEditingWindow(null);
        setModalOpen(true);
    };
    const handleEditWindow = (window) => {
        setEditingWindow(window);
        setModalOpen(true);
    };
    const handleSaveWindow = async (config) => {
        setSaving(true);
        try {
            let response;
            if (editingWindow) {
                response = await fetch(`/plugin/moss-monitor/windows/${editingWindow.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(config),
                });
            }
            else {
                response = await fetch('/plugin/moss-monitor/windows', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(config),
                });
            }
            if (response.ok) {
                showToast(editingWindow ? '窗口已更新' : '窗口已添加', 'success');
                setModalOpen(false);
                setEditingWindow(null);
                fetchSettings();
            }
            else {
                const error = await response.json();
                showToast(error.error || '操作失败', 'error');
            }
        }
        catch (error) {
            showToast('网络错误', 'error');
        }
        finally {
            setSaving(false);
        }
    };
    const handleDeleteWindow = async (id) => {
        if (!window.confirm('确定要删除这个监控窗口吗？'))
            return;
        try {
            const response = await fetch(`/plugin/moss-monitor/windows/${id}`, {
                method: 'DELETE',
            });
            if (response.ok) {
                showToast('窗口已删除', 'success');
                fetchSettings();
            }
            else {
                showToast('删除失败', 'error');
            }
        }
        catch {
            showToast('网络错误', 'error');
        }
    };
    const handleToggleWindow = async (id, enabled) => {
        try {
            await fetch(`/plugin/moss-monitor/windows/${id}/toggle`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enabled }),
            });
            fetchSettings();
        }
        catch {
            showToast('操作失败', 'error');
        }
    };
    const handleTestConnection = async (id) => {
        setTestingId(id);
        try {
            const response = await fetch(`/plugin/moss-monitor/windows/${id}/test`, {
                method: 'POST',
            });
            const result = await response.json();
            showToast(result.message, result.success ? 'success' : 'error');
        }
        catch {
            showToast('测试失败', 'error');
        }
        finally {
            setTestingId(null);
        }
    };
    if (loading) {
        return (_jsxs("div", { className: "settings-panel loading", children: [_jsx("div", { className: "skeleton" }), _jsx("div", { className: "skeleton" }), _jsx("div", { className: "skeleton" })] }));
    }
    return (_jsxs("div", { className: "settings-panel", children: [_jsxs("div", { className: "panel-header", children: [_jsx("h2", { children: "\u989D\u5EA6\u67E5\u8BE2\u7A97\u53E3" }), _jsx("p", { className: "panel-desc", children: "\u7BA1\u7406 MOSS \u989D\u5EA6\u76D1\u63A7\u7A97\u53E3\uFF0C\u914D\u7F6E\u540E\u5C06\u5728\u4F1A\u8BDD\u5DE6\u4E0A\u89D2\u663E\u793A" })] }), _jsxs("div", { className: "panel-toolbar", children: [_jsxs("button", { className: "btn btn-primary", onClick: handleAddWindow, children: [_jsx("span", { className: "btn-icon", children: "+" }), "\u6DFB\u52A0\u65B0\u7A97\u53E3"] }), _jsx("div", { className: "toolbar-options", children: _jsxs("label", { className: "checkbox-label", children: [_jsx("input", { type: "checkbox", checked: settings.showInConversations, onChange: e => {
                                        setSettings(prev => ({ ...prev, showInConversations: e.target.checked }));
                                    } }), "\u5728\u4F1A\u8BDD\u4E2D\u663E\u793A"] }) })] }), _jsx("div", { className: "windows-list", children: settings.windows.length === 0 ? (_jsxs("div", { className: "empty-state", children: [_jsx("div", { className: "empty-icon", children: "\u25C6" }), _jsx("h3", { children: "\u6682\u65E0\u76D1\u63A7\u7A97\u53E3" }), _jsx("p", { children: "\u70B9\u51FB\u4E0A\u65B9\u300C\u6DFB\u52A0\u65B0\u7A97\u53E3\u300D\u6309\u94AE\u521B\u5EFA\u7B2C\u4E00\u4E2A\u989D\u5EA6\u76D1\u63A7\u7A97\u53E3" }), _jsx("button", { className: "btn btn-primary", onClick: handleAddWindow, children: "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u7A97\u53E3" })] })) : (settings.windows.map(window => (_jsx(WindowCard, { window: window, onEdit: handleEditWindow, onDelete: handleDeleteWindow, onToggle: handleToggleWindow, onTest: handleTestConnection, testingId: testingId }, window.id)))) }), _jsx(AddEditModal, { isOpen: modalOpen, onClose: () => setModalOpen(false), onSave: handleSaveWindow, editingWindow: editingWindow, isSaving: saving }), toast && (_jsx("div", { className: `toast toast-${toast.type}`, children: toast.message })), _jsx("style", { jsx: true, global: true, children: `
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&display=swap');
      ` })] }));
};
export function mountSettings(rootElement, onClose) {
    const root = createRoot(rootElement);
    root.render(_jsx(SettingsPanel, { onClose: onClose }));
}
export function unmountSettings(rootElement) {
    const root = createRoot(rootElement);
    root.unmount();
}
export default SettingsPanel;
//# sourceMappingURL=settings.js.map
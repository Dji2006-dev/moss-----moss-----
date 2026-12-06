import React, { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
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

interface PluginSettings {
  windows: WindowConfig[];
  globalPollIntervalMs: number;
  defaultPosition: { x: number; y: number };
  overlapOffset: number;
  showInConversations: boolean;
}

interface SettingsPanelProps {
  onClose: () => void;
}

const formatDate = (timestamp: number): string => {
  return new Date(timestamp).toLocaleString('zh-CN');
};

const maskApiKey = (key: string): string => {
  if (key.length <= 8) return '••••••••';
  return key.slice(0, 4) + '••••••••' + key.slice(-4);
};

const WindowCard: React.FC<{
  window: WindowConfig;
  onEdit: (window: WindowConfig) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onTest: (id: string) => void;
  testingId: string | null;
}> = ({ window, onEdit, onDelete, onToggle, onTest, testingId }) => {
  const isTesting = testingId === window.id;

  return (
    <div className={`settings-window-card ${window.isEnabled ? 'enabled' : 'disabled'}`}>
      <div className="window-card-header">
        <div className="window-info">
          <span className="window-name">{window.name}</span>
          <span className="window-model">{window.model}</span>
        </div>
        <div className="window-status">
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={window.isEnabled}
              onChange={e => onToggle(window.id, e.target.checked)}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>
      </div>

      <div className="window-details">
        <div className="detail-row">
          <span className="detail-label">Base URL</span>
          <span className="detail-value url">{window.baseUrl}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">API Key</span>
          <span className="detail-value key">{maskApiKey(window.apiKey)}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">协议</span>
          <span className="detail-value protocol">{window.protocol}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">余额端点</span>
          <span className="detail-value endpoint">{window.balanceEndpoint}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">轮询间隔</span>
          <span className="detail-value interval">{(window.pollIntervalMs / 60000).toFixed(0)} 分钟</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">创建时间</span>
          <span className="detail-value time">{formatDate(window.createdAt)}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">更新时间</span>
          <span className="detail-value time">{formatDate(window.updatedAt)}</span>
        </div>
      </div>

      <div className="window-actions">
        <button className="btn btn-secondary btn-sm" onClick={() => onTest(window.id)} disabled={isTesting}>
          {isTesting ? '测试中...' : '测试连接'}
        </button>
        <button className="btn btn-secondary btn-sm" onClick={() => onEdit(window)}>
          编辑
        </button>
        <button className="btn btn-danger btn-sm" onClick={() => onDelete(window.id)}>
          删除
        </button>
      </div>
    </div>
  );
};

const AddEditModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: Omit<WindowConfig, 'id' | 'createdAt' | 'updatedAt'>) => void;
  editingWindow: WindowConfig | null;
  isSaving: boolean;
}> = ({ isOpen, onClose, onSave, editingWindow, isSaving }) => {
  const [formData, setFormData] = useState<Omit<WindowConfig, 'id' | 'createdAt' | 'updatedAt'>>({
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
  const [errors, setErrors] = useState<Record<string, string>>({});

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
    } else {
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

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = '窗口名称不能为空';
    if (!formData.baseUrl.trim()) newErrors.baseUrl = 'Base URL 不能为空';
    else if (!/^https?:\/\/.+/.test(formData.baseUrl)) newErrors.baseUrl = '请输入有效的 URL';
    if (!formData.apiKey.trim()) newErrors.apiKey = 'API Key 不能为空';
    if (!formData.model.trim()) newErrors.model = '模型名称不能为空';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    onSave(formData);
  };

  const handleChange = (key: keyof typeof formData, value: string | number | boolean) => {
    setFormData(prev => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors(prev => ({ ...prev, [key]: '' }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editingWindow ? '编辑监控窗口' : '添加新监控窗口'}</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-section">
            <h4>基本信息</h4>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="name">窗口名称 *</label>
                <input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={e => handleChange('name', e.target.value)}
                  placeholder="例如：OpenAI 主账号"
                  className={errors.name ? 'error' : ''}
                />
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="model">模型名称 *</label>
                <input
                  id="model"
                  type="text"
                  value={formData.model}
                  onChange={e => handleChange('model', e.target.value)}
                  placeholder="gpt-3.5-turbo"
                  className={errors.model ? 'error' : ''}
                />
                {errors.model && <span className="error-text">{errors.model}</span>}
              </div>
            </div>
          </div>

          <div className="form-section">
            <h4>API 配置</h4>
            <div className="form-grid">
              <div className="form-group full-width">
                <label htmlFor="baseUrl">Base URL *</label>
                <input
                  id="baseUrl"
                  type="url"
                  value={formData.baseUrl}
                  onChange={e => handleChange('baseUrl', e.target.value)}
                  placeholder="https://api.openai.com"
                  className={errors.baseUrl ? 'error' : ''}
                />
                {errors.baseUrl && <span className="error-text">{errors.baseUrl}</span>}
              </div>
              <div className="form-group full-width">
                <label htmlFor="apiKey">API Key *</label>
                <input
                  id="apiKey"
                  type="password"
                  value={formData.apiKey}
                  onChange={e => handleChange('apiKey', e.target.value)}
                  placeholder="sk-xxxxxxxxxxxxxxxx"
                  className={errors.apiKey ? 'error' : ''}
                  autoComplete="off"
                />
                {errors.apiKey && <span className="error-text">{errors.apiKey}</span>}
              </div>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="protocol">协议类型</label>
                <select
                  id="protocol"
                  value={formData.protocol}
                  onChange={e => handleChange('protocol', e.target.value)}
                >
                  <option value="openai-completions">OpenAI Completions</option>
                  <option value="openai">OpenAI Chat</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="balanceEndpoint">余额查询端点</label>
                <input
                  id="balanceEndpoint"
                  type="text"
                  value={formData.balanceEndpoint}
                  onChange={e => handleChange('balanceEndpoint', e.target.value)}
                  placeholder="/v1/dashboard/billing/credit_grants"
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h4>账号信息（可选）</h4>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="account">账号/邮箱</label>
                <input
                  id="account"
                  type="text"
                  value={formData.account}
                  onChange={e => handleChange('account', e.target.value)}
                  placeholder="登录账号"
                />
              </div>
              <div className="form-group">
                <label htmlFor="password">密码</label>
                <input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={e => handleChange('password', e.target.value)}
                  placeholder="登录密码"
                  autoComplete="off"
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h4>高级设置</h4>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="pollIntervalMs">轮询间隔 (分钟)</label>
                <input
                  id="pollIntervalMs"
                  type="number"
                  min="1"
                  max="1440"
                  value={formData.pollIntervalMs / 60000}
                  onChange={e => handleChange('pollIntervalMs', parseInt(e.target.value) * 60000)}
                />
              </div>
              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.isEnabled}
                    onChange={e => handleChange('isEnabled', e.target.checked)}
                  />
                  启用此窗口
                </label>
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? '保存中...' : (editingWindow ? '更新' : '添加')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const SettingsPanel: React.FC<SettingsPanelProps> = ({ onClose }) => {
  const [settings, setSettings] = useState<PluginSettings>({
    windows: [],
    globalPollIntervalMs: 600000,
    defaultPosition: { x: 20, y: 80 },
    overlapOffset: 30,
    showInConversations: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingWindow, setEditingWindow] = useState<WindowConfig | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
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
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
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

  const handleEditWindow = (window: WindowConfig) => {
    setEditingWindow(window);
    setModalOpen(true);
  };

  const handleSaveWindow = async (config: Omit<WindowConfig, 'id' | 'createdAt' | 'updatedAt'>) => {
    setSaving(true);
    try {
      let response: Response;
      if (editingWindow) {
        response = await fetch(`/plugin/moss-monitor/windows/${editingWindow.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(config),
        });
      } else {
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
      } else {
        const error = await response.json();
        showToast(error.error || '操作失败', 'error');
      }
    } catch (error) {
      showToast('网络错误', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWindow = async (id: string) => {
    if (!window.confirm('确定要删除这个监控窗口吗？')) return;

    try {
      const response = await fetch(`/plugin/moss-monitor/windows/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        showToast('窗口已删除', 'success');
        fetchSettings();
      } else {
        showToast('删除失败', 'error');
      }
    } catch {
      showToast('网络错误', 'error');
    }
  };

  const handleToggleWindow = async (id: string, enabled: boolean) => {
    try {
      await fetch(`/plugin/moss-monitor/windows/${id}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      });
      fetchSettings();
    } catch {
      showToast('操作失败', 'error');
    }
  };

  const handleTestConnection = async (id: string) => {
    setTestingId(id);
    try {
      const response = await fetch(`/plugin/moss-monitor/windows/${id}/test`, {
        method: 'POST',
      });
      const result = await response.json();
      showToast(result.message, result.success ? 'success' : 'error');
    } catch {
      showToast('测试失败', 'error');
    } finally {
      setTestingId(null);
    }
  };

  if (loading) {
    return (
      <div className="settings-panel loading">
        <div className="skeleton"></div>
        <div className="skeleton"></div>
        <div className="skeleton"></div>
      </div>
    );
  }

  return (
    <div className="settings-panel">
      <div className="panel-header">
        <h2>额度查询窗口</h2>
        <p className="panel-desc">管理 MOSS 额度监控窗口，配置后将在会话左上角显示</p>
      </div>

      <div className="panel-toolbar">
        <button className="btn btn-primary" onClick={handleAddWindow}>
          <span className="btn-icon">+</span>
          添加新窗口
        </button>
        <div className="toolbar-options">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={settings.showInConversations}
              onChange={e => {
                setSettings(prev => ({ ...prev, showInConversations: e.target.checked }));
              }}
            />
            在会话中显示
          </label>
        </div>
      </div>

      <div className="windows-list">
        {settings.windows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">◆</div>
            <h3>暂无监控窗口</h3>
            <p>点击上方「添加新窗口」按钮创建第一个额度监控窗口</p>
            <button className="btn btn-primary" onClick={handleAddWindow}>
              创建第一个窗口
            </button>
          </div>
        ) : (
          settings.windows.map(window => (
            <WindowCard
              key={window.id}
              window={window}
              onEdit={handleEditWindow}
              onDelete={handleDeleteWindow}
              onToggle={handleToggleWindow}
              onTest={handleTestConnection}
              testingId={testingId}
            />
          ))
        )}
      </div>

      <AddEditModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveWindow}
        editingWindow={editingWindow}
        isSaving={saving}
      />

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&display=swap');
      `}</style>
    </div>
  );
};

export function mountSettings(rootElement: HTMLElement, onClose: () => void): void {
  const root = createRoot(rootElement);
  root.render(<SettingsPanel onClose={onClose} />);
}

export function unmountSettings(rootElement: HTMLElement): void {
  const root = createRoot(rootElement);
  root.unmount();
}

export default SettingsPanel;
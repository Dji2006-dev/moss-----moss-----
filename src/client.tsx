import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Rnd } from 'react-rnd';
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

interface BalanceData {
  total: number;
  used: number;
  available: number;
  currency: string;
  lastUpdated: string;
  sourceWindowId: string;
}

interface PluginSettings {
  windows: WindowConfig[];
  globalPollIntervalMs: number;
  defaultPosition: { x: number; y: number };
  overlapOffset: number;
  showInConversations: boolean;
}

const formatCurrency = (value: number, currency: string): string => {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

const formatRelativeTime = (isoString: string): string => {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return '刚刚';
  if (diffMins < 60) return `${diffMins}分钟前`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}小时前`;
  return date.toLocaleDateString('zh-CN');
};

const BalanceCard: React.FC<{ data: BalanceData | null; error: Error | null; isLoading: boolean; windowName: string }> = ({
  data,
  error,
  isLoading,
  windowName,
}) => {
  if (isLoading && !data) {
    return (
      <div className="balance-card loading">
        <div className="skeleton-line"></div>
        <div className="skeleton-line short"></div>
        <div className="skeleton-line short"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="balance-card error">
        <div className="error-icon">⚠</div>
        <div className="error-text">{windowName}: 查询失败</div>
        <div className="error-detail">{error.message}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="balance-card empty">
        <div className="empty-text">{windowName}: 暂无数据</div>
      </div>
    );
  }

  const usagePercent = data.total > 0 ? (data.used / data.total) * 100 : 0;
  const isLow = usagePercent >= 80;
  const isCritical = usagePercent >= 95;

  return (
    <div className={`balance-card ${isLow ? 'low' : ''} ${isCritical ? 'critical' : ''}`}>
      <div className="balance-header">
        <span className="balance-label">{windowName}</span>
        <span className={`balance-amount ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`}>
          {formatCurrency(data.available, data.currency)}
        </span>
      </div>

      <div className="balance-progress-container">
        <div className="progress-bar">
          <div
            className={`progress-fill ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`}
            style={{ width: `${Math.min(100, usagePercent)}%` }}
          ></div>
        </div>
        <div className="progress-stats">
          <span className="used">{formatCurrency(data.used, data.currency)} / {formatCurrency(data.total, data.currency)}</span>
          <span className={`usage-percent ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`}>
            {usagePercent.toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="balance-details">
        <div className="detail-item">
          <span className="detail-label">总额度</span>
          <span className="detail-value">{formatCurrency(data.total, data.currency)}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">已使用</span>
          <span className="detail-value used">{formatCurrency(data.used, data.currency)}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">更新</span>
          <span className="detail-value time">{formatRelativeTime(data.lastUpdated)}</span>
        </div>
      </div>

      {isLow && (
        <div className="low-balance-warning">
          <span className="warning-icon">⚡</span>
          <span className="warning-text">额度不足，请及时充值</span>
        </div>
      )}
    </div>
  );
};

const MinimizedBadge: React.FC<{
  window: WindowConfig;
  balance: BalanceData | null;
  error: Error | null;
  isLoading: boolean;
  onClick: () => void;
  isExpanded: boolean;
}> = ({ window, balance, error, isLoading, onClick, isExpanded }) => {
  if (isLoading && !balance) {
    return (
      <div className="minimized-badge loading" onClick={onClick}>
        <span className="badge-name">{window.name}</span>
        <span className="badge-value">加载中...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="minimized-badge error" onClick={onClick}>
        <span className="badge-name">{window.name}</span>
        <span className="badge-value error">错误</span>
      </div>
    );
  }

  if (!balance) {
    return (
      <div className="minimized-badge empty" onClick={onClick}>
        <span className="badge-name">{window.name}</span>
        <span className="badge-value empty">无数据</span>
      </div>
    );
  }

  const usagePercent = balance.total > 0 ? (balance.used / balance.total) * 100 : 0;
  const isLow = usagePercent >= 80;
  const isCritical = usagePercent >= 95;

  return (
    <div className={`minimized-badge ${isLow ? 'low' : ''} ${isCritical ? 'critical' : ''} ${isExpanded ? 'expanded' : ''}`} onClick={onClick}>
      <span className="badge-name">{window.name}</span>
      <span className={`badge-value ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`}>
        {formatCurrency(balance.available, balance.currency)}
      </span>
      <div className="badge-progress">
        <div className="badge-progress-bar">
          <div
            className={`badge-progress-fill ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`}
            style={{ width: `${Math.min(100, usagePercent)}%` }}
          ></div>
        </div>
        <span className="badge-percent">{usagePercent.toFixed(0)}%</span>
      </div>
      {isExpanded && (
        <div className="badge-expanded">
          <div className="expanded-detail">
            <span className="expanded-label">总额度</span>
            <span className="expanded-value">{formatCurrency(balance.total, balance.currency)}</span>
          </div>
          <div className="expanded-detail">
            <span className="expanded-label">已使用</span>
            <span className="expanded-value used">{formatCurrency(balance.used, balance.currency)}</span>
          </div>
          <div className="expanded-detail">
            <span className="expanded-label">更新</span>
            <span className="expanded-value time">{formatRelativeTime(balance.lastUpdated)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

const FloatingWindow: React.FC<{
  window: WindowConfig;
  state: WindowState;
  balance: BalanceData | null;
  error: Error | null;
  isLoading: boolean;
  onStateChange: (id: string, state: Partial<WindowState>) => void;
  onClose: (id: string) => void;
  onRefresh: (id: string) => void;
  index: number;
  total: number;
}> = ({ window, state, balance, error, isLoading, onStateChange, onClose, onRefresh, index, total }) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleDragStop = (newPosition: { x: number; y: number }) => {
    onStateChange(window.id, { x: newPosition.x, y: newPosition.y });
  };

  const handleResizeStop = (_: unknown, __: unknown, newSize: { width: number; height: number }) => {
    onStateChange(window.id, { width: newSize.width, height: newSize.height });
  };

  const baseZIndex = 1000 + index;

  return (
    <Rnd
      position={{ x: state.x, y: state.y }}
      size={{ width: state.width, height: state.height }}
      onDragStop={handleDragStop}
      onResizeStop={handleResizeStop}
      minWidth={280}
      minHeight={140}
      maxWidth={600}
      maxHeight={500}
      bounds="parent"
      className={`floating-window ${state.isMinimized ? 'minimized' : ''}`}
      style={{
        zIndex: state.isExpanded ? 9999 : baseZIndex,
        transform: state.isMinimized ? 'scale(0.85)' : 'none',
        opacity: state.isMinimized ? 0.7 : 1,
      }}
      enableUserSelectHack={false}
      disableDragging={state.isMinimized}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="window-header" onDoubleClick={() => onStateChange(window.id, { isMinimized: !state.isMinimized })}>
        <div className="window-title">
          <span className="title-icon">◆</span>
          <span className="title-text">{window.name}</span>
          <span className="title-model">{window.model}</span>
        </div>
        <div className="window-controls">
          <button
            className="control-btn refresh-btn"
            onClick={() => onRefresh(window.id)}
            disabled={isLoading}
            title="刷新"
          >
            ⟳
          </button>
          <button
            className="control-btn minimize-btn"
            onClick={() => onStateChange(window.id, { isMinimized: !state.isMinimized })}
            title={state.isMinimized ? '展开' : '最小化'}
          >
            {state.isMinimized ? '□' : '—'}
          </button>
          <button
            className="control-btn expand-btn"
            onClick={() => onStateChange(window.id, { isExpanded: !state.isExpanded })}
            title={state.isExpanded ? '收起' : '展开详情'}
          >
            {state.isExpanded ? '⛶' : '⛶'}
          </button>
          <button
            className="control-btn close-btn"
            onClick={() => onClose(window.id)}
            title="关闭窗口（不删除配置）"
          >
            ✕
          </button>
        </div>
      </div>

      {!state.isMinimized && (
        <div className={`window-content ${state.isExpanded ? 'expanded' : ''}`}>
          <BalanceCard
            data={balance}
            error={error}
            isLoading={isLoading}
            windowName={window.name}
          />
          <div className="window-footer">
            <span className="footer-hint">
              双击标题栏最小化 | 拖拽移动 | 拖拽边缘缩放
            </span>
            <span className="footer-index">#{index + 1} / {total}</span>
          </div>
        </div>
      )}
    </Rnd>
  );
};

const WindowStack: React.FC<{
  windows: WindowConfig[];
  states: Record<string, WindowState>;
  balances: Record<string, BalanceData>;
  errors: Record<string, Error>;
  loadingStates: Record<string, boolean>;
  onStateChange: (id: string, state: Partial<WindowState>) => void;
  onClose: (id: string) => void;
  onRefresh: (id: string) => void;
  defaultPosition: { x: number; y: number };
  overlapOffset: number;
}> = ({ windows, states, balances, errors, loadingStates, onStateChange, onClose, onRefresh, defaultPosition, overlapOffset }) => {
  const enabledWindows = windows.filter(w => w.isEnabled);
  const [hoveredStack, setHoveredStack] = useState(false);

  if (enabledWindows.length === 0) return null;

  const windowElements = useMemo(() => enabledWindows.map((window, index) => {
    const state = states[window.id] || {
      x: defaultPosition.x + overlapOffset * index,
      y: defaultPosition.y + overlapOffset * index,
      width: 320,
      height: 180,
      isMinimized: false,
      zIndex: 1000 + index,
      isExpanded: false,
    };

    return (
      <FloatingWindow
        key={window.id}
        window={window}
        state={state}
        balance={balances[window.id]}
        error={errors[window.id]}
        isLoading={loadingStates[window.id] ?? false}
        onStateChange={onStateChange}
        onClose={onClose}
        onRefresh={onRefresh}
        index={index}
        total={enabledWindows.length}
      />
    );
  }), [enabledWindows, states, balances, errors, loadingStates, onStateChange, onClose, onRefresh, defaultPosition, overlapOffset]);

  return (
    <div
      className="window-stack"
      onMouseEnter={() => setHoveredStack(true)}
      onMouseLeave={() => setHoveredStack(false)}
    >
      <div className={`stack-container ${hoveredStack && enabledWindows.length > 1 ? 'expanded' : ''}`}>
        {windowElements}
      </div>
      {enabledWindows.length > 1 && (
        <div className="stack-hint">
          {hoveredStack ? '鼠标移开收起' : '悬停展开所有窗口'}
        </div>
      )}
    </div>
  );
};

const MinimizedBar: React.FC<{
  windows: WindowConfig[];
  states: Record<string, WindowState>;
  balances: Record<string, BalanceData>;
  errors: Record<string, Error>;
  loadingStates: Record<string, boolean>;
  onStateChange: (id: string, state: Partial<WindowState>) => void;
  onRestore: (id: string) => void;
}> = ({ windows, states, balances, errors, loadingStates, onStateChange, onRestore }) => {
  const enabledWindows = windows.filter(w => w.isEnabled);
  const minimizedWindows = enabledWindows.filter(w => states[w.id]?.isMinimized);

  if (minimizedWindows.length === 0) return null;

  return (
    <div className="minimized-bar">
      {minimizedWindows.map(window => {
        const state = states[window.id] || {};
        return (
          <MinimizedBadge
            key={window.id}
            window={window}
            balance={balances[window.id]}
            error={errors[window.id]}
            isLoading={loadingStates[window.id] ?? false}
            onClick={() => onRestore(window.id)}
            isExpanded={state.isExpanded}
          />
        );
      })}
    </div>
  );
};

interface MonitorAppProps {
  settings: PluginSettings;
  onStateChange: (id: string, state: Partial<WindowState>) => void;
  onClose: (id: string) => void;
  onRefresh: (id: string) => void;
}

const MonitorApp: React.FC<MonitorAppProps> = ({ settings, onStateChange, onClose, onRefresh }) => {
  const [balances, setBalances] = useState<Record<string, BalanceData>>({});
  const [errors, setErrors] = useState<Record<string, Error>>({});
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  const [windowStates, setWindowStates] = useState<Record<string, WindowState>>({});
  const refreshTimersRef = useRef<Record<string, ReturnType<typeof setInterval>>>({});

  const fetchBalance = useCallback(async (window: WindowConfig) => {
    if (!window.isEnabled) return;

    setLoadingStates(prev => ({ ...prev, [window.id]: true }));
    try {
      const url = `${window.baseUrl.replace(/\/+$/, '')}${window.balanceEndpoint}`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${window.apiKey}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: { message: `HTTP ${response.status}` } }));
        throw new Error(err.error?.message || `HTTP ${response.status}`);
      }

      const data = await response.json();
      const total = data.total_granted ?? data.total ?? data.credit_limit ?? data.balance ?? data.amount ?? 0;
      const used = data.total_used ?? data.used ?? data.consumed ?? data.spent ?? data.usage ?? 0;

      setBalances(prev => ({
        ...prev,
        [window.id]: {
          total: Number(total),
          used: Number(used),
          available: Math.max(0, Number(total) - Number(used)),
          currency: data.currency ?? 'USD',
          lastUpdated: new Date().toISOString(),
          sourceWindowId: window.id,
        },
      }));
      setErrors(prev => ({ ...prev, [window.id]: null }));
    } catch (err) {
      setErrors(prev => ({ ...prev, [window.id]: err instanceof Error ? err : new Error(String(err)) }));
    } finally {
      setLoadingStates(prev => ({ ...prev, [window.id]: false }));
    }
  }, []);

  const refreshAll = useCallback(() => {
    settings.windows.filter(w => w.isEnabled).forEach(fetchBalance);
  }, [settings.windows, fetchBalance]);

  const refreshOne = useCallback((id: string) => {
    const window = settings.windows.find(w => w.id === id);
    if (window) fetchBalance(window);
  }, [settings.windows, fetchBalance]);

  const handleStateChange = useCallback((id: string, state: Partial<WindowState>) => {
    setWindowStates(prev => ({
      ...prev,
      [id]: { ...prev[id], ...state },
    }));
    onStateChange(id, state);
  }, [onStateChange]);

  const handleClose = useCallback((id: string) => {
    handleStateChange(id, { isMinimized: true });
    onClose(id);
  }, [handleStateChange, onClose]);

  const handleRestore = useCallback((id: string) => {
    handleStateChange(id, { isMinimized: false });
  }, [handleStateChange]);

  useEffect(() => {
    const enabledWindows = settings.windows.filter(w => w.isEnabled);

    enabledWindows.forEach(window => {
      if (!windowStates[window.id]) {
        const index = settings.windows.findIndex(w => w.id === window.id);
        setWindowStates(prev => ({
          ...prev,
          [window.id]: {
            x: settings.defaultPosition.x + settings.overlapOffset * index,
            y: settings.defaultPosition.y + settings.overlapOffset * index,
            width: 320,
            height: 180,
            isMinimized: false,
            zIndex: 1000 + index,
            isExpanded: false,
          },
        }));
      }

      if (refreshTimersRef.current[window.id]) {
        clearInterval(refreshTimersRef.current[window.id]);
      }
      refreshTimersRef.current[window.id] = setInterval(() => fetchBalance(window), window.pollIntervalMs);
    });

    Object.keys(refreshTimersRef.current).forEach(id => {
      if (!enabledWindows.find(w => w.id === id)) {
        clearInterval(refreshTimersRef.current[id]);
        delete refreshTimersRef.current[id];
      }
    });

    refreshAll();

    return () => {
      Object.values(refreshTimersRef.current).forEach(clearInterval);
      refreshTimersRef.current = {};
    };
  }, [settings.windows, settings.defaultPosition, settings.overlapOffset, fetchBalance, refreshAll]);

  if (!settings.showInConversations) return null;

  return (
    <div className="moss-monitor-conversation">
      <WindowStack
        windows={settings.windows}
        states={windowStates}
        balances={balances}
        errors={errors}
        loadingStates={loadingStates}
        onStateChange={handleStateChange}
        onClose={handleClose}
        onRefresh={refreshOne}
        defaultPosition={settings.defaultPosition}
        overlapOffset={settings.overlapOffset}
      />
      <MinimizedBar
        windows={settings.windows}
        states={windowStates}
        balances={balances}
        errors={errors}
        loadingStates={loadingStates}
        onStateChange={handleStateChange}
        onRestore={handleRestore}
      />
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&display=swap');
      `}</style>
    </div>
  );
};

export function mountConversation(rootElement: HTMLElement, settings: PluginSettings, apiBase: string): void {
  const handleStateChange = (id: string, state: Partial<WindowState>) => {
    fetch(`${apiBase}/moss-monitor/window-states/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    }).catch(console.error);
  };

  const handleClose = (id: string) => {
    fetch(`${apiBase}/moss-monitor/windows/${id}/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: false }),
    }).catch(console.error);
  };

  const handleRefresh = (id: string) => {
    fetch(`${apiBase}/moss-monitor/windows/${id}/refresh`, {
      method: 'POST',
    }).catch(console.error);
  };

  const root = createRoot(rootElement);
  root.render(
    <MonitorApp
      settings={settings}
      onStateChange={handleStateChange}
      onClose={handleClose}
      onRefresh={handleRefresh}
    />
  );
}

export function unmountConversation(rootElement: HTMLElement): void {
  const root = createRoot(rootElement);
  root.unmount();
}

export default MonitorApp;
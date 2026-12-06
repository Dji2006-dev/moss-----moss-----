import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Rnd } from 'react-rnd';
import './client.css';
const formatCurrency = (value, currency) => {
    return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
};
const formatRelativeTime = (isoString) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1)
        return '刚刚';
    if (diffMins < 60)
        return `${diffMins}分钟前`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24)
        return `${diffHours}小时前`;
    return date.toLocaleDateString('zh-CN');
};
const BalanceCard = ({ data, error, isLoading, windowName, }) => {
    if (isLoading && !data) {
        return (_jsxs("div", { className: "balance-card loading", children: [_jsx("div", { className: "skeleton-line" }), _jsx("div", { className: "skeleton-line short" }), _jsx("div", { className: "skeleton-line short" })] }));
    }
    if (error) {
        return (_jsxs("div", { className: "balance-card error", children: [_jsx("div", { className: "error-icon", children: "\u26A0" }), _jsxs("div", { className: "error-text", children: [windowName, ": \u67E5\u8BE2\u5931\u8D25"] }), _jsx("div", { className: "error-detail", children: error.message })] }));
    }
    if (!data) {
        return (_jsx("div", { className: "balance-card empty", children: _jsxs("div", { className: "empty-text", children: [windowName, ": \u6682\u65E0\u6570\u636E"] }) }));
    }
    const usagePercent = data.total > 0 ? (data.used / data.total) * 100 : 0;
    const isLow = usagePercent >= 80;
    const isCritical = usagePercent >= 95;
    return (_jsxs("div", { className: `balance-card ${isLow ? 'low' : ''} ${isCritical ? 'critical' : ''}`, children: [_jsxs("div", { className: "balance-header", children: [_jsx("span", { className: "balance-label", children: windowName }), _jsx("span", { className: `balance-amount ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`, children: formatCurrency(data.available, data.currency) })] }), _jsxs("div", { className: "balance-progress-container", children: [_jsx("div", { className: "progress-bar", children: _jsx("div", { className: `progress-fill ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`, style: { width: `${Math.min(100, usagePercent)}%` } }) }), _jsxs("div", { className: "progress-stats", children: [_jsxs("span", { className: "used", children: [formatCurrency(data.used, data.currency), " / ", formatCurrency(data.total, data.currency)] }), _jsxs("span", { className: `usage-percent ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`, children: [usagePercent.toFixed(1), "%"] })] })] }), _jsxs("div", { className: "balance-details", children: [_jsxs("div", { className: "detail-item", children: [_jsx("span", { className: "detail-label", children: "\u603B\u989D\u5EA6" }), _jsx("span", { className: "detail-value", children: formatCurrency(data.total, data.currency) })] }), _jsxs("div", { className: "detail-item", children: [_jsx("span", { className: "detail-label", children: "\u5DF2\u4F7F\u7528" }), _jsx("span", { className: "detail-value used", children: formatCurrency(data.used, data.currency) })] }), _jsxs("div", { className: "detail-item", children: [_jsx("span", { className: "detail-label", children: "\u66F4\u65B0" }), _jsx("span", { className: "detail-value time", children: formatRelativeTime(data.lastUpdated) })] })] }), isLow && (_jsxs("div", { className: "low-balance-warning", children: [_jsx("span", { className: "warning-icon", children: "\u26A1" }), _jsx("span", { className: "warning-text", children: "\u989D\u5EA6\u4E0D\u8DB3\uFF0C\u8BF7\u53CA\u65F6\u5145\u503C" })] }))] }));
};
const MinimizedBadge = ({ window, balance, error, isLoading, onClick, isExpanded }) => {
    if (isLoading && !balance) {
        return (_jsxs("div", { className: "minimized-badge loading", onClick: onClick, children: [_jsx("span", { className: "badge-name", children: window.name }), _jsx("span", { className: "badge-value", children: "\u52A0\u8F7D\u4E2D..." })] }));
    }
    if (error) {
        return (_jsxs("div", { className: "minimized-badge error", onClick: onClick, children: [_jsx("span", { className: "badge-name", children: window.name }), _jsx("span", { className: "badge-value error", children: "\u9519\u8BEF" })] }));
    }
    if (!balance) {
        return (_jsxs("div", { className: "minimized-badge empty", onClick: onClick, children: [_jsx("span", { className: "badge-name", children: window.name }), _jsx("span", { className: "badge-value empty", children: "\u65E0\u6570\u636E" })] }));
    }
    const usagePercent = balance.total > 0 ? (balance.used / balance.total) * 100 : 0;
    const isLow = usagePercent >= 80;
    const isCritical = usagePercent >= 95;
    return (_jsxs("div", { className: `minimized-badge ${isLow ? 'low' : ''} ${isCritical ? 'critical' : ''} ${isExpanded ? 'expanded' : ''}`, onClick: onClick, children: [_jsx("span", { className: "badge-name", children: window.name }), _jsx("span", { className: `badge-value ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`, children: formatCurrency(balance.available, balance.currency) }), _jsxs("div", { className: "badge-progress", children: [_jsx("div", { className: "badge-progress-bar", children: _jsx("div", { className: `badge-progress-fill ${isLow ? 'warning' : ''} ${isCritical ? 'critical' : ''}`, style: { width: `${Math.min(100, usagePercent)}%` } }) }), _jsxs("span", { className: "badge-percent", children: [usagePercent.toFixed(0), "%"] })] }), isExpanded && (_jsxs("div", { className: "badge-expanded", children: [_jsxs("div", { className: "expanded-detail", children: [_jsx("span", { className: "expanded-label", children: "\u603B\u989D\u5EA6" }), _jsx("span", { className: "expanded-value", children: formatCurrency(balance.total, balance.currency) })] }), _jsxs("div", { className: "expanded-detail", children: [_jsx("span", { className: "expanded-label", children: "\u5DF2\u4F7F\u7528" }), _jsx("span", { className: "expanded-value used", children: formatCurrency(balance.used, balance.currency) })] }), _jsxs("div", { className: "expanded-detail", children: [_jsx("span", { className: "expanded-label", children: "\u66F4\u65B0" }), _jsx("span", { className: "expanded-value time", children: formatRelativeTime(balance.lastUpdated) })] })] }))] }));
};
const FloatingWindow = ({ window, state, balance, error, isLoading, onStateChange, onClose, onRefresh, index, total }) => {
    const [isHovered, setIsHovered] = useState(false);
    const handleDragStop = (newPosition) => {
        onStateChange(window.id, { x: newPosition.x, y: newPosition.y });
    };
    const handleResizeStop = (_, __, newSize) => {
        onStateChange(window.id, { width: newSize.width, height: newSize.height });
    };
    const baseZIndex = 1000 + index;
    return (_jsxs(Rnd, { position: { x: state.x, y: state.y }, size: { width: state.width, height: state.height }, onDragStop: handleDragStop, onResizeStop: handleResizeStop, minWidth: 280, minHeight: 140, maxWidth: 600, maxHeight: 500, bounds: "parent", className: `floating-window ${state.isMinimized ? 'minimized' : ''}`, style: {
            zIndex: state.isExpanded ? 9999 : baseZIndex,
            transform: state.isMinimized ? 'scale(0.85)' : 'none',
            opacity: state.isMinimized ? 0.7 : 1,
        }, enableUserSelectHack: false, disableDragging: state.isMinimized, onMouseEnter: () => setIsHovered(true), onMouseLeave: () => setIsHovered(false), children: [_jsxs("div", { className: "window-header", onDoubleClick: () => onStateChange(window.id, { isMinimized: !state.isMinimized }), children: [_jsxs("div", { className: "window-title", children: [_jsx("span", { className: "title-icon", children: "\u25C6" }), _jsx("span", { className: "title-text", children: window.name }), _jsx("span", { className: "title-model", children: window.model })] }), _jsxs("div", { className: "window-controls", children: [_jsx("button", { className: "control-btn refresh-btn", onClick: () => onRefresh(window.id), disabled: isLoading, title: "\u5237\u65B0", children: "\u27F3" }), _jsx("button", { className: "control-btn minimize-btn", onClick: () => onStateChange(window.id, { isMinimized: !state.isMinimized }), title: state.isMinimized ? '展开' : '最小化', children: state.isMinimized ? '□' : '—' }), _jsx("button", { className: "control-btn expand-btn", onClick: () => onStateChange(window.id, { isExpanded: !state.isExpanded }), title: state.isExpanded ? '收起' : '展开详情', children: state.isExpanded ? '⛶' : '⛶' }), _jsx("button", { className: "control-btn close-btn", onClick: () => onClose(window.id), title: "\u5173\u95ED\u7A97\u53E3\uFF08\u4E0D\u5220\u9664\u914D\u7F6E\uFF09", children: "\u2715" })] })] }), !state.isMinimized && (_jsxs("div", { className: `window-content ${state.isExpanded ? 'expanded' : ''}`, children: [_jsx(BalanceCard, { data: balance, error: error, isLoading: isLoading, windowName: window.name }), _jsxs("div", { className: "window-footer", children: [_jsx("span", { className: "footer-hint", children: "\u53CC\u51FB\u6807\u9898\u680F\u6700\u5C0F\u5316 | \u62D6\u62FD\u79FB\u52A8 | \u62D6\u62FD\u8FB9\u7F18\u7F29\u653E" }), _jsxs("span", { className: "footer-index", children: ["#", index + 1, " / ", total] })] })] }))] }));
};
const WindowStack = ({ windows, states, balances, errors, loadingStates, onStateChange, onClose, onRefresh, defaultPosition, overlapOffset }) => {
    const enabledWindows = windows.filter(w => w.isEnabled);
    const [hoveredStack, setHoveredStack] = useState(false);
    if (enabledWindows.length === 0)
        return null;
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
        return (_jsx(FloatingWindow, { window: window, state: state, balance: balances[window.id], error: errors[window.id], isLoading: loadingStates[window.id] ?? false, onStateChange: onStateChange, onClose: onClose, onRefresh: onRefresh, index: index, total: enabledWindows.length }, window.id));
    }), [enabledWindows, states, balances, errors, loadingStates, onStateChange, onClose, onRefresh, defaultPosition, overlapOffset]);
    return (_jsxs("div", { className: "window-stack", onMouseEnter: () => setHoveredStack(true), onMouseLeave: () => setHoveredStack(false), children: [_jsx("div", { className: `stack-container ${hoveredStack && enabledWindows.length > 1 ? 'expanded' : ''}`, children: windowElements }), enabledWindows.length > 1 && (_jsx("div", { className: "stack-hint", children: hoveredStack ? '鼠标移开收起' : '悬停展开所有窗口' }))] }));
};
const MinimizedBar = ({ windows, states, balances, errors, loadingStates, onStateChange, onRestore }) => {
    const enabledWindows = windows.filter(w => w.isEnabled);
    const minimizedWindows = enabledWindows.filter(w => states[w.id]?.isMinimized);
    if (minimizedWindows.length === 0)
        return null;
    return (_jsx("div", { className: "minimized-bar", children: minimizedWindows.map(window => {
            const state = states[window.id] || {};
            return (_jsx(MinimizedBadge, { window: window, balance: balances[window.id], error: errors[window.id], isLoading: loadingStates[window.id] ?? false, onClick: () => onRestore(window.id), isExpanded: state.isExpanded }, window.id));
        }) }));
};
const MonitorApp = ({ settings, onStateChange, onClose, onRefresh }) => {
    const [balances, setBalances] = useState({});
    const [errors, setErrors] = useState({});
    const [loadingStates, setLoadingStates] = useState({});
    const [windowStates, setWindowStates] = useState({});
    const refreshTimersRef = useRef({});
    const fetchBalance = useCallback(async (window) => {
        if (!window.isEnabled)
            return;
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
        }
        catch (err) {
            setErrors(prev => ({ ...prev, [window.id]: err instanceof Error ? err : new Error(String(err)) }));
        }
        finally {
            setLoadingStates(prev => ({ ...prev, [window.id]: false }));
        }
    }, []);
    const refreshAll = useCallback(() => {
        settings.windows.filter(w => w.isEnabled).forEach(fetchBalance);
    }, [settings.windows, fetchBalance]);
    const refreshOne = useCallback((id) => {
        const window = settings.windows.find(w => w.id === id);
        if (window)
            fetchBalance(window);
    }, [settings.windows, fetchBalance]);
    const handleStateChange = useCallback((id, state) => {
        setWindowStates(prev => ({
            ...prev,
            [id]: { ...prev[id], ...state },
        }));
        onStateChange(id, state);
    }, [onStateChange]);
    const handleClose = useCallback((id) => {
        handleStateChange(id, { isMinimized: true });
        onClose(id);
    }, [handleStateChange, onClose]);
    const handleRestore = useCallback((id) => {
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
    if (!settings.showInConversations)
        return null;
    return (_jsxs("div", { className: "moss-monitor-conversation", children: [_jsx(WindowStack, { windows: settings.windows, states: windowStates, balances: balances, errors: errors, loadingStates: loadingStates, onStateChange: handleStateChange, onClose: handleClose, onRefresh: refreshOne, defaultPosition: settings.defaultPosition, overlapOffset: settings.overlapOffset }), _jsx(MinimizedBar, { windows: settings.windows, states: windowStates, balances: balances, errors: errors, loadingStates: loadingStates, onStateChange: handleStateChange, onRestore: handleRestore }), _jsx("style", { jsx: true, global: true, children: `
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&display=swap');
      ` })] }));
};
export function mountConversation(rootElement, settings, apiBase) {
    const handleStateChange = (id, state) => {
        fetch(`${apiBase}/moss-monitor/window-states/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(state),
        }).catch(console.error);
    };
    const handleClose = (id) => {
        fetch(`${apiBase}/moss-monitor/windows/${id}/toggle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: false }),
        }).catch(console.error);
    };
    const handleRefresh = (id) => {
        fetch(`${apiBase}/moss-monitor/windows/${id}/refresh`, {
            method: 'POST',
        }).catch(console.error);
    };
    const root = createRoot(rootElement);
    root.render(_jsx(MonitorApp, { settings: settings, onStateChange: handleStateChange, onClose: handleClose, onRefresh: handleRefresh }));
}
export function unmountConversation(rootElement) {
    const root = createRoot(rootElement);
    root.unmount();
}
export default MonitorApp;
//# sourceMappingURL=client.js.map
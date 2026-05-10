/**
 * 通用工具 + UI 组件库
 * 由 utils.js 和 ui.js 合并而来，消除重复
 */

// ==================== Toast 提示 ====================

const MAX_TOASTS = 3;
let toastQueue = [];
let toastIdCounter = 0;

function showToast(message, type = 'info', duration = 3000) {
  // 最多同时显示 3 条
  if (toastQueue.length >= MAX_TOASTS) {
    const oldest = toastQueue.shift();
    if (oldest && oldest.el) {
      oldest.el.remove();
    }
  }

  const id = `toast-${++toastIdCounter}`;
  const toast = document.createElement('div');
  toast.id = id;
  toast.style.cssText = `
    position: fixed;
    left: 50%;
    transform: translateX(-50%);
    padding: 12px 36px 12px 24px;
    border-radius: 10px;
    background: ${getToastBackground(type)};
    color: white;
    font-size: 14px;
    z-index: 9999;
    animation: toastSlideDown 0.3s ease;
    box-shadow: 0 4px 16px rgba(0,0,0,0.2);
    max-width: 90%;
    text-align: center;
    cursor: default;
    white-space: nowrap;
  `;

  // 计算 top 位置
  const topOffset = 20;
  const gap = 10;
  let currentTop = topOffset;
  for (const t of toastQueue) {
    if (t.el && t.el.offsetParent !== null) {
      currentTop += t.el.offsetHeight + gap;
    }
  }
  toast.style.top = `${currentTop}px`;

  // 关闭按钮
  const closeBtn = document.createElement('span');
  closeBtn.innerHTML = '&#x2715;';
  closeBtn.style.cssText = `
    position: absolute;
    top: 50%;
    right: 12px;
    transform: translateY(-50%);
    font-size: 14px;
    opacity: 0.7;
    cursor: pointer;
    line-height: 1;
  `;
  closeBtn.addEventListener('click', () => removeToast(id));
  closeBtn.addEventListener('mouseenter', () => { closeBtn.style.opacity = '1'; });
  closeBtn.addEventListener('mouseleave', () => { closeBtn.style.opacity = '0.7'; });

  toast.textContent = message;
  toast.appendChild(closeBtn);

  document.body.appendChild(toast);
  const entry = { id, el: toast };
  toastQueue.push(entry);

  if (duration > 0) {
    setTimeout(() => removeToast(id), duration);
  }
}

function removeToast(id) {
  const idx = toastQueue.findIndex(t => t.id === id);
  if (idx === -1) return;
  const toast = toastQueue[idx].el;
  if (toast && toast.parentElement) {
    toast.style.animation = 'toastSlideUp 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }
  toastQueue.splice(idx, 1);
  // 重新排列剩余 toast
  repositionToasts();
}

function repositionToasts() {
  let top = 20;
  const gap = 10;
  for (const t of toastQueue) {
    if (t.el && t.el.parentElement) {
      t.el.style.top = `${top}px`;
      top += t.el.offsetHeight + gap;
    }
  }
}

function getToastBackground(type) {
  const colors = {
    success: 'rgba(76, 175, 80, 0.95)',
    error: 'rgba(244, 67, 54, 0.95)',
    warning: 'rgba(255, 152, 0, 0.95)',
    info: 'rgba(33, 150, 243, 0.95)',
  };
  return colors[type] || colors.info;
}

function showSuccess(message) { showToast(message, 'success'); }
function showError(message) { showToast(message, 'error'); }
function showWarning(message) { showToast(message, 'warning'); }

// ==================== Loading 提示 ====================

function showLoading(message = '加载中...') {
  hideLoading();

  const loading = document.createElement('div');
  loading.id = 'global-loading';
  loading.innerHTML = `
    <div style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:9998;">
      <div style="background:white;padding:30px 50px;border-radius:8px;text-align:center;box-shadow:0 4px 12px rgba(0,0,0,0.15);">
        <div style="width:40px;height:40px;margin:0 auto 15px;border:4px solid #f3f3f3;border-top:4px solid #3498db;border-radius:50%;animation:spin 1s linear infinite;"></div>
        <div style="color:#333;font-size:14px;">${message}</div>
      </div>
    </div>
  `;
  document.body.appendChild(loading);
}

function hideLoading() {
  const loading = document.getElementById('global-loading');
  if (loading) loading.remove();
}

// ==================== 确认对话框 ====================

function showConfirm(message, onConfirm, onCancel) {
  const el = document.createElement('div');
  el.id = 'global-confirm';
  const safeMessage = escapeHtml(message);
  el.innerHTML = `
    <div style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:9999;">
      <div style="background:white;padding:30px;border-radius:8px;min-width:300px;max-width:90%;box-shadow:0 4px 12px rgba(0,0,0,0.15);">
        <div style="color:#333;font-size:16px;margin-bottom:25px;text-align:center;">${safeMessage}</div>
        <div style="display:flex;gap:15px;justify-content:center;">
          <button id="confirm-cancel" style="padding:10px 30px;border:1px solid #ddd;background:white;color:#666;border-radius:4px;cursor:pointer;font-size:14px;">取消</button>
          <button id="confirm-ok" style="padding:10px 30px;border:none;background:#3498db;color:white;border-radius:4px;cursor:pointer;font-size:14px;">确认</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(el);

  document.getElementById('confirm-cancel').onclick = () => { el.remove(); if (onCancel) onCancel(); };
  document.getElementById('confirm-ok').onclick = () => { el.remove(); if (onConfirm) onConfirm(); };
}

// ==================== 表单验证 ====================

function validatePhone(phone) { return /^1[3-9]\d{9}$/.test(phone); }

function validateEmail(email) { return /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email); }

function validatePassword(password) { return password && password.length >= 6; }

function validateCode(code) { return /^\d{6}$/.test(code); }

// ==================== 格式化 ====================

function formatDateTime(date, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return '';
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}

function formatRelativeTime(date) {
  if (!date) return '';
  const now = new Date();
  const diff = now - new Date(date);
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;
  const month = 30 * day;
  const year = 365 * day;

  if (diff < minute) return '刚刚';
  if (diff < hour) return Math.floor(diff / minute) + '分钟前';
  if (diff < day) return Math.floor(diff / hour) + '小时前';
  if (diff < week) return Math.floor(diff / day) + '天前';
  if (diff < month) return Math.floor(diff / week) + '周前';
  if (diff < year) return Math.floor(diff / month) + '个月前';
  return formatDateTime(date, 'YYYY-MM-DD');
}

function formatNumber(num) {
  if (num === null || num === undefined) return '0';
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatPlayCount(count) {
  if (count === null || count === undefined) return '0';
  if (count < 10000) return String(count);
  if (count < 100000000) return (count / 10000).toFixed(1) + '万';
  return (count / 100000000).toFixed(1) + '亿';
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i];
}

function formatDuration(seconds) {
  if (!seconds) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ==================== DOM 工具 ====================

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// ==================== 函数工具 ====================

function debounce(func, wait = 300) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

function throttle(func, limit = 300) {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => { inThrottle = false; }, limit);
    }
  };
}

// ==================== 通用工具 ====================

function getUrlParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

function goToLogin() {
  window.location.href = '/pages/login.html';
}

function requireLogin() {
  if (!window.API?.isLoggedIn()) {
    goToLogin();
    return false;
  }
  return true;
}

function loadDefaultAvatar() {
  return '/assets/images/default-avatar.svg';
}

function loadDefaultCover() {
  return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIwIiBoZWlnaHQ9IjE4MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImciIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0b3AtY29sb3I9IiM2NjdlNzYiLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiM0OTUxNTciLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iMzIwIiBoZWlnaHQ9IjE4MCIgZmlsbD0idXJsKCNnKSIvPjxwb2x5Z29uIHBvaW50cz0iMTQ4LDc1IDE0OCwxMDUgMTcyLDkwIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuNSkiLz48L3N2Zz4=';
}

function navigateTo(url) { window.location.href = url; }

function scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }

function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map(item => deepClone(item));
  if (obj instanceof Object) {
    const clonedObj = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        clonedObj[key] = deepClone(obj[key]);
      }
    }
    return clonedObj;
  }
  return obj;
}

function randomString(length = 10) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// ==================== 视频卡片 ====================

function createVideoCard(video) {
  const cover = video.video_cover || loadDefaultCover();
  const title = video.video_name || '未知标题';
  const author = video.username || '未知作者';
  const playCount = formatPlayCount(video.play_count || 0);
  const duration = video.video_duration || 0;

  return `
    <div class="video-card" data-video-id="${video.id}">
      <div class="video-cover">
        <img src="${cover}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.src='${loadDefaultCover()}'">
        ${duration ? `<span class="video-duration">${formatDuration(duration)}</span>` : ''}
      </div>
      <div class="video-info">
        <h3 class="video-title">${escapeHtml(title)}</h3>
        <div class="video-meta">
          <span class="video-author">
            <img src="${loadDefaultAvatar()}" class="author-avatar" alt="">
            ${escapeHtml(author)}
          </span>
          <span class="video-views">${playCount}次播放</span>
        </div>
      </div>
    </div>
  `;
}

// ==================== 暗色主题 ====================

function initTheme() {
  const saved = localStorage.getItem('video_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('video_theme', next);
  const icon = document.querySelector('.theme-toggle .theme-icon');
  if (icon) icon.textContent = next === 'dark' ? '☀️' : '🌙';
}

// ==================== 页面通用初始化 ====================

function initThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  // 同步图标
  const current = document.documentElement.getAttribute('data-theme');
  const icon = btn.querySelector('.theme-icon');
  if (icon) icon.textContent = current === 'dark' ? '☀️' : '🌙';
  btn.addEventListener('click', () => {
    toggleTheme();
    // 更新图标（toggleTheme 内部已处理，但保险起见再同步一次）
    const next = document.documentElement.getAttribute('data-theme');
    const ic = btn.querySelector('.theme-icon');
    if (ic) ic.textContent = next === 'dark' ? '☀️' : '🌙';
  });
}

function initLogoutBtn() {
  const btn = document.getElementById('logout-btn');
  if (!btn) return;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    window.API.logout();
  });
}

function showAdminLinkIfAdmin() {
  const link = document.getElementById('admin-link');
  if (!link) return;
  const userInfo = window.API.getUserInfo();
  if (userInfo && (userInfo.role === 'admin' || userInfo.role === 'super_admin')) {
    link.style.display = '';
  }
}

// ==================== 注入全局样式（一次性） ====================

(function injectStyles() {
  if (document.getElementById('common-styles')) return;
  const style = document.createElement('style');
  style.id = 'common-styles';
  style.textContent = `
    @keyframes toastSlideDown {
      from { transform: translateX(-50%) translateY(-100px); opacity: 0; }
      to { transform: translateX(-50%) translateY(0); opacity: 1; }
    }
    @keyframes toastSlideUp {
      from { transform: translateX(-50%) translateY(0); opacity: 1; }
      to { transform: translateX(-50%) translateY(-100px); opacity: 0; }
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    .theme-toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: var(--radius-md, 8px);
      background: transparent;
      border: none;
      cursor: pointer;
      font-size: 18px;
      transition: background 0.2s;
    }
    .theme-toggle:hover {
      background: var(--bg-secondary, #f5f5f5);
    }
    [data-theme="dark"] {
      --text-primary: #e0e0e0;
      --text-secondary: #b0b0b0;
      --text-muted: #808080;
      --border-color: #333333;
      --bg-primary: #1a1a1a;
      --bg-secondary: #242424;
      --bg-hover: #2a2a2a;
      --shadow-sm: 0 1px 2px rgba(0,0,0,0.3);
      --shadow-md: 0 4px 12px rgba(0,0,0,0.4);
      --shadow-lg: 0 8px 24px rgba(0,0,0,0.5);
    }
    [data-theme="dark"] .header {
      box-shadow: 0 1px 2px rgba(0,0,0,0.3);
    }
    [data-theme="dark"] .search-bar input {
      background: var(--bg-secondary);
      color: var(--text-primary);
      border-color: var(--border-color);
    }
    [data-theme="dark"] .dropdown {
      background: var(--bg-primary);
    }
    [data-theme="dark"] .dropdown a {
      color: var(--text-primary);
    }
    [data-theme="dark"] .dropdown a:hover {
      background: var(--bg-secondary);
    }
    [data-theme="dark"] .card,
    [data-theme="dark"] .confirm-box {
      background: var(--bg-primary);
      color: var(--text-primary);
    }
  `;
  document.head.appendChild(style);
})();

// ==================== 导出 ====================

window.Common = {
  showToast,
  showSuccess,
  showError,
  showWarning,
  showLoading,
  hideLoading,
  showConfirm,
  validatePhone,
  validateEmail,
  validatePassword,
  validateCode,
  formatDateTime,
  formatRelativeTime,
  formatNumber,
  formatPlayCount,
  formatFileSize,
  formatDuration,
  escapeHtml,
  debounce,
  throttle,
  getUrlParam,
  goToLogin,
  requireLogin,
  loadDefaultAvatar,
  loadDefaultCover,
  createVideoCard,
  navigateTo,
  scrollToTop,
  deepClone,
  randomString,
  initTheme,
  toggleTheme,
  initThemeToggle,
  initLogoutBtn,
  showAdminLinkIfAdmin,
};

/**
 * 通知系统共享模块
 * 提供通知按钮初始化、未读数加载、通知面板渲染等功能
 */

import '/lib/api.js';
import '/lib/common.js';

let pollingTimer = null;
const POLLING_INTERVAL = 30000; // 30秒轮询一次

function getNotificationIcon(type) {
  const icons = { system: '📢', follow: '👤', video: '🎬' };
  return icons[type] || '🔔';
}

async function loadUnreadNotificationCount() {
  try {
    const result = await API.getUnreadNotificationCount();
    const count = result.data?.unread_count || 0;
    const badge = document.getElementById('notification-badge');
    if (count > 0) {
      badge.style.display = 'inline-block';
      badge.textContent = count > 99 ? '99+' : count;
    } else {
      badge.style.display = 'none';
    }
  } catch {
    // 后端未连接，忽略
  }
}

async function loadNotifications() {
  const container = document.getElementById('notification-list');
  try {
    const result = await API.getNotifications({ page: 1, size: 10 });
    const notifications = result.data || [];
    if (notifications.length === 0) {
      container.innerHTML = '<div class="empty-notification">暂无通知</div>';
      return;
    }
    renderNotifications(notifications);
  } catch {
    container.innerHTML = '<div class="empty-notification">暂无通知</div>';
  }
}

function renderNotifications(notifications) {
  const container = document.getElementById('notification-list');
  const html = notifications.map(n => `
    <div class="notification-item ${n.is_read ? '' : 'unread'}" data-id="${n.id}" data-video-id="${n.video_id || ''}" data-user-id="${n.user_id || ''}">
      <div class="notification-icon">${getNotificationIcon(n.type)}</div>
      <div class="notification-content">
        <div class="notification-title">${Common.escapeHtml(n.title)}</div>
        <div class="notification-text">${Common.escapeHtml(n.content)}</div>
        <div class="notification-time">${Common.formatRelativeTime(n.create_time)}</div>
      </div>
    </div>
  `).join('');
  container.innerHTML = html;

  container.querySelectorAll('.notification-item.unread').forEach((item) => {
    const id = item.dataset.id;
    item.addEventListener('click', async function () {
      if (id) {
        try { await API.markNotificationRead(id); } catch {}
        this.classList.add('read');
        this.classList.remove('unread');
        loadUnreadNotificationCount();
        // 跳转逻辑
        const videoId = this.dataset.videoId;
        const userId = this.dataset.userId;
        if (videoId) {
          window.location.href = `/pages/video-play.html?id=${videoId}`;
        } else if (userId) {
          window.location.href = `/pages/user-center.html?user_id=${userId}`;
        }
      }
    });
  });

  const markAllBtn = document.getElementById('mark-all-read');
  if (markAllBtn) {
    markAllBtn.addEventListener('click', async function () {
      try {
        await API.markAllNotificationsRead();
        loadUnreadNotificationCount();
        loadNotifications();
        Common.showSuccess('已全部标记为已读');
      } catch (error) { Common.showError(error.message || '操作失败'); }
    });
  }
}

function toggleNotificationDropdown() {
  // 通知按钮现在是一个链接，点击会跳转到通知页面，不需要下拉面板
}

function initNotifications() {
  const btn = document.getElementById('notification-btn');
  if (!btn || !API.isLoggedIn()) return;

  btn.style.display = 'flex';
  loadUnreadNotificationCount();
  startPolling();
}

function startPolling() {
  if (pollingTimer) return;
  pollingTimer = setInterval(() => {
    if (API.isLoggedIn()) {
      loadUnreadNotificationCount();
    }
  }, POLLING_INTERVAL);
}

function stopPolling() {
  if (pollingTimer) {
    clearInterval(pollingTimer);
    pollingTimer = null;
  }
}

window.NotificationSystem = {
  initNotifications,
  loadNotifications,
  loadUnreadNotificationCount,
  toggleNotificationDropdown,
  startPolling,
  stopPolling,
};

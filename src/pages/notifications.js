import '/lib/api.js';
import '/lib/common.js';
import '/lib/notifications.js';

let currentTab = 'all';
let currentPage = 1;
const pageSize = 20;

document.addEventListener('DOMContentLoaded', function () {
  Common.initTheme();

  if (!API.isLoggedIn()) { Common.goToLogin(); return; }

  Common.initThemeToggle();
  Common.initLogoutBtn();
  Common.showAdminLinkIfAdmin();

  // 当前页就是通知页，隐藏通知铃铛按钮
  const notifBtn = document.getElementById('notification-btn');
  if (notifBtn) notifBtn.style.display = 'none';

  initTabs();
  initActions();
  loadNotifications();
  // 复用共享模块的轮询更新未读数
  NotificationSystem.startPolling();
});

function initTabs() {
  document.querySelectorAll('.notification-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.notification-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentTab = this.dataset.tab;
      currentPage = 1;
      loadNotifications();
    });
  });
}

function initActions() {
  const markAllBtn = document.getElementById('mark-all-read-btn');
  if (markAllBtn) {
    markAllBtn.addEventListener('click', async function () {
      try {
        await API.markAllNotificationsRead();
        loadNotifications();
        Common.showSuccess('已全部标记为已读');
      } catch (error) { Common.showError(error.message || '操作失败'); }
    });
  }

  const refreshBtn = document.getElementById('refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => loadNotifications());
  }
}

function getFilterParams() {
  const params = { page: currentPage, size: pageSize };
  if (currentTab === 'unread') params.is_read = false;
  else if (currentTab !== 'all') params.type = currentTab;
  return params;
}

async function loadNotifications() {
  const container = document.getElementById('notification-list');
  const scrollTop = window.scrollY;

  try {
    const params = getFilterParams();
    const result = await API.getNotifications(params);
    const notifications = result.data || [];
    const total = result.total || 0;

    if (notifications.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无通知</div></div>';
      document.getElementById('notification-pagination').innerHTML = '';
      return;
    }

    renderNotifications(notifications);
    renderPagination(total);
  } catch (error) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">加载失败</div></div>';
  }
  // 数据加载完成后恢复滚动位置
  window.scrollTo(0, scrollTop);
}

function renderNotifications(notifications) {
  const container = document.getElementById('notification-list');
  const html = notifications.map(n => `
    <div class="notification-item ${n.is_read ? '' : 'unread'}" data-id="${n.id}" data-video-id="${n.video_id || ''}" data-user-id="${n.user_id || ''}">
      <div class="notification-icon">${getNotificationIcon(n.type)}</div>
      <div class="notification-content">
        <div class="notification-title">${Common.escapeHtml(n.title || '通知')}</div>
        <div class="notification-text">${Common.escapeHtml(n.content || '')}</div>
        <div class="notification-time">${Common.formatRelativeTime(n.create_time)}</div>
      </div>
    </div>
  `).join('');
  container.innerHTML = html;

  container.querySelectorAll('.notification-item').forEach((item, idx) => {
    const n = notifications[idx];
    item.addEventListener('click', async function () {
      const id = n.id;
      if (!this.classList.contains('read')) {
        try { await API.markNotificationRead(id); } catch {}
        this.classList.add('read');
        this.classList.remove('unread');
      }
      // 有 video_id 则跳转视频播放页，有 user_id 则跳转用户主页
      if (n.video_id) {
        window.location.href = `/pages/video-play.html?id=${n.video_id}`;
      } else if (n.user_id) {
        window.location.href = `/pages/user-center.html?user_id=${n.user_id}`;
      } else {
        loadNotifications();
      }
    });
  });
}

function getNotificationIcon(type) {
  const icons = { system: '📢', follow: '👤', video: '🎬' };
  return icons[type] || '🔔';
}

function renderPagination(total) {
  const container = document.getElementById('notification-pagination');
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) { container.innerHTML = ''; return; }

  let html = '<div class="pagination">';
  if (currentPage > 1) html += `<button data-page="${currentPage - 1}" class="page-btn">上一页</button>`;
  for (let i = 1; i <= totalPages; i++) {
    if (totalPages > 7 && Math.abs(i - currentPage) > 2 && i !== 1 && i !== totalPages) {
      if (i === currentPage - 3 || i === currentPage + 3) html += '<span class="page-ellipsis">...</span>';
      continue;
    }
    html += `<button data-page="${i}" class="page-btn ${i === currentPage ? 'active' : ''}">${i}</button>`;
  }
  if (currentPage < totalPages) html += `<button data-page="${currentPage + 1}" class="page-btn">下一页</button>`;
  html += `<span class="page-info">共 ${total} 条</span>`;
  html += '</div>';

  container.innerHTML = html;

  container.querySelectorAll('.page-btn').forEach(btn => {
    btn.addEventListener('click', function () {
      const page = parseInt(this.dataset.page);
      if (page) { currentPage = page; loadNotifications(); }
    });
  });
}

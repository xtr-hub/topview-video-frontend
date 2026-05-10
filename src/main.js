import './lib/api.js';
import './lib/common.js';
import './style.css';
import './styles/home.css';

let currentPage = 1;
const pageSize = 12;
let currentSort = sessionStorage.getItem('video_sort') || 'latest';
let isLoading = false;
let hasMore = true;

document.addEventListener('DOMContentLoaded', function () {
  Common.initTheme();
  updateLoginStatus();
  loadLatestUserInfo();
  initHeader();
  initSort();
  initNotifications();
  showSkeleton();
  loadVideoList();
});

async function loadLatestUserInfo() {
  if (!API.isLoggedIn()) return;
  try {
    const result = await API.getUserInfoAPI();
    const info = result.data || {};
    API.saveUserInfo(info);
    updateAvatar(info.image);
    if (info.role === 1) {
      const adminLink = document.getElementById('admin-link');
      if (adminLink) adminLink.style.display = 'block';
    }
  } catch {
    // 后端未连接，忽略
  }
}

function updateAvatar(imageUrl) {
  if (!imageUrl) return;
  const avatar = document.getElementById('user-avatar');
  if (avatar) {
    avatar.src = imageUrl;
    avatar.onerror = () => { avatar.src = '/assets/images/default-avatar.svg'; };
  }
}

function showSkeleton() {
  const container = document.getElementById('video-list');
  const html = Array(8).fill('').map(() => `
    <div class="skeleton-card">
      <div class="skeleton-cover"></div>
      <div class="skeleton-info">
        <div class="skeleton-title"></div>
        <div class="skeleton-meta"></div>
      </div>
    </div>
  `).join('');
  container.innerHTML = html;
}

function initHeader() {
  const uploadBtn = document.getElementById('upload-btn');
  if (uploadBtn) {
    uploadBtn.addEventListener('click', function () {
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      window.location.href = '/pages/video-upload.html';
    });
  }

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', function (e) {
      e.preventDefault();
      API.logout();
    });
  }

  const searchBtn = document.getElementById('search-btn');
  const searchInput = document.getElementById('search-input');
  if (searchBtn && searchInput) {
    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', function (e) {
      if (e.key === 'Enter') performSearch();
    });
  }

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () { Common.toggleTheme(); });
  }
}

function updateLoginStatus() {
  const loggedInMenu = document.getElementById('user-menu');
  const authButtons = document.getElementById('auth-buttons');

  if (API.isLoggedIn()) {
    if (loggedInMenu) loggedInMenu.style.display = 'flex';
    if (authButtons) authButtons.style.display = 'none';
    const user = API.getUserInfo();
    if (user) {
      if (user.image) updateAvatar(user.image);
      if (user.role === 1) {
        const adminLink = document.getElementById('admin-link');
        if (adminLink) adminLink.style.display = 'block';
      }
    }
  } else {
    if (loggedInMenu) loggedInMenu.style.display = 'none';
    if (authButtons) authButtons.style.display = 'flex';
  }

  const loginBtn = document.getElementById('login-btn');
  if (loginBtn) {
    loginBtn.addEventListener('click', function () {
      window.location.href = '/pages/login.html';
    });
  }

  const registerBtn = document.getElementById('register-btn');
  if (registerBtn) {
    registerBtn.addEventListener('click', function () {
      window.location.href = '/pages/login.html';
    });
  }
}

async function performSearch() {
  const keyword = document.getElementById('search-input').value.trim();
  if (!keyword) { Common.showWarning('请输入搜索关键词'); return; }

  try {
    const result = await API.searchVideo(keyword);
    const videos = result.data || [];
    if (videos.length === 0) { Common.showWarning('未找到相关视频'); return; }
    document.getElementById('video-list').innerHTML = '';
    renderVideos(videos);
  } catch (error) {
    const errorMsg = error.message || '搜索失败';
    Common.showError(errorMsg);
  }
}

function initSort() {
  // 恢复上次排序按钮选中状态
  document.querySelectorAll('.sort-btn').forEach(btn => {
    if (btn.dataset.sort === currentSort) btn.classList.add('active');
    else btn.classList.remove('active');
  });

  document.querySelectorAll('.sort-btn').forEach(btn => {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentSort = this.dataset.sort;
      sessionStorage.setItem('video_sort', currentSort);
      resetAndLoad();
    });
  });
}

function resetAndLoad() {
  currentPage = 1;
  hasMore = true;
  document.getElementById('video-list').innerHTML = '';
  document.getElementById('load-more').classList.remove('no-more');
  loadVideoList();
}

async function loadVideoList() {
  if (isLoading || !hasMore) return;
  isLoading = true;
  const loadMoreBtn = document.getElementById('load-more-btn');
  if (loadMoreBtn) loadMoreBtn.disabled = true;

  try {
    const params = { page: currentPage, size: pageSize, sort: currentSort };

    const result = await API.getVideoList(params);
    const videos = result.data || [];

    hideSystemNotice();

    if (videos.length === 0) {
      hasMore = false;
      if (currentPage === 1) {
        document.getElementById('video-list').innerHTML = '';
        showEmptyState();
      }
    } else {
      // 首次加载清除骨架屏
      if (currentPage === 1) document.getElementById('video-list').innerHTML = '';
      renderVideos(videos);
      currentPage++;
    }
    if (!hasMore) document.getElementById('load-more').classList.add('no-more');
  } catch (error) {
    showSystemNotice();
    Common.showError(error.message || '加载失败');
    if (currentPage === 1) showEmptyState();
    hasMore = false;
  } finally {
    isLoading = false;
    if (loadMoreBtn) loadMoreBtn.disabled = false;
  }
}

function renderVideos(videos) {
  const container = document.getElementById('video-list');
  container.insertAdjacentHTML('beforeend', videos.map(v => Common.createVideoCard(v)).join(''));

  container.querySelectorAll('.video-card').forEach(card => {
    card.addEventListener('click', function (e) {
      e.stopPropagation();
      const videoId = this.dataset.videoId;
      if (videoId) {
        window.location.href = `/pages/video-play.html?id=${videoId}`;
      }
    });
  });
}

function showEmptyState() {
  document.getElementById('video-list').innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">🎬</div>
      <div class="empty-state-text">暂无视频</div>
      <div class="empty-state-subtext">成为第一个上传视频的人吧！</div>
    </div>`;
}

function showSystemNotice() {
  const notice = document.getElementById('system-notice');
  if (notice) notice.style.display = 'flex';
}

function hideSystemNotice() {
  const notice = document.getElementById('system-notice');
  if (notice) notice.style.display = 'none';
}

const loadMoreBtn = document.getElementById('load-more-btn');
if (loadMoreBtn) loadMoreBtn.addEventListener('click', loadVideoList);

// ==================== 通知功能 ====================

function initNotifications() {
  const btn = document.getElementById('notification-btn');
  if (!btn || !API.isLoggedIn()) return;

  btn.style.display = 'flex';
  btn.addEventListener('click', toggleNotificationDropdown);
  loadUnreadNotificationCount();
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

function toggleNotificationDropdown() {
  let dropdown = document.getElementById('notification-dropdown');
  if (!dropdown) {
    dropdown = document.createElement('div');
    dropdown.id = 'notification-dropdown';
    dropdown.innerHTML = `
      <div class="notification-header">
        <h4>通知</h4>
        <button id="mark-all-read" class="mark-all-read">全部已读</button>
      </div>
      <div class="notification-list" id="notification-list"></div>
    `;
    document.body.appendChild(dropdown);
  }
  if (dropdown.style.display === 'none') {
    dropdown.style.display = 'block';
    loadNotifications();
  } else {
    dropdown.style.display = 'none';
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
    <div class="notification-item ${n.is_read ? '' : 'unread'}" data-id="${n.id}">
      <div class="notification-icon">${getNotificationIcon(n.type)}</div>
      <div class="notification-content">
        <div class="notification-title">${Common.escapeHtml(n.title)}</div>
        <div class="notification-text">${Common.escapeHtml(n.content)}</div>
        <div class="notification-time">${Common.formatRelativeTime(n.create_time)}</div>
      </div>
    </div>
  `).join('');
  container.innerHTML = html;

  container.querySelectorAll('.notification-item.unread').forEach(item => {
    item.addEventListener('click', async function () {
      const id = this.dataset.id;
      if (id) {
        try { await API.markNotificationRead(id); } catch {}
        this.classList.add('read');
        this.classList.remove('unread');
        loadUnreadNotificationCount();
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

function getNotificationIcon(type) {
  const icons = { system: '📢', follow: '👤', video: '🎬' };
  return icons[type] || '🔔';
}

document.addEventListener('click', function (e) {
  const dropdown = document.getElementById('notification-dropdown');
  const btn = document.getElementById('notification-btn');
  if (dropdown && dropdown.style.display === 'block' && btn && !btn.contains(e.target) && !dropdown.contains(e.target)) {
    dropdown.style.display = 'none';
  }
});

// ==================== 回到顶部 ====================

(function initBackToTop() {
  const btn = document.createElement('button');
  btn.className = 'back-to-top';
  btn.innerHTML = '&#x2191;';
  btn.title = '回到顶部';
  document.body.appendChild(btn);

  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 600);
  }, { passive: true });

  btn.addEventListener('click', Common.scrollToTop);
})();

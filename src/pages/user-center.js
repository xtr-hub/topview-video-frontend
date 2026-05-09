import '/lib/api.js';
import '/lib/common.js';

document.addEventListener('DOMContentLoaded', function () {
  Common.initTheme();

  if (!API.isLoggedIn()) { Common.goToLogin(); return; }

  // 管理员显示管理后台入口
  const user = API.getUserInfo();
  if (user && user.role === 1) {
    const adminLink = document.getElementById('admin-link');
    if (adminLink) adminLink.style.display = 'block';
  }

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.addEventListener('click', () => Common.toggleTheme());

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => { e.preventDefault(); API.logout(); });
  }

  initNotifications();
  loadUserInfo();
  initTabs();
  initSettingsForm();
  initChangeAvatar();
});

async function loadUserInfo() {
  try {
    const result = await API.getUserInfoAPI();
    const info = result.data || {};
    renderUserInfo(info);
    API.saveUserInfo(info);
  } catch {
    const info = API.getUserInfo() || {};
    renderUserInfo(info);
  }
}

async function loadMyVideos() {
  const container = document.getElementById('my-video-list');
  container.innerHTML = '<div class="loading-state">加载中...</div>';
  try {
    const result = await API.getMyVideos({ page: 1, size: 10 });
    const videos = result.data || [];
    if (videos.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无视频</div></div>';
      return;
    }
    renderVideoList(container, videos);
  } catch (error) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">加载失败</div></div>';
    Common.showError(error.message || '加载失败');
  }
}

async function loadFavorites() {
  const container = document.getElementById('favorite-list');
  container.innerHTML = '<div class="loading-state">加载中...</div>';
  try {
    const result = await API.getMyFavorites({ page: 1, size: 10 });
    const videos = result.data || [];
    if (videos.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无收藏</div></div>';
      return;
    }
    renderVideoList(container, videos);
  } catch (error) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">加载失败</div></div>';
    Common.showError(error.message || '加载失败');
  }
}

async function loadHistory() {
  const container = document.getElementById('history-list');
  container.innerHTML = '<div class="loading-state">加载中...</div>';
  try {
    const result = await API.getWatchHistory({ page: 1, size: 20 });
    const videos = result.data || [];
    if (videos.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无观看历史</div></div>';
      return;
    }
    renderVideoList(container, videos);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">加载失败</div></div>';
  }
}

function renderUserInfo(userInfo) {
  document.getElementById('profile-username').textContent = userInfo.username || '未设置用户名';
  document.getElementById('profile-phone').textContent = userInfo.phone || '未绑定手机号';
  document.getElementById('profile-role').textContent = userInfo.role === 1 ? '管理员' : '普通用户';
  document.getElementById('setting-username').value = userInfo.username || '';
  document.getElementById('setting-phone').value = userInfo.phone || '';

  const avatarSrc = userInfo.image || Common.loadDefaultAvatar();
  const profileAvatar = document.getElementById('profile-avatar');
  if (profileAvatar) { profileAvatar.src = avatarSrc; profileAvatar.onerror = () => { this.src = Common.loadDefaultAvatar(); }; }
  const userAvatar = document.getElementById('user-avatar');
  if (userAvatar) { userAvatar.src = avatarSrc; userAvatar.onerror = () => { this.src = Common.loadDefaultAvatar(); }; }
}

function initTabs() {
  const tabBtns = document.querySelectorAll('.user-tabs .tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  const savedTab = sessionStorage.getItem('user_tab') || 'my-videos';

  tabBtns.forEach(btn => {
    if (btn.dataset.tab === savedTab) btn.classList.add('active');
    else btn.classList.remove('active');
  });
  tabContents.forEach(content => {
    content.classList.remove('active');
    if (content.id === savedTab) content.classList.add('active');
  });
  loadTabContent(savedTab);

  tabBtns.forEach(btn => {
    btn.addEventListener('click', function () {
      const tab = this.dataset.tab;
      sessionStorage.setItem('user_tab', tab);
      tabBtns.forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      tabContents.forEach(content => {
        content.classList.remove('active');
        if (content.id === tab) content.classList.add('active');
      });
      loadTabContent(tab);
    });
  });
}

function loadTabContent(tab) {
  switch (tab) {
    case 'my-videos': loadMyVideos(); break;
    case 'favorites': loadFavorites(); break;
    case 'following': loadFollowing(); break;
    case 'followers': loadFollowers(); break;
    case 'history': loadHistory(); break;
  }
}

function renderVideoList(container, videos) {
  const html = videos.map(video => {
    const cover = video.video_cover || Common.loadDefaultCover();
    const safeCover = cover.toLowerCase().endsWith('.heic') ? Common.loadDefaultCover() : cover;
    return `
    <div class="user-video-item" data-video-id="${video.id}">
      <img src="${safeCover}" alt="${Common.escapeHtml(video.video_name || '')}" class="user-video-cover" onerror="this.src='${Common.loadDefaultCover()}'">
      <div class="user-video-info">
        <h4 class="user-video-title">${Common.escapeHtml(video.video_name || '未知标题')}</h4>
        <div class="user-video-meta">
          <span>${Common.formatDateTime(video.create_time)}</span>
          <span>${Common.formatPlayCount(video.play_count || 0)}次播放</span>
          <span>${video.liked_count || 0}次点赞</span>
        </div>
        <div class="user-video-actions">
          <button data-action="edit" data-id="${video.id}">编辑</button>
          <button class="delete" data-action="delete" data-id="${video.id}">删除</button>
        </div>
      </div>
    </div>
  `;
  }).join('');

  container.innerHTML = html;

  container.querySelectorAll('.user-video-item').forEach(item => {
    item.addEventListener('click', function (e) {
      if (e.target.tagName !== 'BUTTON') {
        const videoId = this.dataset.videoId;
        if (videoId) {
          window.location.href = `/pages/video-play.html?id=${videoId}`;
        }
      }
    });
  });

  container.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    e.stopPropagation();
    const action = btn.dataset.action;
    const videoId = btn.dataset.id;
    if (action === 'delete') deleteVideo(videoId);
    if (action === 'edit') editVideo(videoId);
  });
}

function editVideo(videoId) {
  Common.showWarning('编辑功能开发中...');
}

async function deleteVideo(videoId) {
  Common.showConfirm('确定要删除这个视频吗？', async () => {
    try {
      await API.deleteVideo(videoId);
      Common.showSuccess('删除成功');
      loadMyVideos();
    } catch (error) {
      Common.showError(error.message || '删除失败');
    }
  });
}

function initSettingsForm() {
  const form = document.getElementById('settings-form');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const username = document.getElementById('setting-username').value.trim();
    const newPassword = document.getElementById('setting-new-password').value;
    if (newPassword && !Common.validatePassword(newPassword)) {
      Common.showError('密码至少需要 6 位');
      return;
    }
    const submitBtn = form.querySelector('.btn-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = '保存中...';
    try {
      const data = {};
      if (username) data.username = username;
      if (newPassword) data.newPassword = newPassword;
      if (Object.keys(data).length > 0) {
        await API.updateUserInfo(data);
        Common.showSuccess('保存成功');
        document.getElementById('setting-new-password').value = '';
        document.getElementById('setting-confirm-password').value = '';
      }
    } catch (error) {
      Common.showError(error.message || '保存失败');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '保存修改';
    }
  });
}

// ==================== 更换头像 ====================

function initChangeAvatar() {
  const btn = document.getElementById('change-avatar');
  if (!btn) return;

  btn.addEventListener('click', function () {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/gif,image/webp';
    input.onchange = async function () {
      const file = input.files[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        Common.showError('图片大小不能超过 5MB');
        return;
      }
      try {
        Common.showLoading('上传中...');
        const formData = new FormData();
        formData.append('avatar', file);
        const result = await API.request('/api/user/avatar', { method: 'POST', body: formData, needAuth: true });
        const imageUrl = result.data?.image || result.data?.url || '';
        if (imageUrl) {
          const profileAvatar = document.getElementById('profile-avatar');
          if (profileAvatar) profileAvatar.src = imageUrl;
          const userAvatar = document.getElementById('user-avatar');
          if (userAvatar) userAvatar.src = imageUrl;
          Common.showSuccess('头像更换成功');
        } else {
          Common.showError('上传成功但未返回头像地址');
        }
      } catch (error) {
        Common.showError(error.message || '上传失败');
      } finally {
        Common.hideLoading();
      }
    };
    input.click();
  });
}

// ==================== 关注/粉丝 ====================

async function loadFollowing() {
  const container = document.getElementById('following-list');
  try {
    const result = await API.getFollowingList({ page: 1, size: 20 });
    const users = result.data || [];
    if (users.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无关注</div></div>';
      return;
    }
    renderUserList(container, users, 'unfollow');
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">加载失败</div></div>';
  }
}

async function loadFollowers() {
  const container = document.getElementById('followers-list');
  try {
    const result = await API.getFollowersList({ page: 1, size: 20 });
    const users = result.data || [];
    if (users.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无粉丝</div></div>';
      return;
    }
    renderUserList(container, users, 'follow');
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">加载失败</div></div>';
  }
}

function renderUserList(container, users, action) {
  const html = users.map(user => `
    <div class="user-item" data-user-id="${user.id}">
      <img src="${user.image || Common.loadDefaultAvatar()}" alt="" class="user-item-avatar" onerror="this.src='${Common.loadDefaultAvatar()}'">
      <div class="user-item-info">
        <h4 class="user-item-name">${Common.escapeHtml(user.username)}</h4>
        <div class="user-item-meta">
          <span>${user.follower_count || 0} 粉丝</span>
          <span>${user.video_count || 0} 视频</span>
        </div>
      </div>
      <div class="user-item-actions">
        <button class="follow-action-btn" data-action="${action}" data-user-id="${user.id}">
          ${action === 'unfollow' ? '已关注' : '+ 关注'}
        </button>
      </div>
    </div>
  `).join('');
  container.innerHTML = html;

  container.querySelectorAll('.follow-action-btn').forEach(btn => {
    btn.addEventListener('click', async function (e) {
      e.stopPropagation();
      const userId = this.dataset.userId;
      const btnAction = this.dataset.action;
      try {
        if (btnAction === 'unfollow') {
          await API.unfollowUser(userId);
          this.textContent = '+ 关注';
          this.dataset.action = 'follow';
          Common.showSuccess('已取消关注');
        } else {
          await API.followUser(userId);
          this.textContent = '已关注';
          this.dataset.action = 'unfollow';
          Common.showSuccess('关注成功');
        }
      } catch (error) { Common.showError(error.message || '操作失败'); }
    });
  });
}

// ==================== 通知功能 ====================

function initNotifications() {
  const btn = document.getElementById('notification-btn');
  if (!btn) return;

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
  const dropdown = document.getElementById('notification-dropdown');
  const display = dropdown.style.display;
  if (display === 'none' || display === '') {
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

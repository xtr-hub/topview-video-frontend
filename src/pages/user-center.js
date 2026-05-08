import '/lib/api.js';
import '/lib/common.js';

document.addEventListener('DOMContentLoaded', function () {
  Common.initTheme();

  if (!API.isLoggedIn()) { Common.goToLogin(); return; }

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
  initEditVideoModal();
});

async function loadUserInfo() {
  try {
    const result = await API.getUserInfoAPI();
    const info = result.data || {};
    renderUserInfo(info);
    API.saveUserInfo(info);
    if (info.role === 1) {
      const adminLink = document.getElementById('admin-link');
      if (adminLink) adminLink.style.display = 'inline-block';
    }
  } catch {
    const info = API.getUserInfo() || {};
    renderUserInfo(info);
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
  if (profileAvatar) profileAvatar.src = avatarSrc;
  const userAvatar = document.getElementById('user-avatar');
  if (userAvatar) userAvatar.src = avatarSrc;
}

function initTabs() {
  const tabBtns = document.querySelectorAll('.user-tabs .tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', function () {
      const tab = this.dataset.tab;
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
    case 'coupons': loadMyCoupons(); break;
  }
}

async function loadMyVideos() {
  const container = document.getElementById('my-video-list');
  try {
    const result = await API.getMyVideos({ page: 1, size: 10 });
    const videos = result.data || [];
    if (videos.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无视频</div></div>';
      return;
    }
    renderVideoList(container, videos);
  } catch (error) {
    Common.showError(error.message || '加载失败');
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无视频</div></div>';
  }
}

async function loadFavorites() {
  const container = document.getElementById('favorite-list');
  try {
    const result = await API.getMyFavorites({ page: 1, size: 10 });
    const videos = result.data || [];
    if (videos.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无收藏</div></div>';
      return;
    }
    renderVideoList(container, videos);
  } catch (error) {
    Common.showError(error.message || '加载失败');
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无收藏</div></div>';
  }
}

async function loadHistory() {
  const container = document.getElementById('history-list');
  try {
    const result = await API.getWatchHistory({ page: 1, size: 20 });
    const videos = result.data || [];
    if (videos.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无观看历史</div></div>';
      return;
    }
    renderVideoList(container, videos);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无观看历史</div></div>';
  }
}

async function loadMyCoupons() {
  const container = document.getElementById('my-coupon-list');
  try {
    const result = await API.getMyCoupons({ page: 1, size: 20 });
    const coupons = result.data || [];
    if (coupons.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无优惠券</div></div>';
      return;
    }
    renderCoupons(container, coupons);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无优惠券</div></div>';
  }
}

function renderCoupons(container, coupons) {
  const html = coupons.map(c => {
    const discountText = c.discount_type === 'percent'
      ? `${Common.escapeHtml(c.discount)}折`
      : `¥${Common.escapeHtml(c.discount)}`;
    const statusText = c.is_used ? '已使用' : (c.is_expired ? '已过期' : '可使用');
    const statusClass = c.is_used ? 'used' : (c.is_expired ? 'expired' : 'available');
    return `
      <div class="coupon-card ${statusClass}">
        <div class="coupon-amount">${discountText}</div>
        <div class="coupon-info">
          <div class="coupon-name">${Common.escapeHtml(c.name)}</div>
          <div class="coupon-condition">满¥${Common.escapeHtml(c.min_amount)}可用</div>
          <div class="coupon-expire">有效期至 ${Common.formatDateTime(c.expire_time, 'YYYY-MM-DD')}</div>
        </div>
        <div class="coupon-status">${statusText}</div>
      </div>
    `;
  }).join('');
  container.innerHTML = html;
}

function renderVideoList(container, videos) {
  const html = videos.map(video => `
    <div class="user-video-item" data-video-id="${video.id}">
      <img src="${video.video_cover || Common.loadDefaultCover()}" alt="${Common.escapeHtml(video.video_name || '')}" class="user-video-cover">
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
  `).join('');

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
  const modal = document.getElementById('edit-video-modal');
  if (!modal) { Common.showWarning('编辑功能暂不可用'); return; }

  API.getVideoDetail(videoId).then(result => {
    const video = result.data || {};
    document.getElementById('edit-video-id').value = videoId;
    document.getElementById('edit-video-title').value = video.video_name || '';
    document.getElementById('edit-video-remark').value = video.remark || '';
    if (video.video_cover) {
      const preview = document.getElementById('edit-cover-preview');
      preview.src = API.normalizeFileUrl(video.video_cover);
      preview.style.display = 'block';
    }
    modal.style.display = 'flex';
  }).catch(() => {
    document.getElementById('edit-video-id').value = videoId;
    modal.style.display = 'flex';
  });
}

function initEditVideoModal() {
  const modal = document.getElementById('edit-video-modal');
  if (!modal) return;

  document.getElementById('edit-modal-close').addEventListener('click', closeEditModal);
  document.getElementById('edit-modal-cancel').addEventListener('click', closeEditModal);

  document.getElementById('edit-cover-btn').addEventListener('click', () => {
    document.getElementById('edit-cover-input').click();
  });
  document.getElementById('edit-cover-input').addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const preview = document.getElementById('edit-cover-preview');
      preview.src = e.target.result;
      preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('edit-video-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const videoId = document.getElementById('edit-video-id').value;
    const title = document.getElementById('edit-video-title').value.trim();
    const remark = document.getElementById('edit-video-remark').value.trim();
    if (!title) { Common.showWarning('请输入视频标题'); return; }

    try {
      const data = { video_name: title, remark };
      await API.updateVideo(videoId, data);
      Common.showSuccess('更新成功');
      closeEditModal();
      loadMyVideos();
    } catch (error) {
      Common.showError(error.message || '更新失败');
    }
  });
}

function closeEditModal() {
  const modal = document.getElementById('edit-video-modal');
  if (!modal) return;
  modal.style.display = 'none';
  document.getElementById('edit-video-form').reset();
  document.getElementById('edit-cover-preview').style.display = 'none';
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
    try {
      const data = {};
      if (username) data.username = username;
      if (newPassword) data.newPassword = newPassword;
      if (Object.keys(data).length > 0) {
        await API.updateUserInfo(data);
        Common.showSuccess('保存成功');
      }
    } catch (error) {
      Common.showError(error.message || '保存失败');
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
      <img src="${user.image || Common.loadDefaultAvatar()}" alt="" class="user-item-avatar">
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
  const icons = { system: 'SYS', follow: 'FOL', video: 'VID' };
  return icons[type] || 'NTF';
}

document.addEventListener('click', function (e) {
  const dropdown = document.getElementById('notification-dropdown');
  const btn = document.getElementById('notification-btn');
  if (dropdown && dropdown.style.display === 'block' && btn && !btn.contains(e.target) && !dropdown.contains(e.target)) {
    dropdown.style.display = 'none';
  }
});

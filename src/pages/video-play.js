import '/lib/api.js';
import '/lib/common.js';

let currentVideoId = null;
let currentVideoUserId = null;
let isLiked = false;
let isFavorited = false;
let isFollowing = false;
let actionInProgress = false;

document.addEventListener('DOMContentLoaded', function () {
  Common.initTheme();

  currentVideoId = Common.getUrlParam('id');
  if (!currentVideoId) {
    Common.showError('视频不存在');
    setTimeout(() => { window.location.href = '/index.html'; }, 2000);
    return;
  }

  // 管理员显示管理后台入口
  if (API.isLoggedIn()) {
    const user = API.getUserInfo();
    if (user && user.role === 1) {
      const adminLink = document.getElementById('admin-link');
      if (adminLink) adminLink.style.display = 'block';
    }
  }

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.addEventListener('click', () => Common.toggleTheme());

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => { e.preventDefault(); API.logout(); });
  }

  initNotifications();
  loadVideoDetail();
  initActions();
  loadComments();
  loadRecommendedVideos();

  if (API.isLoggedIn()) {
    API.addWatchHistory(currentVideoId).catch(() => {});
  }
});

async function loadVideoDetail() {
  Common.showLoading('加载视频中...');
  try {
    const result = await API.getVideoDetail(currentVideoId);
    const video = result.data || {};
    renderVideoDetail(video);
    API.increasePlayCount(currentVideoId).catch(() => {});

    if (video.is_like !== undefined) { isLiked = video.is_like; }
    if (video.is_collected !== undefined) { isFavorited = video.is_collected; }

    loadCoupons();
  } catch {
    Common.showError('视频加载失败');
    setTimeout(() => { window.location.href = '/index.html'; }, 1500);
  } finally {
    Common.hideLoading();
  }
}

function renderVideoDetail(video) {
  const player = document.getElementById('video-player');
  const videoUrl = video.video || '';
  if (player && videoUrl) {
    player.src = videoUrl.startsWith('http') ? videoUrl : `http://localhost:8086${videoUrl}`;
  }

  document.getElementById('video-title').textContent = video.video_name || '未知视频';
  document.getElementById('play-count').textContent = `${Common.formatPlayCount(video.play_count || 0)}次播放`;
  document.getElementById('publish-time').textContent = Common.formatDateTime(video.create_time, 'YYYY-MM-DD');
  document.getElementById('like-count').textContent = video.liked_count || 0;
  document.getElementById('favorite-count').textContent = video.collection_count || 0;
  document.getElementById('video-description').textContent = video.remark || '暂无描述';
  document.getElementById('comment-count').textContent = video.comments_count || 0;

  currentVideoUserId = video.user_id;
  renderAuthorInfo(video);
}

function renderAuthorInfo(video) {
  const authorInfo = document.getElementById('author-info');
  const authorAvatar = document.getElementById('author-avatar');
  const authorName = document.getElementById('author-name');
  const followBtn = document.getElementById('follow-btn');

  if (!video.user_id || !video.username) {
    authorInfo.style.display = 'none';
    return;
  }

  authorInfo.style.display = 'flex';
  if (video.user_image) { authorAvatar.src = video.user_image; authorAvatar.onerror = () => { this.src = Common.loadDefaultAvatar(); }; }
  authorName.textContent = video.username || '未知用户';

  const currentUser = API.getUserInfo();
  if (API.isLoggedIn() && currentUser && currentUser.id !== video.user_id) {
    followBtn.style.display = 'inline-block';
    checkFollowStatus();
  }
}

async function checkFollowStatus() {
  if (!currentVideoUserId) return;
  try {
    const result = await API.getFollowingStatus(currentVideoUserId);
    isFollowing = result.data?.is_following || false;
    updateFollowButton();
  } catch {
    isFollowing = false;
    updateFollowButton();
  }
}

function updateFollowButton() {
  const btn = document.getElementById('follow-btn');
  if (isFollowing) {
    btn.textContent = '已关注';
    btn.classList.add('active');
  } else {
    btn.textContent = '+ 关注';
    btn.classList.remove('active');
  }
}

function initActions() {
  document.getElementById('like-btn').addEventListener('click', async function () {
    if (!API.isLoggedIn()) { Common.goToLogin(); return; }
    if (actionInProgress) return;
    actionInProgress = true;
    const btn = this;
    btn.classList.add('loading');
    try {
      if (isLiked) {
        await API.unlikeVideo(currentVideoId);
        isLiked = false;
        btn.classList.remove('active');
        Common.showSuccess('已取消点赞');
      } else {
        await API.likeVideo(currentVideoId);
        isLiked = true;
        btn.classList.add('active');
        Common.showSuccess('点赞成功');
      }
      updateLikeCount();
    } catch (error) { Common.showError(error.message || '操作失败'); }
    finally { actionInProgress = false; btn.classList.remove('loading'); }
  });

  document.getElementById('favorite-btn').addEventListener('click', async function () {
    if (!API.isLoggedIn()) { Common.goToLogin(); return; }
    if (actionInProgress) return;
    actionInProgress = true;
    const btn = this;
    btn.classList.add('loading');
    try {
      if (isFavorited) {
        await API.unfavoriteVideo(currentVideoId);
        isFavorited = false;
        btn.classList.remove('active');
        Common.showSuccess('已取消收藏');
      } else {
        await API.favoriteVideo(currentVideoId);
        isFavorited = true;
        btn.classList.add('active');
        Common.showSuccess('收藏成功');
      }
      updateFavoriteCount();
    } catch (error) { Common.showError(error.message || '操作失败'); }
    finally { actionInProgress = false; btn.classList.remove('loading'); }
  });

  document.getElementById('share-btn').addEventListener('click', function () {
    navigator.clipboard.writeText(window.location.href).then(() => {
      Common.showSuccess('链接已复制到剪贴板');
    }).catch(() => { Common.showWarning('复制失败，请手动复制'); });
  });

  document.getElementById('report-btn').addEventListener('click', function () {
    Common.showWarning('举报功能开发中...');
  });

  const followBtn = document.getElementById('follow-btn');
  if (followBtn) {
    followBtn.addEventListener('click', async function () {
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      if (!currentVideoUserId) return;
      try {
        if (isFollowing) {
          await API.unfollowUser(currentVideoUserId);
          isFollowing = false;
          Common.showSuccess('已取消关注');
        } else {
          await API.followUser(currentVideoUserId);
          isFollowing = true;
          Common.showSuccess('关注成功');
        }
        updateFollowButton();
      } catch (error) { Common.showError(error.message || '操作失败'); }
    });
  }
}

function updateLikeCount() {
  const el = document.getElementById('like-count');
  el.textContent = isLiked ? (parseInt(el.textContent) + 1) : (parseInt(el.textContent) - 1);
}

function updateFavoriteCount() {
  const el = document.getElementById('favorite-count');
  el.textContent = isFavorited ? (parseInt(el.textContent) + 1) : (parseInt(el.textContent) - 1);
}

async function loadComments() {
  const container = document.getElementById('comment-list');
  try {
    const result = await API.getComments(currentVideoId);
    const comments = result.data || [];
    if (comments.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无评论，快来抢沙发吧</div></div>';
      return;
    }
    renderComments(comments);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">评论加载失败</div></div>';
  }
}

function showReplyModal(commentId, authorName, callback) {
  const el = document.createElement('div');
  el.id = 'reply-modal';
  el.innerHTML = `
    <div style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:10000;">
      <div style="background:var(--bg-primary,#fff);padding:24px;border-radius:10px;min-width:340px;max-width:90%;box-shadow:0 8px 32px rgba(0,0,0,0.3);">
        <div style="font-size:16px;font-weight:600;margin-bottom:12px;color:var(--text-primary,#333);">回复 @${Common.escapeHtml(authorName)}</div>
        <textarea id="reply-input" style="width:100%;min-height:80px;padding:10px;border:1px solid var(--border-color,#ddd);border-radius:6px;font-size:14px;resize:vertical;box-sizing:border-box;background:var(--bg-secondary,#f5f5f5);color:var(--text-primary,#333);" placeholder="请输入回复内容"></textarea>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
          <button id="reply-cancel" style="padding:8px 20px;border:1px solid var(--border-color,#ddd);background:var(--bg-secondary,#f5f5f5);color:var(--text-primary,#333);border-radius:6px;cursor:pointer;font-size:14px;">取消</button>
          <button id="reply-submit" style="padding:8px 20px;border:none;background:var(--primary-color,#4f6ef7);color:#fff;border-radius:6px;cursor:pointer;font-size:14px;">发送</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(el);

  document.getElementById('reply-cancel').onclick = () => el.remove();
  document.getElementById('reply-submit').onclick = () => {
    const content = document.getElementById('reply-input').value.trim();
    if (!content) { Common.showWarning('请输入回复内容'); return; }
    el.remove();
    callback(content);
  };
  document.getElementById('reply-input').focus();
  document.getElementById('reply-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      document.getElementById('reply-submit').click();
    }
  });
}

function renderComments(comments) {
  const container = document.getElementById('comment-list');

  // 按 parent_id 分组
  const rootComments = [];
  const replyMap = {};
  comments.forEach(c => {
    if (c.parent_id) {
      if (!replyMap[c.parent_id]) replyMap[c.parent_id] = [];
      replyMap[c.parent_id].push(c);
    } else {
      rootComments.push(c);
    }
  });

  const html = rootComments.map(comment => {
    const replies = replyMap[comment.id] || [];
    const replyHtml = replies.map(r => `
      <div class="reply-item">
        <img src="${r.user_image || Common.loadDefaultAvatar()}" alt="" class="reply-avatar" onerror="this.src='${Common.loadDefaultAvatar()}'">
        <div class="reply-content">
          <div class="reply-header">
            <span class="reply-author">${Common.escapeHtml(r.username || '未知用户')}</span>
            <span class="reply-time">${Common.formatRelativeTime(r.create_time)}</span>
          </div>
          <div class="reply-text">${Common.escapeHtml(r.content)}</div>
        </div>
      </div>
    `).join('');

    return `
      <div class="comment-item" data-comment-id="${comment.id}">
        <img src="${comment.user_image || Common.loadDefaultAvatar()}" alt="" class="comment-avatar" onerror="this.src='${Common.loadDefaultAvatar()}'">
        <div class="comment-content">
          <div class="comment-header">
            <span class="comment-author">${Common.escapeHtml(comment.username || '未知用户')}</span>
            <span class="comment-time">${Common.formatRelativeTime(comment.create_time)}</span>
          </div>
          <div class="comment-text">${Common.escapeHtml(comment.content)}</div>
          <div class="comment-actions">
            <span class="comment-action like-btn" data-comment-id="${comment.id}">👍 <span class="like-count">${comment.liked_count || 0}</span></span>
            <span class="comment-action reply-btn" data-comment-id="${comment.id}" data-username="${Common.escapeHtml(comment.username || '未知用户')}">回复</span>
            ${replies.length > 0 ? `<span class="reply-toggle">共 ${replies.length} 条回复</span>` : ''}
          </div>
          ${replies.length > 0 ? `<div class="reply-list">${replyHtml}</div>` : ''}
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = html;

  // 展开/折叠回复
  container.querySelectorAll('.reply-toggle').forEach(btn => {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      const replyList = this.parentElement.nextElementSibling;
      if (replyList) {
        const isHidden = replyList.style.display === 'none';
        replyList.style.display = isHidden ? 'block' : 'none';
        this.textContent = isHidden ? '收起回复' : this.textContent.replace('收起回复', `共 ${replyList.children.length} 条回复`);
      }
    });
  });

  container.querySelectorAll('.like-btn').forEach(btn => {
    btn.addEventListener('click', async function (e) {
      e.stopPropagation();
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      const commentId = this.dataset.commentId;
      try {
        await API.likeComment(commentId);
        Common.showSuccess('点赞成功');
        const countEl = this.querySelector('.like-count');
        const current = parseInt(countEl.textContent);
        countEl.textContent = current + 1;
      } catch (error) { Common.showError(error.message || '点赞失败'); }
    });
  });

  container.querySelectorAll('.reply-btn').forEach(btn => {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      const commentId = this.dataset.commentId;
      const username = this.dataset.username;
      showReplyModal(commentId, username, async (content) => {
        try {
          await API.replyComment(currentVideoId, content, commentId);
          Common.showSuccess('回复成功');
          loadComments();
        } catch (error) { Common.showError(error.message || '回复失败'); }
      });
    });
  });
}

const submitCommentBtn = document.getElementById('submit-comment');
if (submitCommentBtn) {
  submitCommentBtn.addEventListener('click', async function () {
    if (!API.isLoggedIn()) { Common.goToLogin(); return; }
    const input = document.getElementById('comment-input');
    const content = input.value.trim();
    if (!content) { Common.showWarning('请输入评论内容'); return; }

    this.disabled = true;
    this.textContent = '发送中...';
    try {
      await API.postComment(currentVideoId, content);
      Common.showSuccess('评论成功');
      input.value = '';
      loadComments();
    } catch (error) {
      Common.showError(error.message || '评论失败');
    } finally {
      this.disabled = false;
      this.textContent = '发表评论';
    }
  });
}

async function loadRecommendedVideos() {
  const container = document.getElementById('recommended-list');
  try {
    const result = await API.getRecommendedVideos({ page: 1, size: 8 });
    const videos = result.data || [];
    if (videos.length === 0) {
      container.innerHTML = '<div class="empty-state">暂无推荐</div>';
      return;
    }
    renderRecommended(videos);
  } catch {
    container.innerHTML = '<div class="empty-state">暂无推荐</div>';
  }
}

function renderRecommended(videos) {
  const container = document.getElementById('recommended-list');
  container.innerHTML = videos.map(video => {
    const cover = video.video_cover || Common.loadDefaultCover();
    return `
    <div class="recommended-item" data-video-id="${video.id}">
      <img src="${cover}" alt="" class="recommended-cover" onerror="this.src='${Common.loadDefaultCover()}'">
      <div class="recommended-info">
        <h4 class="recommended-title">${Common.escapeHtml(video.video_name || '未知视频')}</h4>
        <span class="recommended-author">${Common.escapeHtml(video.username || '未知')}</span>
      </div>
    </div>
  `;
  }).join('');

  container.querySelectorAll('.recommended-item').forEach(item => {
    item.addEventListener('click', function () {
      const videoId = this.dataset.videoId;
      window.location.href = `/pages/video-play.html?id=${videoId}`;
    });
  });
}

// ==================== 优惠券功能 ====================

async function loadCoupons() {
  const section = document.getElementById('coupon-section');
  const container = document.getElementById('coupon-list');
  try {
    const result = await API.getVideoCoupons(currentVideoId);
    const coupons = result.data || [];
    if (coupons.length === 0) {
      section.style.display = 'none';
      return;
    }
    section.style.display = 'block';
    renderCoupons(coupons);
  } catch {
    section.style.display = 'none';
  }
}

function renderCoupons(coupons) {
  const container = document.getElementById('coupon-list');
  const html = coupons.map(coupon => {
    const stockPercent = coupon.total_stock > 0
      ? Math.round((coupon.remaining_stock / coupon.total_stock) * 100)
      : 0;
    const discountText = coupon.discount_type === 'percent'
      ? `${coupon.discount}折`
      : `¥${coupon.discount}`;
    const isSoldOut = coupon.remaining_stock <= 0;

    return `
      <div class="coupon-item ${coupon.is_grabbed ? 'grabbed' : ''}" data-coupon-id="${coupon.id}">
        <div class="coupon-left">
          <div class="coupon-discount">${discountText}</div>
          <div class="coupon-condition">满¥${coupon.min_amount}可用</div>
        </div>
        <div class="coupon-right">
          <div class="coupon-name">${Common.escapeHtml(coupon.name)}</div>
          <div class="coupon-stock">
            ${isSoldOut ? '<span class="sold-out">已抢完</span>' : `剩余 ${coupon.remaining_stock} 张`}
          </div>
          <div class="coupon-progress">
            <div class="coupon-progress-bar" style="width: ${stockPercent}%"></div>
          </div>
          <div class="coupon-expire">有效期至 ${Common.formatDateTime(coupon.expire_time, 'YYYY-MM-DD')}</div>
        </div>
        <div class="coupon-action">
          ${coupon.is_grabbed
            ? '<button class="grab-btn grabbed" disabled>已领取</button>'
            : isSoldOut
              ? '<button class="grab-btn sold-out" disabled>已抢完</button>'
              : '<button class="grab-btn" data-coupon-id="' + coupon.id + '">立即抢购</button>'
          }
        </div>
      </div>
    `;
  }).join('');
  container.innerHTML = html;

  container.querySelectorAll('.grab-btn:not([disabled])').forEach(btn => {
    btn.addEventListener('click', async function (e) {
      e.stopPropagation();
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      const couponId = this.dataset.couponId;
      try {
        await API.grabCoupon(couponId);
        Common.showSuccess('抢购成功');
        loadCoupons();
      } catch (error) {
        Common.showError(error.message || '抢购失败');
      }
    });
  });
}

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

  container.querySelectorAll('.notification-item').forEach(item => {
    item.addEventListener('click', async function () {
      const id = this.dataset.id;
      if (id && this.classList.contains('unread')) {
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

import '/lib/api.js';
import '/lib/common.js';

console.log('[video-play] 模块已加载');

let currentVideoId = null;
let currentVideoUserId = null;
let isLiked = false;
let isFavorited = false;
let isFollowing = false;

document.addEventListener('DOMContentLoaded', function () {
  try {
    console.log('[video-play] DOMContentLoaded, URL:', window.location.href);

    Common.initTheme();

    currentVideoId = Common.getUrlParam('id');
    console.log('[video-play] videoId from URL:', currentVideoId);
    if (!currentVideoId) {
      Common.showError('视频不存在');
      setTimeout(() => { window.location.href = '/index.html'; }, 2000);
      return;
    }

    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) themeToggle.addEventListener('click', () => Common.toggleTheme());

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => { e.preventDefault(); API.logout(); });
    }

    try { initNotifications(); } catch (e) { console.error('[video-play] initNotifications error:', e); }
    try { loadVideoDetail(); } catch (e) { console.error('[video-play] loadVideoDetail error:', e); }
    try { initActions(); } catch (e) { console.error('[video-play] initActions error:', e); }
    try { loadComments(); } catch (e) { console.error('[video-play] loadComments error:', e); }
    try { loadRecommendedVideos(); } catch (e) { console.error('[video-play] loadRecommendedVideos error:', e); }
    try { loadCoupons(); } catch (e) { console.error('[video-play] loadCoupons error:', e); }

    if (API.isLoggedIn()) {
      API.addWatchHistory(currentVideoId).catch(() => {});
      API.increasePlayCount(currentVideoId).catch(() => {});
    }
  } catch (e) {
    console.error('[video-play] DOMContentLoaded 整体错误:', e);
  }
});

async function loadVideoDetail() {
  try {
    const result = await API.getVideoDetail(currentVideoId);
    const video = result.data || {};
    renderVideoDetail(video);

    if (video.is_liked !== undefined) { isLiked = video.is_liked; }
    if (video.is_collected !== undefined) { isFavorited = video.is_collected; }

  } catch (error) {
    console.warn('视频详情加载失败:', error.message);
    const titleEl = document.getElementById('video-title');
    if (titleEl) titleEl.textContent = '视频详情暂不可用';
  }
}

function renderVideoDetail(video) {
  const player = document.getElementById('video-player');
  const videoUrl = video.video || '';
  if (player && videoUrl) {
    player.src = videoUrl;
  }

  const titleEl = document.getElementById('video-title');
  if (titleEl) titleEl.textContent = video.video_name || '未知视频';

  const playCountEl = document.getElementById('play-count');
  if (playCountEl) playCountEl.textContent = `${Common.formatPlayCount(video.play_count || 0)}次播放`;

  const publishTimeEl = document.getElementById('publish-time');
  if (publishTimeEl) publishTimeEl.textContent = Common.formatDateTime(video.create_time, 'YYYY-MM-DD');

  const likeCountEl = document.getElementById('like-count');
  if (likeCountEl) likeCountEl.textContent = video.liked_count || 0;

  const favCountEl = document.getElementById('favorite-count');
  if (favCountEl) favCountEl.textContent = video.collection_count || 0;

  const descEl = document.getElementById('video-description');
  if (descEl) descEl.textContent = video.remark || '暂无描述';

  const commentCountEl = document.getElementById('comment-count');
  if (commentCountEl) commentCountEl.textContent = video.comments_count || 0;

  currentVideoUserId = video.user_id;
  renderAuthorInfo(video);
}

function renderAuthorInfo(video) {
  const authorInfo = document.getElementById('author-info');
  const authorAvatar = document.getElementById('author-avatar');
  const authorName = document.getElementById('author-name');
  const followBtn = document.getElementById('follow-btn');

  if (!authorInfo) return;

  if (!video.user_id || !video.username) {
    authorInfo.style.display = 'none';
    return;
  }

  authorInfo.style.display = 'flex';
  if (authorAvatar && video.user_image) authorAvatar.src = video.user_image;
  if (authorName) authorName.textContent = video.username;

  const currentUser = API.getUserInfo();
  if (API.isLoggedIn() && currentUser && currentUser.id !== video.user_id) {
    if (followBtn) {
      followBtn.style.display = 'inline-block';
      checkFollowStatus();
    }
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
  if (!btn) return;
  if (isFollowing) {
    btn.textContent = '已关注';
    btn.classList.add('active');
  } else {
    btn.textContent = '+ 关注';
    btn.classList.remove('active');
  }
}

function initActions() {
  const likeBtn = document.getElementById('like-btn');
  if (likeBtn) {
    likeBtn.addEventListener('click', async function () {
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      try {
        if (isLiked) {
          await API.unlikeVideo(currentVideoId);
          isLiked = false;
          this.classList.remove('active');
          Common.showSuccess('已取消点赞');
        } else {
          await API.likeVideo(currentVideoId);
          isLiked = true;
          this.classList.add('active');
          Common.showSuccess('点赞成功');
        }
        updateLikeCount();
      } catch (error) { Common.showError(error.message || '操作失败'); }
    });
  }

  const favoriteBtn = document.getElementById('favorite-btn');
  if (favoriteBtn) {
    favoriteBtn.addEventListener('click', async function () {
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      try {
        if (isFavorited) {
          await API.unfavoriteVideo(currentVideoId);
          isFavorited = false;
          this.classList.remove('active');
          Common.showSuccess('已取消收藏');
        } else {
          await API.favoriteVideo(currentVideoId);
          isFavorited = true;
          this.classList.add('active');
          Common.showSuccess('收藏成功');
        }
        updateFavoriteCount();
      } catch (error) { Common.showError(error.message || '操作失败'); }
    });
  }

  const shareBtn = document.getElementById('share-btn');
  if (shareBtn) {
    shareBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(window.location.href).then(() => {
        Common.showSuccess('链接已复制到剪贴板');
      }).catch(() => { Common.showWarning('复制失败，请手动复制'); });
    });
  }

  const reportBtn = document.getElementById('report-btn');
  if (reportBtn) {
    reportBtn.addEventListener('click', function () {
      Common.showWarning('举报功能开发中...');
    });
  }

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
  if (!el) return;
  const current = parseInt(el.textContent) || 0;
  el.textContent = isLiked ? (current + 1) : Math.max(0, current - 1);
}

function updateFavoriteCount() {
  const el = document.getElementById('favorite-count');
  if (!el) return;
  const current = parseInt(el.textContent) || 0;
  el.textContent = isFavorited ? (current + 1) : Math.max(0, current - 1);
}

async function loadComments() {
  const container = document.getElementById('comment-list');
  if (!container) return;
  try {
    const result = await API.getComments(currentVideoId);
    const comments = result.data || [];
    if (comments.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无评论，快来抢沙发吧</div></div>';
      return;
    }
    renderComments(comments);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无评论</div></div>';
  }
}

function renderComments(comments) {
  const container = document.getElementById('comment-list');
  const currentUserId = API.getUserInfo()?.id;
  const html = comments.map(comment => `
    <div class="comment-item" data-comment-id="${comment.id}">
      <img src="${comment.user_image || Common.loadDefaultAvatar()}" alt="" class="comment-avatar">
      <div class="comment-content">
        <div class="comment-header">
          <span class="comment-author">${Common.escapeHtml(comment.username || '未知用户')}</span>
          <span class="comment-time">${Common.formatRelativeTime(comment.create_time)}</span>
        </div>
        <div class="comment-text">${Common.escapeHtml(comment.content)}</div>
        <div class="comment-actions">
          <span class="comment-action like-btn" data-comment-id="${comment.id}">赞 ${comment.liked_count || 0}</span>
          <span class="comment-action reply-btn" data-comment-id="${comment.id}">回复</span>
          ${comment.user_id === currentUserId ? `<span class="comment-action delete-comment-btn" data-comment-id="${comment.id}">删除</span>` : ''}
        </div>
      </div>
    </div>
  `).join('');

  container.innerHTML = html;

  container.querySelectorAll('.like-btn').forEach(btn => {
    btn.addEventListener('click', async function (e) {
      e.stopPropagation();
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      const commentId = this.dataset.commentId;
      try {
        await API.likeComment(commentId);
        Common.showSuccess('点赞成功');
        const current = parseInt(this.textContent.replace(/^赞\s*/, ''));
        this.textContent = `赞 ${current + 1}`;
      } catch (error) { Common.showError(error.message || '点赞失败'); }
    });
  });

  container.querySelectorAll('.reply-btn').forEach(btn => {
    btn.addEventListener('click', async function (e) {
      e.stopPropagation();
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      const commentId = this.dataset.commentId;
      const content = prompt('请输入回复内容：');
      if (!content) return;
      try {
        await API.replyComment(currentVideoId, content, commentId);
        Common.showSuccess('回复成功');
        loadComments();
      } catch (error) { Common.showError(error.message || '回复失败'); }
    });
  });

  container.querySelectorAll('.delete-comment-btn').forEach(btn => {
    btn.addEventListener('click', async function (e) {
      e.stopPropagation();
      if (!API.isLoggedIn()) { Common.goToLogin(); return; }
      const commentId = this.dataset.commentId;
      Common.showConfirm('确定要删除这条评论吗？', async () => {
        try {
          await API.deleteComment(commentId);
          Common.showSuccess('删除成功');
          loadComments();
        } catch (error) { Common.showError(error.message || '删除失败'); }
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

    try {
      await API.postComment(currentVideoId, content);
      Common.showSuccess('评论成功');
      input.value = '';
      loadComments();
    } catch (error) {
      Common.showError(error.message || '评论失败');
    }
  });
}

async function loadRecommendedVideos() {
  const container = document.getElementById('recommended-list');
  if (!container) return;
  try {
    const result = await API.getRecommendedVideos({ page: 1, size: 10 });
    const videos = result.data || [];
    if (videos.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无推荐</div></div>';
      return;
    }
    renderRecommendedVideos(videos);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无推荐</div></div>';
  }
}

function renderRecommendedVideos(videos) {
  const container = document.getElementById('recommended-list');
  const html = videos.map(v => `
    <div class="recommended-item" data-video-id="${v.id}">
      <img src="${v.video_cover || Common.loadDefaultCover()}" alt="" class="recommended-cover">
      <div class="recommended-info">
        <div class="recommended-title">${Common.escapeHtml(v.video_name || '未知标题')}</div>
        <div class="recommended-author">${Common.escapeHtml(v.username || '未知作者')}</div>
        <div class="recommended-author">${Common.formatPlayCount(v.play_count || 0)}次播放</div>
      </div>
    </div>
  `).join('');
  container.innerHTML = html;

  container.querySelectorAll('.recommended-item').forEach(item => {
    item.addEventListener('click', function () {
      const videoId = this.dataset.videoId;
      if (videoId) window.location.href = `/pages/video-play.html?id=${videoId}`;
    });
  });
}

// ==================== 优惠券功能 ====================

async function loadCoupons() {
  const section = document.getElementById('coupon-section');
  if (!section) return;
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
  if (!container) return;
  const html = coupons.map(coupon => {
    const stockPercent = coupon.total_stock > 0
      ? Math.round((coupon.remaining_stock / coupon.total_stock) * 100)
      : 0;
    const discountText = coupon.discount_type === 'percent'
      ? `${Common.escapeHtml(coupon.discount)}折`
      : `¥${Common.escapeHtml(coupon.discount)}`;
    const isSoldOut = coupon.remaining_stock <= 0;

    return `
      <div class="coupon-item ${coupon.is_grabbed ? 'grabbed' : ''}" data-coupon-id="${coupon.id}">
        <div class="coupon-left">
          <div class="coupon-discount">${discountText}</div>
          <div class="coupon-condition">满¥${Common.escapeHtml(coupon.min_amount)}可用</div>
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
    if (!badge) return;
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
  if (!dropdown) return;
  if (dropdown.style.display === 'none') {
    dropdown.style.display = 'block';
    loadNotifications();
  } else {
    dropdown.style.display = 'none';
  }
}

async function loadNotifications() {
  const container = document.getElementById('notification-list');
  if (!container) return;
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
  if (!container) return;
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

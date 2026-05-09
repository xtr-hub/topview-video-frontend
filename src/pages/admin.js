import '/lib/api.js';
import '/lib/common.js';

let videoPage = 1;
let userPage = 1;
let commentPage = 1;
const pageSize = 10;

document.addEventListener('DOMContentLoaded', function () {
  Common.initTheme();

  if (!API.isLoggedIn()) {
    Common.showError('请先登录');
    setTimeout(() => { window.location.href = '/pages/login.html'; }, 1500);
    return;
  }

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.addEventListener('click', () => Common.toggleTheme());

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', (e) => { e.preventDefault(); API.logout(); });

  loadStats();
  initTabs();
  loadVideoReview();
});

async function loadStats() {
  const container = document.getElementById('admin-stats');
  try {
    const result = await API.getAdminStats();
    const stats = result.data || {};
    container.innerHTML = `
      <div class="stat-card"><span class="stat-value">${stats.videoCount || 0}</span><span class="stat-label">视频总数</span></div>
      <div class="stat-card"><span class="stat-value">${stats.userCount || 0}</span><span class="stat-label">用户总数</span></div>
      <div class="stat-card"><span class="stat-value">${stats.commentCount || 0}</span><span class="stat-label">评论总数</span></div>
      <div class="stat-card"><span class="stat-value">${Common.formatPlayCount(stats.totalPlayCount || 0)}</span><span class="stat-label">总播放</span></div>
    `;
  } catch {
    container.innerHTML = '<div class="stat-card">统计数据加载失败</div>';
  }
}

function initTabs() {
  document.querySelectorAll('.admin-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.admin-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      const tab = this.dataset.tab;
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      document.getElementById(tab).classList.add('active');
      if (tab === 'video-review') loadVideoReview();
      if (tab === 'user-manage') loadUserManage();
      if (tab === 'comment-manage') loadCommentManage();
    });
  });
}

// ==================== 视频审核 ====================

async function loadVideoReview() {
  const tbody = document.getElementById('admin-video-list');
  const keyword = document.getElementById('admin-video-search')?.value?.trim() || '';
  const statusFilter = document.getElementById('admin-video-status-filter')?.value || '';

  try {
    const params = { page: videoPage, size: pageSize };
    if (keyword) params.keyword = keyword;
    if (statusFilter !== '') params.status = parseInt(statusFilter);

    const result = await API.getAdminVideos(params);
    const videos = result.data || [];
    const total = result.total || 0;

    if (videos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="10" class="empty-table">暂无数据</td></tr>';
      renderVideoPagination(total, 'admin-video-pagination');
      return;
    }

    tbody.innerHTML = videos.map(v => {
      const cover = v.video_cover || Common.loadDefaultCover();
      const safeCover = cover.toLowerCase().endsWith('.heic') ? Common.loadDefaultCover() : cover;
      return `
      <tr data-video-id="${v.id}">
        <td>${v.id}</td>
        <td><img src="${safeCover}" class="table-cover" alt="" onerror="this.src='${Common.loadDefaultCover()}'"></td>
        <td>${Common.escapeHtml(v.video_name || '未知')}</td>
        <td>${Common.escapeHtml(v.username || '未知')}</td>
        <td>${statusLabel(v.status)}</td>
        <td>${Common.formatPlayCount(v.play_count || 0)}</td>
        <td>${v.liked_count || 0}</td>
        <td>${v.comments_count || 0}</td>
        <td>${Common.formatDateTime(v.create_time)}</td>
        <td class="table-actions">
          ${v.status !== 1 ? `<button class="btn-approve" data-action="approve" data-id="${v.id}">通过</button>` : ''}
          ${v.status !== 2 ? `<button class="btn-reject" data-action="reject" data-id="${v.id}">下架</button>` : ''}
          <button class="btn-delete" data-action="delete" data-id="${v.id}">删除</button>
        </td>
      </tr>
    `;
    }).join('');

    tbody.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', handleVideoAction);
    });

    renderVideoPagination(total, 'admin-video-pagination');
  } catch (error) {
    tbody.innerHTML = '<tr><td colspan="10" class="empty-table">加载失败</td></tr>';
  }
}

function statusLabel(status) {
  const labels = { 0: '<span class="status-pending">审核中</span>', 1: '<span class="status-active">已发布</span>', 2: '<span class="status-offline">已下架</span>' };
  return labels[status] || '未知';
}

function handleVideoAction(e) {
  const action = e.target.dataset.action;
  const videoId = e.target.dataset.id;

  if (action === 'approve') {
    reviewVideo(videoId, 1);
  } else if (action === 'reject') {
    reviewVideo(videoId, 2);
  } else if (action === 'delete') {
    Common.showConfirm('确定要删除这个视频吗？', async () => {
      try {
        await API.deleteVideo(videoId);
        Common.showSuccess('删除成功');
        loadStats();
        loadVideoReview();
      } catch (error) { Common.showError(error.message || '删除失败'); }
    });
  }
}

async function reviewVideo(videoId, status) {
  const msg = status === 1 ? '确定通过审核吗？' : '确定下架这个视频吗？';
  Common.showConfirm(msg, async () => {
    try {
      await API.reviewVideo(videoId, status);
      Common.showSuccess(status === 1 ? '审核通过' : '已下架');
      loadStats();
      loadVideoReview();
    } catch (error) { Common.showError(error.message || '操作失败'); }
  });
}

function renderVideoPagination(total, containerId) {
  renderPagination(total, containerId, (page) => { videoPage = page; loadVideoReview(); });
}

document.getElementById('admin-video-search-btn').addEventListener('click', () => { videoPage = 1; loadVideoReview(); });
document.getElementById('admin-video-status-filter').addEventListener('change', () => { videoPage = 1; loadVideoReview(); });
document.getElementById('admin-video-search').addEventListener('keypress', (e) => { if (e.key === 'Enter') { videoPage = 1; loadVideoReview(); } });

// ==================== 用户管理 ====================

async function loadUserManage() {
  const tbody = document.getElementById('admin-user-list');
  const keyword = document.getElementById('admin-user-search')?.value?.trim() || '';

  try {
    const params = { page: userPage, size: pageSize };
    if (keyword) params.keyword = keyword;

    const result = await API.getAdminUsers(params);
    const users = result.data || [];
    const total = result.total || 0;

    if (users.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-table">暂无数据</td></tr>';
      renderUserPagination(total, 'admin-user-pagination');
      return;
    }

    tbody.innerHTML = users.map(u => `
      <tr data-user-id="${u.id}">
        <td>${u.id}</td>
        <td>${Common.escapeHtml(u.username || '未知')}</td>
        <td>${Common.escapeHtml(u.phone || '-')}</td>
        <td>${u.role === 1 ? '<span class="role-admin">管理员</span>' : '<span class="role-user">普通用户</span>'}</td>
        <td>${Common.formatDateTime(u.create_time)}</td>
        <td class="table-actions">
          <button class="btn-toggle-role" data-action="toggle-role" data-id="${u.id}" data-role="${u.role}">
            ${u.role === 1 ? '取消管理' : '设为管理'}
          </button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', handleUserAction);
    });

    renderUserPagination(total, 'admin-user-pagination');
  } catch {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-table">加载失败</td></tr>';
  }
}

function handleUserAction(e) {
  const action = e.target.dataset.action;
  const userId = e.target.dataset.id;
  const currentRole = parseInt(e.target.dataset.role);

  if (action === 'toggle-role') {
    const newRole = currentRole === 1 ? 0 : 1;
    const msg = newRole === 1 ? '确定设为管理员吗？' : '确定取消管理员权限吗？';
    Common.showConfirm(msg, async () => {
      try {
        await API.updateUserRole(userId, newRole);
        Common.showSuccess('修改成功');
        loadUserManage();
      } catch (error) { Common.showError(error.message || '修改失败'); }
    });
  }
}

function renderUserPagination(total, containerId) {
  renderPagination(total, containerId, (page) => { userPage = page; loadUserManage(); });
}

document.getElementById('admin-user-search-btn').addEventListener('click', () => { userPage = 1; loadUserManage(); });
document.getElementById('admin-user-search').addEventListener('keypress', (e) => { if (e.key === 'Enter') { userPage = 1; loadUserManage(); } });

// ==================== 评论管理 ====================

async function loadCommentManage() {
  const tbody = document.getElementById('admin-comment-list');
  const keyword = document.getElementById('admin-comment-search')?.value?.trim() || '';

  try {
    const params = { page: commentPage, size: pageSize };
    if (keyword) params.keyword = keyword;

    const result = await API.getAdminComments(params);
    const comments = result.data || [];
    const total = result.total || 0;

    if (comments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-table">暂无数据</td></tr>';
      renderCommentPagination(total, 'admin-comment-pagination');
      return;
    }

    tbody.innerHTML = comments.map(c => `
      <tr data-comment-id="${c.id}">
        <td>${c.id}</td>
        <td>${Common.escapeHtml(c.username || '未知')}</td>
        <td>${Common.escapeHtml(c.content)}</td>
        <td>${c.liked_count || 0}</td>
        <td>${Common.formatDateTime(c.create_time)}</td>
        <td class="table-actions">
          <button class="btn-delete" data-action="delete" data-id="${c.id}">删除</button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', handleCommentAction);
    });

    renderCommentPagination(total, 'admin-comment-pagination');
  } catch {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-table">加载失败</td></tr>';
  }
}

function handleCommentAction(e) {
  const commentId = e.target.dataset.id;
  Common.showConfirm('确定要删除这条评论吗？', async () => {
    try {
      await API.deleteComment(commentId);
      Common.showSuccess('删除成功');
      loadStats();
      loadCommentManage();
    } catch (error) { Common.showError(error.message || '删除失败'); }
  });
}

function renderCommentPagination(total, containerId) {
  renderPagination(total, containerId, (page) => { commentPage = page; loadCommentManage(); });
}

document.getElementById('admin-comment-search-btn').addEventListener('click', () => { commentPage = 1; loadCommentManage(); });
document.getElementById('admin-comment-search').addEventListener('keypress', (e) => { if (e.key === 'Enter') { commentPage = 1; loadCommentManage(); } });

// ==================== 通用分页 ====================

function renderPagination(total, containerId, onPageChange) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) { container.innerHTML = ''; return; }

  let current = containerId.includes('video') ? videoPage : (containerId.includes('user') ? userPage : commentPage);

  let html = '<div class="pagination">';
  if (current > 1) html += `<button data-page="${current - 1}" class="page-btn">上一页</button>`;
  for (let i = 1; i <= totalPages; i++) {
    if (totalPages > 7 && Math.abs(i - current) > 2 && i !== 1 && i !== totalPages) {
      if (i === current - 3 || i === current + 3) html += '<span class="page-ellipsis">...</span>';
      continue;
    }
    html += `<button data-page="${i}" class="page-btn ${i === current ? 'active' : ''}">${i}</button>`;
  }
  if (current < totalPages) html += `<button data-page="${current + 1}" class="page-btn">下一页</button>`;
  html += `<span class="page-info">共 ${total} 条</span>`;
  html += '</div>';

  container.innerHTML = html;

  container.querySelectorAll('.page-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = parseInt(btn.dataset.page);
      if (page) onPageChange(page);
    });
  });
}

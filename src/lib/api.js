/**
 * API 请求封装模块
 * 负责所有与后端的 HTTP 通信
 */

const API_BASE_URL = '';
const TOKEN_KEY = 'video_management_token';
const USER_INFO_KEY = 'video_management_user_info';

// 文件 URL 规范化：后端可能返回相对路径或完整 URL
// 开发环境通过 vite 代理，需要转成相对路径（/uploads/...）
// 生产环境通过 nginx 代理，同样需要相对路径
function normalizeFileUrl(path) {
  if (!path) return '';
  // 完整 URL → 相对路径
  if (path.startsWith('http://') || path.startsWith('https://')) {
    const idx = path.indexOf('/uploads/');
    if (idx >= 0) return path.substring(idx);
    // 其他 URL，保留原样
    return path;
  }
  return path;
}

// ==================== 存储 ====================

function getToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  return token;
}

function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_INFO_KEY);
}

function getUserInfo() {
  const info = localStorage.getItem(USER_INFO_KEY);
  return info ? JSON.parse(info) : null;
}

function saveUserInfo(userInfo) {
  localStorage.setItem(USER_INFO_KEY, JSON.stringify(userInfo));
}

function isLoggedIn() {
  return !!getToken();
}

// ==================== 响应标准化 ====================

// 后端分页响应格式: data: { total, records: [...] }
// 前端期望格式: data: [...], total 在顶层
// 同时处理 camelCase → snake_case 转换和数组日期转换
function normalizeResponse(data) {
  if (data && data.data && typeof data.data === 'object' && !Array.isArray(data.data)) {
    if (Array.isArray(data.data.records)) {
      // 分页格式
      data.total = data.data.total;
      data.data = data.data.records.map(normalizeRecord);
    } else {
      // 单条对象（非分页），也需要规范化
      data.data = normalizeRecord(data.data);
    }
  }
  return data;
}

const CAMEL_TO_SNAKE = {
  videoCover: 'video_cover', userId: 'user_id', videoName: 'video_name',
  videoDuration: 'video_duration', likedCount: 'liked_count', commentsCount: 'comments_count',
  playCount: 'play_count', collectionCount: 'collection_count', forwardCount: 'forward_count',
  videoSize: 'video_size', createTime: 'create_time', updateTime: 'update_time',
  userImage: 'user_image', isLike: 'is_liked', isCollected: 'is_collected',
  followerCount: 'follower_count', videoCount: 'video_count',
  isRead: 'is_read', discountType: 'discount_type', minAmount: 'min_amount',
  totalStock: 'total_stock', remainingStock: 'remaining_stock',
  isGrabbed: 'is_grabbed', expireTime: 'expire_time',
  unreadCount: 'unread_count', videoId: 'video_id', parentId: 'parent_id',
  discountValue: 'discount_value', isFollowing: 'is_following',
  likedAmount: 'liked_amount', remainingAmount: 'remaining_amount',
  isUsed: 'is_used', usedTime: 'used_time',
  commentsCount: 'comments_count', commentCount: 'comment_count',
  videoUrl: 'video_url', video: 'video', description: 'description',
};

// 需要转换的日期字段（camelCase → snake_case 目标）
const DATE_FIELDS = [
  ['createTime', 'create_time'], ['updateTime', 'update_time'],
  ['expireTime', 'expire_time'], ['usedTime', 'used_time'],
];

// 需要规范化为相对路径的字段（文件 URL）
const FILE_FIELDS = ['video', 'video_cover', 'user_image', 'image', 'avatar'];

function normalizeRecord(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return item;

  // 数组日期 [y, m, d, h, min, s] → ISO 字符串
  for (const [camel, snake] of DATE_FIELDS) {
    // 检查 camelCase 或 snake_case 键
    for (const key of [camel, snake]) {
      const v = item[key];
      if (Array.isArray(v) && v.length >= 6) {
        item[key] = `${v[0]}-${String(v[1]).padStart(2, '0')}-${String(v[2]).padStart(2, '0')}T${String(v[3]).padStart(2, '0')}:${String(v[4]).padStart(2, '0')}:${String(v[5]).padStart(2, '0')}`;
      }
    }
  }

  // camelCase → snake_case
  for (const [camel, snake] of Object.entries(CAMEL_TO_SNAKE)) {
    if (item[camel] !== undefined) {
      item[snake] = item[camel];
      delete item[camel];
    }
  }

  // 完整文件 URL → 相对路径（让浏览器通过前端端口请求，走代理）
  for (const field of FILE_FIELDS) {
    if (item[field] && typeof item[field] === 'string') {
      const idx = item[field].indexOf('/uploads/');
      if (idx >= 0) item[field] = item[field].substring(idx);
    }
  }

  return item;
}

// ==================== 请求方法 ====================

async function request(url, options = {}) {
  const { method = 'GET', headers = {}, body = null, needAuth = false } = options;

  const config = {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
  };

  if (needAuth) {
    const token = getToken();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
      console.log(`[API] ${method} ${url} - 已添加 Authorization 头`);
    } else {
      console.warn(`[API] ${method} ${url} - needAuth=true 但 token 为空`);
    }
  }

  if (body && method !== 'GET') {
    if (body instanceof FormData) {
      delete config.headers['Content-Type'];
      config.body = body;
    } else if (typeof body === 'object') {
      config.body = JSON.stringify(body);
    } else {
      config.body = body;
    }
  }

  try {
    const response = await fetch(API_BASE_URL + url, config);

    if (!response.ok) {
      const statusText = response.statusText || 'Unknown Error';
      console.error('HTTP 错误:', `HTTP ${response.status}: ${statusText}`);
      throw new Error(`HTTP ${response.status}: ${statusText}`);
    }

    const data = await response.json();
    if (data.code === 0) throw new Error(data.msg || '请求失败');
    return normalizeResponse(data);
  } catch (error) {
    console.error('API 请求错误:', error);
    if (error.message.includes('401')) {
      removeToken();
    }
    throw error;
  }
}

async function get(url, params = {}, needAuth = false) {
  const queryString = new URLSearchParams(params).toString();
  const fullUrl = queryString ? `${url}?${queryString}` : url;
  return request(fullUrl, { method: 'GET', needAuth });
}

async function post(url, data = {}, needAuth = false) {
  return request(url, { method: 'POST', body: data, needAuth });
}

async function put(url, data = {}, needAuth = false) {
  return request(url, { method: 'PUT', body: data, needAuth });
}

async function del(url, needAuth = false) {
  return request(url, { method: 'DELETE', needAuth });
}

// ==================== 用户相关 ====================

async function sendCode(phone) {
  return post('/user/code', { phone });
}

async function loginByPhone(phone, code, password = '') {
  const data = { phone, code };
  if (password) data.password = password;
  const result = await post('/user/login', data);
  const token = typeof result.data === 'string' ? result.data : (result.data?.token || '');
  if (token) saveToken(token);
  return result;
}

async function loginByUsername(username, password) {
  const result = await post('/user/login', { username, password });
  const token = typeof result.data === 'string' ? result.data : (result.data?.token || '');
  if (token) saveToken(token);
  return result;
}

async function getUserInfoAPI() {
  return get('/api/user/info', {}, true);
}

function logout() {
  removeToken();
  window.location.href = '/index.html';
}

// ==================== 视频相关 ====================

async function getVideoList(params = {}) {
  return get('/api/video/list', params, true);
}

async function getVideoDetail(videoId) {
  return get(`/api/video/${videoId}`, {}, true);
}

async function uploadVideo(file, video_name, video_cover = null, remark = '', onProgress = null) {
  const formData = new FormData();
  formData.append('video', file);
  formData.append('video_name', video_name);
  if (video_cover) formData.append('video_cover', video_cover);
  if (remark) formData.append('remark', remark);

  const token = getToken();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', API_BASE_URL + '/api/video/upload', true);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress((event.loaded / event.total) * 100);
        }
      };
    }

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (data.code === 0) reject(new Error(data.msg || '上传失败'));
        else resolve(normalizeResponse(data));
      } catch (e) { reject(e); }
    };

    xhr.onerror = () => reject(new Error('网络错误'));
    xhr.send(formData);
  });
}

async function deleteVideo(videoId) {
  return del(`/api/video/${videoId}`, true);
}

async function updateVideo(videoId, data) {
  return put(`/api/video/${videoId}`, data, true);
}

async function likeVideo(videoId) {
  return post(`/api/video/${videoId}/like`, {}, true);
}

async function unlikeVideo(videoId) {
  return del(`/api/video/${videoId}/like`, true);
}

async function favoriteVideo(videoId) {
  return post(`/api/video/${videoId}/collect`, {}, true);
}

async function unfavoriteVideo(videoId) {
  return del(`/api/video/${videoId}/collect`, true);
}

async function searchVideo(keyword, params = {}) {
  return get('/api/video/search', { keyword, ...params }, true);
}

async function increasePlayCount(videoId) {
  return post(`/api/video/${videoId}/play`, {}, false);
}

// ==================== 评论相关 ====================

async function postComment(videoId, content) {
  return post(`/api/video/${videoId}/comment`, { content }, true);
}

async function getComments(videoId, params = {}) {
  return get(`/api/video/${videoId}/comments`, params, true);
}

async function likeComment(commentId) {
  return post(`/api/comment/${commentId}/like`, {}, true);
}

async function replyComment(videoId, content, parentId) {
  return post(`/api/video/${videoId}/comment/reply`, { content, parent_id: parentId }, true);
}

// ==================== 关注相关 ====================

async function followUser(userId) {
  return post(`/api/user/${userId}/follow`, {}, true);
}

async function unfollowUser(userId) {
  return del(`/api/user/${userId}/follow`, true);
}

async function getFollowingList(params = {}) {
  return get('/api/user/following', params, true);
}

async function getFollowersList(params = {}) {
  return get('/api/user/followers', params, true);
}

async function getFollowingStatus(userId) {
  return get(`/api/user/${userId}/follow/status`, {}, true);
}

// ==================== 推送/通知相关 ====================

async function getNotifications(params = {}) {
  return get('/api/notifications', params, true);
}

async function markNotificationRead(notificationId) {
  return post(`/api/notifications/${notificationId}/read`, {}, true);
}

async function markAllNotificationsRead() {
  return post('/api/notifications/read-all', {}, true);
}

async function getUnreadNotificationCount() {
  return get('/api/notifications/unread-count', {}, true);
}

// ==================== 推荐视频 ====================

async function getRecommendedVideos(params = {}) {
  return get('/api/video/recommend', params, true);
}

// ==================== 删除评论 ====================

async function deleteComment(commentId) {
  return del(`/api/comment/${commentId}`, true);
}

// ==================== 管理后台 ====================

async function getAdminStats() {
  return get('/api/admin/stats', {}, true);
}

async function getAdminVideos(params = {}) {
  return get('/api/admin/videos', params, true);
}

async function reviewVideo(videoId, status) {
  return put(`/api/admin/videos/${videoId}/status`, { status }, true);
}

async function getAdminUsers(params = {}) {
  return get('/api/admin/users', params, true);
}

async function updateUserRole(userId, role) {
  return put(`/api/admin/users/${userId}/role`, { role }, true);
}

async function getAdminComments(params = {}) {
  return get('/api/admin/comments', params, true);
}

// ==================== 优惠券相关 ====================

async function getVideoCoupons(videoId) {
  return get(`/api/video/${videoId}/coupons`);
}

async function grabCoupon(couponId) {
  return post(`/api/coupon/${couponId}/grab`, {}, true);
}

async function getMyCoupons(params = {}) {
  return get('/api/user/coupons', params, true);
}

// ==================== 用户中心 ====================

async function getMyVideos(params = {}) {
  return get('/api/user/videos', params, true);
}

async function getMyFavorites(params = {}) {
  return get('/api/user/favorites', params, true);
}

async function getWatchHistory(params = {}) {
  return get('/api/user/history', params, true);
}

async function addWatchHistory(videoId) {
  return post('/api/user/history', { video_id: videoId }, true);
}

async function updateUserInfo(data) {
  return put('/api/user/info', data, true);
}

// ==================== 导出 ====================

window.API = {
  getToken, saveToken, removeToken,
  getUserInfo, saveUserInfo,
  isLoggedIn,
  normalizeFileUrl,
  request, get, post, put, del,
  sendCode, loginByPhone, loginByUsername,
  getUserInfoAPI, logout,
  getVideoList, getVideoDetail, uploadVideo, deleteVideo, updateVideo,
  likeVideo, unlikeVideo, favoriteVideo, unfavoriteVideo,
  searchVideo, increasePlayCount,
  postComment, getComments, likeComment, replyComment, deleteComment,
  getMyVideos, getMyFavorites,
  getWatchHistory, addWatchHistory,
  updateUserInfo,
  followUser, unfollowUser, getFollowingList, getFollowersList, getFollowingStatus,
  getNotifications, markNotificationRead, markAllNotificationsRead, getUnreadNotificationCount,
  getRecommendedVideos,
  getAdminStats, getAdminVideos, reviewVideo, getAdminUsers, updateUserRole, getAdminComments,
  getVideoCoupons, grabCoupon, getMyCoupons,
};

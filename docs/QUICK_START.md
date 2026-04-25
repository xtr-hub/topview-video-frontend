# 视频管理系统 - 快速对接指南

> 前后端对接必读

---

## 📋 对接清单

### 后端必须实现的功能

#### 1. 静态资源配置 ⭐⭐⭐

必须将上传目录暴露为 HTTP 可访问：

```java
// Spring Boot 示例
@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:D:/server/video-management/uploads/");
    }
}
```

**验证方式**：访问 `http://localhost:8086/uploads/test.mp4` 能下载文件

---

#### 2. 跨域配置（如前后端不同端口）

```java
// Spring Boot 示例
@Configuration
public class CorsConfig implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins("http://localhost:8080")
                .allowedMethods("GET", "POST", "PUT", "DELETE")
                .allowedHeaders("*")
                .allowCredentials(true);
    }
}
```

**验证方式**：前端能正常请求后端 API

---

#### 3. 用户模块接口

| 接口 | 优先级 | 说明 |
|------|--------|------|
| `POST /user/code` | 高 | 发送验证码 |
| `POST /user/login` | 高 | 登录（返回 JWT Token） |
| `GET /api/user/info` | 高 | 获取用户信息 |
| `PUT /api/user/info` | 中 | 更新用户信息 |

**JWT Token 要求**
- 有效期建议：7 天
- 载荷包含：`user_id`, `username`, `role`
- 返回格式：`{ code: 1, msg: "成功", data: "eyJ0eXAiOiJKV1Qi..." }`

---

#### 4. 视频模块接口

| 接口 | 优先级 | 说明 |
|------|--------|------|
| `GET /api/video/list` | 高 | 获取视频列表 |
| `GET /api/video/{id}` | 高 | 获取视频详情 |
| `POST /api/video/upload` | 高 | 上传视频 |
| `DELETE /api/video/{id}` | 高 | 删除视频 |
| `PUT /api/video/{id}` | 中 | 更新视频信息 |
| `POST /api/video/{id}/like` | 中 | 点赞视频 |
| `DELETE /api/video/{id}/like` | 中 | 取消点赞 |
| `POST /api/video/{id}/collect` | 低 | 收藏视频 |
| `DELETE /api/video/{id}/collect` | 低 | 取消收藏 |
| `GET /api/video/search` | 中 | 搜索视频 |
| `POST /api/video/{id}/play` | 中 | 增加播放量 |

**上传接口要点**
- 接收 `multipart/form-data`
- 参数：`video` (文件), `video_name` (文本), `video_cover` (文件), `remark` (文本)
- 自动获取视频时长和文件大小
- 返回保存后的文件路径（相对路径或 HTTP URL）

---

#### 5. 评论模块接口

| 接口 | 优先级 | 说明 |
|------|--------|------|
| `POST /api/video/{id}/comment` | 高 | 发表评论 |
| `GET /api/video/{id}/comments` | 高 | 获取评论列表 |
| `POST /api/comment/{id}/like` | 中 | 点赞评论 |
| `DELETE /api/comment/{id}` | 中 | 删除评论 |

**评论表建议结构**
```sql
create table comment(
  id bigint unsigned primary key AUTO_INCREMENT,
  video_id bigint unsigned not null,
  user_id bigint unsigned not null,
  content varchar(500) not null,
  parent_id bigint unsigned default null,
  liked_count bigint unsigned default 0,
  create_time timestamp default current_timestamp
);
```

---

#### 6. 管理后台接口（仅管理员）

| 接口 | 优先级 | 说明 |
|------|--------|------|
| `GET /api/admin/stats` | 中 | 统计数据 |
| `GET /api/admin/videos` | 中 | 视频管理 |
| `PUT /api/admin/videos/{id}/status` | 高 | 审核视频 |
| `GET /api/admin/users` | 低 | 用户管理 |
| `PUT /api/admin/users/{id}/role` | 中 | 修改角色 |
| `GET /api/admin/comments` | 低 | 评论管理 |

---

### 前端已实现的功能

✅ **用户模块**
- 手机号验证码登录
- 用户名密码登录
- 用户信息显示
- 个人中心

✅ **视频模块**
- 视频列表展示
- 视频详情播放
- 视频上传（拖拽 + 进度条）
- 点赞/收藏
- 搜索视频
- 观看历史

✅ **评论模块**
- 发表评论
- 评论列表
- 回复评论
- 点赞评论

✅ **增强功能**
- 暗色/亮色主题切换
- 响应式布局
- 观看历史
- 关注/粉丝/通知系统
- 优惠券抢购

---

## 🔧 对接步骤

### 步骤 1：配置后端地址

Vite 开发模式下已在 `vite.config.js` 配置代理，无需修改。

生产构建请编辑 `conf/nginx.conf` 中的 `proxy_pass` 地址。

### 步骤 2：配置静态资源

确保后端已配置静态文件服务，能访问上传的视频和封面。

### 步骤 3：测试登录

1. 打开前端页面（`http://localhost:8080`）
2. 点击登录
3. 使用用户名密码或手机号验证码登录
4. 检查浏览器 Console 是否有错误

### 步骤 4：测试上传

1. 登录后进入"上传"页面
2. 选择视频文件
3. 填写标题
4. 上传成功后检查数据库记录

### 步骤 5：测试播放

1. 在首页点击视频卡片
2. 检查视频是否能正常播放
3. 检查封面是否显示

---

## ⚠️ 常见问题

### 1. 视频无法播放

**可能原因**：
- 后端未配置静态资源
- 返回的是本地绝对路径（如 `D:/...`）
- CORS 跨域问题

**解决方法**：
```javascript
// 后端应该返回
{
  "video": "/uploads/video.mp4"  // ✅ 相对路径
}
// 或
{
  "video": "http://localhost:8086/uploads/video.mp4"  // ✅ 完整 URL
}
// 不要返回
{
  "video": "D:/server/video-management/uploads/video.mp4"  // ❌ 本地路径
}
```

### 2. 登录后请求失败

**可能原因**：
- Token 格式不对
- 请求头未包含 Authorization
- Token 解析失败

**正确格式**：
```
Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...
```

### 3. 上传失败

**检查项**：
- 后端是否接收 `multipart/form-data`
- 参数名是否正确（`video`, `video_name`, `video_cover`）
- 文件大小限制
- 文件类型限制

### 4. 跨域错误

**浏览器 Console 错误**：
```
Access to fetch at 'http://localhost:8086/...' from origin 'http://localhost:8080' has been blocked by CORS policy
```

**解决方法**：后端配置 CORS（见上文）

---

## 📊 数据库表结构

### video 表
```sql
create table video(
  id bigint unsigned primary key AUTO_INCREMENT,
  video varchar(2048) unique,           -- 视频文件路径
  video_cover varchar(2048),            -- 视频封面路径
  user_id bigint unsigned not null,     -- 上传用户 ID
  video_name varchar(255) not null,     -- 视频名称
  video_duration int unsigned not null default 0,  -- 视频时长 (秒)
  liked_count bigint unsigned default 0,           -- 点赞数
  comments_count bigint unsigned default 0,        -- 评论数
  status tinyint unsigned default 0,    -- 0-审核中，1-已发布，2-已下架
  play_count bigint unsigned default 0,            -- 播放量
  collection_count bigint unsigned default 0,      -- 收藏数
  forward_count bigint unsigned default 0,         -- 转发数
  video_size bigint unsigned not null default 0,   -- 视频大小 (字节)
  create_time timestamp default current_timestamp,
  update_time timestamp default current_timestamp on update current_timestamp
);
```

### user 表（参考）
```sql
create table user(
  id bigint unsigned primary key AUTO_INCREMENT,
  username varchar(50) unique,
  phone varchar(11) unique,
  password varchar(255),
  image varchar(255) default '',
  role tinyint unsigned default 0 comment '0-普通用户 1-管理员',
  create_time timestamp default current_timestamp,
  update_time timestamp default current_timestamp on update current_timestamp
);
```

### comment 表（参考）
```sql
create table comment(
  id bigint unsigned primary key AUTO_INCREMENT,
  video_id bigint unsigned not null,
  user_id bigint unsigned not null,
  content varchar(500) not null,
  parent_id bigint unsigned default null,
  liked_count bigint unsigned default 0,
  create_time timestamp default current_timestamp,
  index idx_video (video_id),
  index idx_user (user_id)
);
```

### collection 表（参考）
```sql
create table collection(
  id bigint unsigned primary key AUTO_INCREMENT,
  video_id bigint unsigned not null,
  user_id bigint unsigned not null,
  create_time timestamp default current_timestamp,
  unique key uk_video_user (video_id, user_id)
);
```

---

## 🚀 部署建议

### 开发环境
```bash
npm run dev    # Vite 开发服务器，自动热更新
```

### 生产环境
```bash
npm run build  # 构建到 html/ 目录
```
构建产物使用 Nginx 静态托管。

### Nginx 配置示例
```nginx
server {
    listen 80;
    server_name video.example.com;
    
    # 前端静态文件
    location / {
        root /var/www/video-frontend;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    # 后端 API 代理
    location /api/ {
        proxy_pass http://localhost:8086;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    # 上传文件
    location /uploads/ {
        alias /data/video-uploads/;
    }
}
```

---

## 📞 技术支持

遇到问题请检查：
1. 后端日志
2. 浏览器 Console
3. 网络请求（F12 Network 面板）
4. 数据库连接

---

**文档版本**: v1.1  
**最后更新**: 2026-04-26

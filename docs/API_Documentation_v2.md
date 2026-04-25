# 视频管理系统 API 接口文档 v2.1

> 基于实际数据库结构修订  
> 最后更新：2026-04-26

---

## 📋 目录

1. [通用说明](#通用说明)
2. [用户模块](#用户模块)
3. [视频模块](#视频模块)
4. [评论模块](#评论模块)
5. [管理后台](#管理后台)

---

## 通用说明

### 基础信息

- **Base URL**: `http://localhost:8086`
- **认证方式**: Bearer Token (JWT)
- **请求格式**: JSON / multipart/form-data
- **响应格式**: 
```json
{
  "code": 1,        // 1=成功，0=失败
  "msg": "success", // 响应消息
  "data": {}        // 响应数据
}
```

### 数据库结构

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

### 字段命名规范

| 数据库字段 | API 返回字段 | 说明 |
|-----------|-------------|------|
| `video_name` | `video_name` | 视频标题 |
| `video` | `video` | 视频文件路径 |
| `video_cover` | `video_cover` | 封面路径 |
| `video_duration` | `video_duration` | 时长（秒） |
| `video_size` | `video_size` | 文件大小（字节） |
| `play_count` | `play_count` | 播放量 |
| `liked_count` | `liked_count` | 点赞数 |
| `comments_count` | `comments_count` | 评论数 |
| `collection_count` | `collection_count` | 收藏数 |
| `forward_count` | `forward_count` | 转发数 |

---

## 用户模块

### 1.1 发送验证码

```
POST /user/code
```

**请求参数**
```json
{
  "phone": "13800138000"
}
```

**业务规则**
- 同一手机号 60 秒内只能发送一次
- 验证码有效期 5 分钟
- 验证码格式：6 位数字

**响应示例**
```json
{
  "code": 1,
  "msg": "发送成功",
  "data": null
}
```

---

### 1.2 手机号验证码登录

```
POST /user/login
```

**请求参数**
```json
{
  "phone": "13800138000",
  "code": "123456",
  "password": "123456"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | string | 是 | 手机号 |
| code | string | 是 | 验证码 |
| password | string | 否 | 密码（新用户自动注册时需要） |

**响应示例**
```json
{
  "code": 1,
  "msg": "登录成功",
  "data": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

---

### 1.3 用户名密码登录

```
POST /user/login
```

**请求参数**
```json
{
  "username": "admin",
  "password": "123456"
}
```

**响应示例**
```json
{
  "code": 1,
  "msg": "登录成功",
  "data": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

---

### 1.4 获取用户信息

```
GET /api/user/info
Authorization: Bearer {{token}}
```

**响应数据**
```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": 1,
    "username": "admin",
    "phone": "13800138000",
    "image": "",
    "role": 1,
    "create_time": "2026-01-01T12:00:00",
    "update_time": "2026-01-01T12:00:00"
  }
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| id | long | 用户 ID |
| username | string | 用户名 |
| phone | string | 手机号 |
| image | string | 头像 URL |
| role | int | 角色：0-普通用户 1-管理员 |
| create_time | string | 创建时间 |
| update_time | string | 更新时间 |

---

### 1.5 更新用户信息

```
PUT /api/user/info
Authorization: Bearer {{token}}
```

**请求参数**
```json
{
  "image": "http://example.com/new-avatar.jpg",
  "username": "newname"
}
```

---

### 1.5.1 上传头像

```
POST /api/user/avatar
Authorization: Bearer {{token}}
Content-Type: multipart/form-data
```

**请求参数（form-data）**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| avatar | file | 是 | 头像图片文件（JPG/PNG/GIF/WebP） |

**响应示例**
```json
{
  "code": 1,
  "msg": "上传成功",
  "data": {
    "image": "http://localhost:8086/uploads/avatar/xxx.jpg"
  }
}
```

---

### 1.6 获取我的视频列表

```
GET /api/user/videos?page=1&size=10&status=1
Authorization: Bearer {{token}}
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | int | 否 | 页码，默认 1 |
| size | int | 否 | 每页数量，默认 10 |
| status | int | 否 | 状态筛选：0-审核中 1-已发布 2-已下架 |

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": 1,
      "video_name": "我的视频",
      "video": "/uploads/video.mp4",
      "video_cover": "/uploads/cover.jpg",
      "video_duration": 180,
      "video_size": 10485760,
      "play_count": 1000,
      "liked_count": 100,
      "comments_count": 20,
      "collection_count": 50,
      "status": 1,
      "create_time": "2026-01-01T12:00:00"
    }
  ],
  "total": 10
}
```

---

### 1.7 获取我的收藏列表

```
GET /api/user/favorites?page=1&size=10
Authorization: Bearer {{token}}
```

---

### 1.8 关注用户

```
POST /api/user/{user_id}/follow
Authorization: Bearer {{token}}
```

**响应示例**
```json
{
  "code": 1,
  "msg": "关注成功",
  "data": {
    "is_following": true,
    "follower_count": 101
  }
}
```

---

### 1.9 取消关注

```
DELETE /api/user/{user_id}/follow
Authorization: Bearer {{token}}
```

---

### 1.10 获取关注列表

```
GET /api/user/following?page=1&size=20
Authorization: Bearer {{token}}
```

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": 2,
      "username": "UP主A",
      "image": "/uploads/avatar.jpg",
      "follower_count": 1000,
      "video_count": 50,
      "create_time": "2026-01-01T12:00:00"
    }
  ],
  "total": 25
}
```

---

### 1.11 获取粉丝列表

```
GET /api/user/followers?page=1&size=20
Authorization: Bearer {{token}}
```

---

### 1.12 关注状态查询

```
GET /api/user/{user_id}/follow/status
Authorization: Bearer {{token}}
```

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "is_following": true
  }
}
```

---

## 视频模块

### 2.1 获取视频列表

```
GET /api/video/list?page=1&size=12&sort=latest
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | int | 否 | 页码，默认 1 |
| size | int | 否 | 每页数量，默认 12 |
| sort | string | 否 | 排序：latest(最新)/hot(最热)/like(最多点赞) |

**响应数据**
```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": 1,
      "video": "/uploads/video.mp4",
      "video_cover": "/uploads/cover.jpg",
      "user_id": 1,
      "video_name": "精彩视频",
      "video_duration": 180,
      "liked_count": 500,
      "comments_count": 50,
      "status": 1,
      "play_count": 10000,
      "collection_count": 100,
      "forward_count": 0,
      "video_size": 10485760,
      "create_time": "2026-01-01T12:00:00",
      "update_time": "2026-01-01T12:00:00",
      "username": "UP 主",
      "user_image": "",
      "is_liked": false,
      "is_collected": false
    }
  ],
  "total": 100
}
```

**变更说明**
- ❌ 删除了 `category` 参数（数据库无此字段）
- ❌ 删除了返回字段 `title` → 改为 `video_name`
- ❌ 删除了返回字段 `cover` → 改为 `video_cover`
- ❌ 删除了返回字段 `url` → 改为 `video`
- ❌ 删除了返回字段 `playCount` → 改为 `play_count`
- ❌ 删除了返回字段 `likeCount` → 改为 `liked_count`
- ❌ 删除了返回字段 `favoriteCount` → 改为 `collection_count`
- ❌ 删除了返回字段 `commentCount` → 改为 `comments_count`
- ❌ 删除了返回字段 `description`（数据库无此字段）
- ❌ 删除了返回字段 `author` 对象（改为扁平字段 `user_id`, `username`）

---

### 2.2 获取视频详情

```
GET /api/video/{video_id}
Authorization: Bearer {{token}}
```

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": 1,
    "video": "/uploads/video.mp4",
    "video_cover": "/uploads/cover.jpg",
    "user_id": 1,
    "video_name": "视频标题",
    "video_duration": 180,
    "liked_count": 500,
    "comments_count": 50,
    "status": 1,
    "play_count": 10000,
    "collection_count": 100,
    "forward_count": 10,
    "video_size": 10485760,
    "create_time": "2026-01-01T12:00:00",
    "update_time": "2026-01-01T12:00:00",
    "username": "UP 主",
    "user_image": "",
    "is_liked": false,
    "is_collected": false
  }
}
```

---

### 2.3 上传视频 ⭐

```
POST /api/video/upload
Authorization: Bearer {{token}}
Content-Type: multipart/form-data
```

**请求参数（form-data）**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| video | file | 是 | 视频文件（MP4/AVI/MOV/MKV/WebM） |
| video_name | string | 是 | 视频标题（最多 255 字符） |
| video_cover | file | 否 | 封面图片（JPG/PNG） |
| remark | string | 否 | 备注 |

**响应示例**
```json
{
  "code": 1,
  "msg": "上传成功",
  "data": {
    "id": 1,
    "video": "/uploads/2026/04/19/xxx.mp4",
    "video_cover": "/uploads/2026/04/19/xxx.jpg",
    "user_id": 1,
    "video_name": "我的视频",
    "video_duration": 180,
    "liked_count": 0,
    "comments_count": 0,
    "status": 0,
    "play_count": 0,
    "collection_count": 0,
    "forward_count": 0,
    "video_size": 10485760,
    "create_time": "2026-04-19T14:00:00",
    "update_time": "2026-04-19T14:00:00"
  }
}
```

**变更说明**
- ❌ 删除了 `description` 参数（数据库无此字段）
- ❌ 删除了 `category` 参数（数据库无此字段）
- ❌ 删除了 `tags` 参数（数据库无此字段）
- ✅ 参数名改为 `video_name` 与数据库一致

---

### 2.4 删除视频

```
DELETE /api/video/{video_id}
Authorization: Bearer {{token}}
```

**业务规则**
- 只能删除自己的视频
- 管理员可以删除任何视频
- 同时删除物理文件

---

### 2.5 更新视频信息

```
PUT /api/video/{video_id}
Authorization: Bearer {{token}}
Content-Type: application/json
```

**请求参数**
```json
{
  "video_name": "新的视频标题",
  "video_cover": "/uploads/new-cover.jpg"
}
```

---

### 2.6 点赞视频

```
POST /api/video/{video_id}/like
Authorization: Bearer {{token}}
```

**响应示例**
```json
{
  "code": 1,
  "msg": "点赞成功",
  "data": {
    "is_liked": true,
    "liked_count": 501
  }
}
```

---

### 2.7 取消点赞

```
DELETE /api/video/{video_id}/like
Authorization: Bearer {{token}}
```

---

### 2.8 收藏视频

```
POST /api/video/{video_id}/collect
Authorization: Bearer {{token}}
```

---

### 2.9 取消收藏

```
DELETE /api/video/{video_id}/collect
Authorization: Bearer {{token}}
```

---

### 2.10 搜索视频

```
GET /api/video/search?keyword=keyword&page=1&size=12
```

**说明**
- 只搜索已发布视频（status=1）
- 支持模糊匹配 `video_name`

---

### 2.11 增加播放量

```
POST /api/video/{video_id}/play
```

**说明**
- 用户观看视频时调用
- 每次调用 `play_count` + 1
- 需要防刷（同一用户短时间内只计一次）

---

### 2.12 推荐视频

```
GET /api/video/recommend?page=1&size=10
```

**说明**
- 返回推荐视频列表，基于用户观看历史和热门视频
- 未登录用户返回热门视频列表

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": 1,
      "video": "/uploads/video.mp4",
      "video_cover": "/uploads/cover.jpg",
      "user_id": 1,
      "video_name": "精彩视频",
      "video_duration": 180,
      "liked_count": 500,
      "comments_count": 0,
      "status": 1,
      "play_count": 10000,
      "collection_count": 100,
      "forward_count": 0,
      "video_size": 10485760,
      "create_time": "2026-01-01T12:00:00",
      "update_time": "2026-01-01T12:00:00",
      "username": "UP 主",
      "user_image": "",
      "is_liked": false,
      "is_collected": false
    }
  ]
}
```

---

### 3.1 获取通知列表

```
GET /api/notifications?page=1&size=20&type=system
Authorization: Bearer {{token}}
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | int | 否 | 页码，默认 1 |
| size | int | 否 | 每页数量，默认 20 |
| type | string | 否 | 类型筛选：system(系统)/follow(关注)/video(视频更新) |

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": 1,
      "type": "video",
      "title": "你关注的UP主发布了新视频",
      "content": "UP主A 发布了《新视频标题》",
      "video_id": 10,
      "user_id": 2,
      "is_read": false,
      "create_time": "2026-04-24T10:00:00"
    }
  ],
  "total": 5,
  "unread_count": 3
}
```

---

### 3.2 标记通知已读

```
POST /api/notifications/{notification_id}/read
Authorization: Bearer {{token}}
```

---

### 3.3 全部标记已读

```
POST /api/notifications/read-all
Authorization: Bearer {{token}}
```

---

### 3.4 获取未读通知数

```
GET /api/notifications/unread-count
Authorization: Bearer {{token}}
```

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "unread_count": 5
  }
}
```

---

## 优惠券模块

### 3.5 获取视频可用优惠券

```
GET /api/video/{video_id}/coupons
```

**说明**
- 获取指定视频下方可抢购的优惠券列表
- 返回优惠券信息（名称、折扣、库存、是否已领取等）

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": 1,
      "name": "新用户专属券",
      "discount": 10,
      "discount_type": "amount",
      "min_amount": 50,
      "total_stock": 1000,
      "remaining_stock": 520,
      "is_grabbed": false,
      "expire_time": "2026-05-01T23:59:59"
    }
  ]
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| id | long | 优惠券 ID |
| name | string | 优惠券名称 |
| discount | int | 折扣值（金额或百分比） |
| discount_type | string | 类型：amount(减免金额) / percent(折扣百分比) |
| min_amount | int | 最低消费金额 |
| total_stock | int | 总库存 |
| remaining_stock | int | 剩余库存 |
| is_grabbed | boolean | 当前用户是否已领取 |
| expire_time | string | 过期时间 |

---

### 3.6 抢购优惠券

```
POST /api/coupon/{coupon_id}/grab
Authorization: Bearer {{token}}
```

**说明**
- 每人每张优惠券只能领取一次（后端校验）
- 库存为 0 时不可领取
- 库存有限，先领先得

**成功响应**
```json
{
  "code": 1,
  "msg": "抢购成功",
  "data": {
    "remaining_stock": 519
  }
}
```

**失败响应（已领取）**
```json
{
  "code": 0,
  "msg": "您已领取过该优惠券",
  "data": null
}
```

**失败响应（库存不足）**
```json
{
  "code": 0,
  "msg": "优惠券已抢完",
  "data": null
}
```

---

### 3.7 获取我的优惠券

```
GET /api/user/coupons?status=unused&page=1&size=10
Authorization: Bearer {{token}}
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | string | 否 | 状态筛选：unused(未使用)/used(已使用)/expired(已过期) |
| page | int | 否 | 页码 |
| size | int | 否 | 每页数量 |

---

### 3.8 获取观看历史

```
GET /api/user/history?page=1&size=20
Authorization: Bearer {{token}}
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | int | 否 | 页码，默认 1 |
| size | int | 否 | 每页数量，默认 20 |

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": 1,
      "video": "/uploads/video.mp4",
      "video_cover": "/uploads/cover.jpg",
      "user_id": 1,
      "video_name": "视频标题",
      "video_duration": 180,
      "liked_count": 500,
      "comments_count": 50,
      "status": 1,
      "play_count": 10000,
      "collection_count": 100,
      "forward_count": 0,
      "video_size": 10485760,
      "create_time": "2026-01-01T12:00:00",
      "update_time": "2026-01-01T12:00:00",
      "username": "UP 主",
      "user_image": ""
    }
  ],
  "total": 10
}
```

---

### 3.9 添加观看记录

```
POST /api/user/history
Authorization: Bearer {{token}}
```

**请求参数**
```json
{
  "video_id": 1
}
```

**说明**
- 用户开始观看视频时调用
- 同一视频短时间内重复记录会被后端去重

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": null
}
```

---

## 评论模块

### 4.1 发表评论

```
POST /api/video/{video_id}/comment
Authorization: Bearer {{token}}
Content-Type: application/json
```

**请求参数**
```json
{
  "content": "这是评论内容"
}
```

---

### 4.1.1 回复评论

```
POST /api/video/{video_id}/comment/reply
Authorization: Bearer {{token}}
Content-Type: application/json
```

**请求参数**
```json
{
  "content": "回复内容",
  "parent_id": 1
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| content | string | 是 | 回复内容 |
| parent_id | long | 是 | 被回复的评论 ID |

---

### 4.2 获取评论列表

```
GET /api/video/{video_id}/comments?page=1&size=20
```

**响应数据**
```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": 1,
      "content": "这是评论内容",
      "user_id": 1,
      "username": "用户名",
      "user_image": "",
      "parent_id": null,
      "create_time": "2026-01-01T12:00:00"
    }
  ],
  "total": 50
}
```

---

### 4.3 点赞评论

```
POST /api/comment/{comment_id}/like
Authorization: Bearer {{token}}
```

---

### 4.4 删除评论

```
DELETE /api/comment/{comment_id}
Authorization: Bearer {{token}}
```

---

## 管理后台

### 5.1 获取统计数据

```
GET /api/admin/stats
Authorization: Bearer {{token}}
```

**需要管理员权限**

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "video_count": 100,
    "user_count": 500,
    "comment_count": 2000,
    "total_play_count": 1000000
  }
}
```

---

### 5.2 视频管理列表

```
GET /api/admin/videos?page=1&size=10&status=0&keyword=
Authorization: Bearer {{token}}
```

---

### 5.3 审核视频

```
PUT /api/admin/videos/{video_id}/status
Authorization: Bearer {{token}}
Content-Type: application/json
```

**请求参数**
```json
{
  "status": 1
}
```

| status | 说明 |
|--------|------|
| 1 | 通过（已发布） |
| 2 | 拒绝（已下架） |

---

### 5.4 用户管理列表

```
GET /api/admin/users?page=1&size=10&keyword=
Authorization: Bearer {{token}}
```

---

### 5.5 修改用户角色

```
PUT /api/admin/users/{user_id}/role
Authorization: Bearer {{token}}
Content-Type: application/json
```

**请求参数**
```json
{
  "role": 1
}
```

---

### 5.6 评论管理列表

```
GET /api/admin/comments?page=1&size=10&keyword=
Authorization: Bearer {{token}}
```

---

## 📝 修订记录

### v2.1 (2026-04-26)

**新增接口**
1. 用户头像上传 — `POST /api/user/avatar`
2. 观看历史 — `GET /api/user/history`、`POST /api/user/history`
3. 视频列表返回 `is_liked`、`is_collected`、`user_image` 字段

**字段变更**
- 用户信息接口 `avatar` → `image`
- 视频详情中 `user_avatar` → `user_image`

---

### v2.0 (2026-04-19)

**主要变更**

1. **字段命名统一** - 所有返回字段与数据库字段名保持一致（snake_case）
2. **删除不支持的字段** - 移除数据库不存在的字段（category, description, tags）
3. **简化上传接口** - 只保留必要参数（video_name, video, video_cover）
4. **新增管理接口** - 补充完整的后台管理接口
5. **新增辅助接口** - 视频更新、播放量统计等

**不兼容变更**

| 原字段 | 新字段 | 说明 |
|--------|--------|------|
| title | video_name | 视频标题 |
| url | video | 视频文件路径 |
| cover | video_cover | 封面路径 |
| playCount | play_count | 播放量 |
| likeCount | liked_count | 点赞数 |
| commentCount | comments_count | 评论数 |
| favoriteCount | collection_count | 收藏数 |
| author | user_id, username | 作者信息（扁平化） |

---

## 🔧 前端对接说明

### URL 处理

后端应返回相对路径或完整 HTTP URL，不要返回本地绝对路径：

```javascript
// ✅ 推荐
{
  "video": "/uploads/video.mp4",
  "video_cover": "/uploads/cover.jpg"
}

// ✅ 也可以
{
  "video": "http://localhost:8086/uploads/video.mp4",
  "video_cover": "http://localhost:8086/uploads/cover.jpg"
}

// ❌ 不要返回
{
  "video": "D:/server/video-management/uploads/video.mp4"
}
```

### 前端 API 配置

```javascript
const API = {
  baseURL: 'http://localhost:8086',
  
  // 规范化 URL 处理
  normalizeUrl(path) {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    return `${this.baseURL}${path.startsWith('/') ? path : '/' + path}`;
  }
};
```

---

**文档版本**: v2.1  
**最后更新**: 2026-04-26

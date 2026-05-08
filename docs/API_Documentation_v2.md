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
  "code": 1,                         // 1=成功，0=失败
  "msg": "success",                  // 响应消息
  "data": {                          // 响应数据
    "total": 100,                    // 分页接口专属：数据总条数
    "records": [...]                 // 分页接口专属：数据列表
  }
}
```

**非分页接口** `data` 为单个对象或数组，无 `total` / `records` 包装。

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

| 数据库字段 | 后端返回 (camelCase) | 前端使用 (snake_case) | 说明 |
|-----------|----------------------|----------------------|------|
| `video_name` | `videoName` | `video_name` | 视频标题 |
| `video` | `video` | `video` | 视频文件路径 |
| `video_cover` | `videoCover` | `video_cover` | 封面路径 |
| `video_duration` | `videoDuration` | `video_duration` | 时长（秒） |
| `video_size` | `videoSize` | `video_size` | 文件大小（字节） |
| `play_count` | `playCount` | `play_count` | 播放量 |
| `liked_count` | `likedCount` | `liked_count` | 点赞数 |
| `comments_count` | `commentsCount` | `comments_count` | 评论数 |
| `collection_count` | `collectionCount` | `collection_count` | 收藏数 |
| `forward_count` | `forwardCount` | `forward_count` | 转发数 |
| `user_id` | `userId` | `user_id` | 用户 ID |
| `user_image` | `userImage` | `user_image` | 头像 URL |
| `create_time` | `createTime` | `create_time` | 创建时间 |
| `update_time` | `updateTime` | `update_time` | 更新时间 |
| `is_liked` | `isLike` | `is_liked` | 是否已点赞 |
| `is_collected` | `isCollected` | `is_collected` | 是否已收藏 |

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
  "data": {
    "total": 10,
    "records": [
      {
        "id": 1,
        "video": "http://localhost:8086/uploads/video.mp4",
        "videoCover": "http://localhost:8086/uploads/cover.jpg",
        "userId": 1,
        "videoName": "我的视频",
        "videoDuration": 180,
        "videoSize": 10485760,
        "playCount": 1000,
        "likedCount": 100,
        "commentsCount": 20,
        "collectionCount": 50,
        "status": 1,
        "createTime": [2026, 1, 1, 12, 0, 0],
        "updateTime": [2026, 1, 1, 12, 0, 0],
        "username": null,
        "userImage": null,
        "isLike": false,
        "isCollected": false
      }
    ]
  }
}
```

---

### 1.7 获取我的收藏列表

```
GET /api/user/favorites?page=1&size=10
Authorization: Bearer {{token}}
```

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "total": 10,
    "records": [
      {
        "id": 1,
        "video": "http://localhost:8086/uploads/video.mp4",
        "videoCover": "http://localhost:8086/uploads/cover.jpg",
        "userId": 1,
        "videoName": "精彩视频",
        "videoDuration": 180,
        "likedCount": 500,
        "commentsCount": 50,
        "status": 1,
        "playCount": 10000,
        "collectionCount": 100,
        "forwardCount": 0,
        "videoSize": 10485760,
        "createTime": [2026, 1, 1, 12, 0, 0],
        "updateTime": [2026, 1, 1, 12, 0, 0],
        "username": null,
        "userImage": null,
        "isLike": false,
        "isCollected": true
      }
    ]
  }
}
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
  "data": {
    "total": 25,
    "records": [
      {
        "id": 2,
        "username": "UP主A",
        "image": "http://localhost:8086/uploads/avatar.jpg",
        "followerCount": 1000,
        "videoCount": 50,
        "createTime": [2026, 1, 1, 12, 0, 0]
      }
    ]
  }
}
```

---

### 1.11 获取粉丝列表

```
GET /api/user/followers?page=1&size=20
Authorization: Bearer {{token}}
```

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "total": 100,
    "records": [
      {
        "id": 3,
        "username": "粉丝B",
        "image": "http://localhost:8086/uploads/avatar.jpg",
        "followerCount": 50,
        "videoCount": 10,
        "createTime": [2026, 1, 1, 12, 0, 0]
      }
    ]
  }
}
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
  "data": {
    "total": 100,
    "records": [
      {
        "id": 1,
        "video": "http://localhost:8086/uploads/video.mp4",
        "videoCover": "http://localhost:8086/uploads/cover.jpg",
        "userId": 1,
        "videoName": "精彩视频",
        "videoDuration": 180,
        "likedCount": 500,
        "commentsCount": 50,
        "status": 1,
        "playCount": 10000,
        "collectionCount": 100,
        "forwardCount": 0,
        "videoSize": 10485760,
        "createTime": [2026, 1, 1, 12, 0, 0],
        "updateTime": [2026, 1, 1, 12, 0, 0],
        "username": null,
        "userImage": null,
        "isLike": false,
        "isCollected": false
      }
    ]
  }
}
```

**变更说明**
- ❌ 删除了 `category` 参数（数据库无此字段）
- 后端返回 camelCase 字段名（如 `videoName`、`videoCover`、`playCount`），前端通过 API 层统一转换为 snake_case 供业务代码使用
- 分页数据包装在 `data.records` 数组中，`data.total` 为总数，前端 API 层自动展平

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
    "video": "http://localhost:8086/uploads/video.mp4",
    "videoCover": "http://localhost:8086/uploads/cover.jpg",
    "userId": 1,
    "videoName": "视频标题",
    "videoDuration": 180,
    "likedCount": 500,
    "commentsCount": 50,
    "status": 1,
    "playCount": 10000,
    "collectionCount": 100,
    "forwardCount": 10,
    "videoSize": 10485760,
    "createTime": [2026, 1, 1, 12, 0, 0],
    "updateTime": [2026, 1, 1, 12, 0, 0],
    "username": null,
    "userImage": null,
    "isLike": false,
    "isCollected": false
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
    "video": "http://localhost:8086/uploads/video/xxx.mp4",
    "videoCover": "http://localhost:8086/uploads/image/xxx.jpg",
    "userId": 1,
    "videoName": "我的视频",
    "videoDuration": 180,
    "likedCount": 0,
    "commentsCount": 0,
    "status": 0,
    "playCount": 0,
    "collectionCount": 0,
    "forwardCount": 0,
    "videoSize": 10485760,
    "createTime": [2026, 4, 19, 14, 0, 0],
    "updateTime": [2026, 4, 19, 14, 0, 0],
    "username": null,
    "userImage": null,
    "isLike": null,
    "isCollected": null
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

**响应示例**
```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "total": 30,
    "records": [
      {
        "id": 1,
        "video": "http://localhost:8086/uploads/video.mp4",
        "videoCover": "http://localhost:8086/uploads/cover.jpg",
        "userId": 1,
        "videoName": "关键词相关视频",
        "videoDuration": 180,
        "likedCount": 500,
        "commentsCount": 50,
        "status": 1,
        "playCount": 10000,
        "collectionCount": 100,
        "forwardCount": 0,
        "videoSize": 10485760,
        "createTime": [2026, 1, 1, 12, 0, 0],
        "updateTime": [2026, 1, 1, 12, 0, 0],
        "username": null,
        "userImage": null,
        "isLike": false,
        "isCollected": false
      }
    ]
  }
}
```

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
  "data": {
    "total": 50,
    "records": [
      {
        "id": 1,
        "video": "http://localhost:8086/uploads/video.mp4",
        "videoCover": "http://localhost:8086/uploads/cover.jpg",
        "userId": 1,
        "videoName": "精彩视频",
        "videoDuration": 180,
        "likedCount": 500,
        "commentsCount": 0,
        "status": 1,
        "playCount": 10000,
        "collectionCount": 100,
        "forwardCount": 0,
        "videoSize": 10485760,
        "createTime": [2026, 1, 1, 12, 0, 0],
        "updateTime": [2026, 1, 1, 12, 0, 0],
        "username": null,
        "userImage": null,
        "isLike": false,
        "isCollected": false
      }
    ]
  }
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
  "data": {
    "total": 5,
    "records": [
      {
        "id": 1,
        "type": "video",
        "title": "你关注的UP主发布了新视频",
        "content": "UP主A 发布了《新视频标题》",
        "videoId": 10,
        "userId": 2,
        "isRead": false,
        "createTime": [2026, 4, 24, 10, 0, 0]
      }
    ],
    "unreadCount": 3
  }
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
    "unreadCount": 5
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
  "data": {
    "total": 10,
    "records": [
      {
        "id": 1,
        "video": "http://localhost:8086/uploads/video.mp4",
        "videoCover": "http://localhost:8086/uploads/cover.jpg",
        "userId": 1,
        "videoName": "视频标题",
        "videoDuration": 180,
        "likedCount": 500,
        "commentsCount": 50,
        "status": 1,
        "playCount": 10000,
        "collectionCount": 100,
        "forwardCount": 0,
        "videoSize": 10485760,
        "createTime": [2026, 1, 1, 12, 0, 0],
        "updateTime": [2026, 1, 1, 12, 0, 0],
        "username": null,
        "userImage": null,
        "isLike": null,
        "isCollected": null
      }
    ]
  }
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
  "data": {
    "total": 50,
    "records": [
      {
        "id": 1,
        "content": "这是评论内容",
        "userId": 1,
        "username": "用户名",
        "userImage": "",
        "likedCount": 10,
        "parentId": null,
        "createTime": [2026, 1, 1, 12, 0, 0]
      }
    ]
  }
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

### v2.2 (2026-05-07)

**响应格式统一调整为 MyBatis-Plus 分页格式**

1. **分页响应结构**: 分页接口的 `data` 为对象 `{ total, records }`，不再直接返回数组 + 顶层 `total`
2. **字段命名**: 后端返回 camelCase（`videoName`, `videoCover`, `playCount`），前端 API 层自动转换为 snake_case
3. **时间格式**: `createTime` / `updateTime` 返回数组 `[年, 月, 日, 时, 分, 秒]`，前端 API 层自动转换为 ISO 字符串
4. **前端适配**: `src/lib/api.js` 新增 `normalizeResponse()` 层，业务代码无需修改

---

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

1. **删除不支持的字段** - 移除数据库不存在的字段（category, description, tags）
2. **简化上传接口** - 只保留必要参数（video_name, video, video_cover）
3. **新增管理接口** - 补充完整的后台管理接口
4. **新增辅助接口** - 视频更新、播放量统计等

**不兼容变更**

| 原字段 | 新字段 | 说明 |
|--------|--------|------|
| title | videoName | 视频标题 |
| url | video | 视频文件路径 |
| cover | videoCover | 封面路径 |
| author 对象 | userId, username | 作者信息（扁平化） |

---

## 🔧 前端对接说明

### 响应格式

后端分页接口返回 **MyBatis-Plus** 标准分页格式：

```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "total": 100,
    "records": [ ... ]
  }
}
```

非分页接口 `data` 为单个对象或 `null`。

### 字段命名

后端统一使用 **camelCase**（驼峰命名），前端 `src/lib/api.js` 内置 `normalizeResponse()` 层自动转换为 **snake_case**（下划线命名），业务代码直接使用下划线风格即可。

### 时间格式

`createTime` / `updateTime` 等时间字段返回 JSON 数组格式 `[年, 月, 日, 时, 分, 秒]`，前端 API 层自动转换为 ISO 8601 字符串（如 `2026-04-22T12:02:28`），可直接用于 `Date` 构造函数。

### URL 处理

后端应返回相对路径或完整 HTTP URL，不要返回本地绝对路径：

```javascript
// ✅ 推荐 — 后端返回相对路径
{
  "video": "/uploads/video.mp4",
  "videoCover": "/uploads/cover.jpg"
}

// ✅ 也可以 — 完整 HTTP URL
{
  "video": "http://localhost:8086/uploads/video.mp4",
  "videoCover": "http://localhost:8086/uploads/cover.jpg"
}

// ❌ 不要返回本地文件系统路径
{
  "video": "D:/server/video-management/uploads/video.mp4"
}
```

### 前端 API 层自动转换

`src/lib/api.js` 内置 `normalizeResponse()` 函数，自动处理：

1. **分页结构展平**: `{ data: { total, records: [...] } }` → `{ data: [...], total: N }`
2. **camelCase → snake_case**: `videoCover` → `video_cover`，`playCount` → `play_count`
3. **数组日期转换**: `[2026, 4, 22, 12, 2, 28]` → `"2026-04-22T12:02:28"`

业务代码无需关心后端实际格式，直接使用 snake_case 字段和扁平 `data` 数组即可。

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

**文档版本**: v2.2  
**最后更新**: 2026-05-07

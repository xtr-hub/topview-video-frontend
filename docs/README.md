# 视频管理系统

## 技术栈

- **前端**: 原生 JavaScript (ES Modules)，无框架
- **构建**: Vite 6
- **部署**: Nginx（端口 8080）
- **后端**: Spring Boot（端口 8086）
- **认证**: JWT Bearer Token

## 目录结构

```
video-management/
├── src/                          # 前端源码（开发阶段）
│   ├── index.html                # 首页入口
│   ├── main.js                   # 首页逻辑（视频列表滚动加载）
│   ├── style.css                 # 全局样式
│   ├── lib/
│   │   ├── api.js                # API 请求封装（fetch、token、各模块接口）
│   │   └── common.js             # 通用工具（Toast、格式化、视频卡片组件等）
│   ├── pages/                    # 页面 HTML + JS
│   │   ├── login.html / login.js
│   │   ├── user-center.html / user-center.js
│   │   ├── video-play.html / video-play.js
│   │   └── video-upload.html / video-upload.js
│   ├── pages-css/                # 各页面独立样式
│   │   ├── home.css
│   │   ├── login.css
│   │   ├── user.css
│   │   ├── video-play.css
│   │   └── video.css
│   └── assets/images/            # 静态资源（默认头像等）
│
├── html/                         # Vite 构建产物（部署用）
│
├── docs/                         # 项目文档
│   ├── API_Documentation_v2.md   # 接口文档（v2.1）
│   ├── openapi.yaml              # OpenAPI 规范（用于导入 Postman）
│   ├── QUICK_START.md            # 快速开始指南
│   ├── DEPLOY.md                 # 部署文档
│   └── README.md                 # 本文件
│
├── vite.config.js                # Vite 配置（root: src, 代理到 :8086）
├── package.json                  # 项目依赖清单
├── package-lock.json             # 依赖锁定文件（确保安装版本一致）
├── .gitignore                    # Git 忽略规则
├── conf/nginx.conf               # Nginx 配置
├── conf/mime.types               # MIME 类型
├── nginx.exe                     # Nginx Windows 二进制
├── logs/                         # Nginx 日志
│   ├── access.log
│   ├── error.log
│   └── nginx.pid
└── temp/                         # Nginx 临时目录
```

## 使用方法

### 开发模式

```bash
npm run dev
```

Vite 开发服务器启动在 `http://localhost:8080`，支持热更新。

### 构建

```bash
npm run build
```

构建产物输出到 `html/` 目录。

### 生产部署

双击 `启动视频管理系统.bat` 启动 Nginx。

访问：`http://localhost:8080`

停止：关闭启动窗口或任务管理器结束 nginx 进程。

## 配置

### 修改端口

编辑 `conf/nginx.conf`，修改 `listen` 端口号。

### 修改 API 代理地址

编辑 `conf/nginx.conf`，修改 `proxy_pass` 地址。默认代理到：`http://localhost:8086`。

### Vite 开发代理

`vite.config.js` 中已配置：

```js
server: {
  proxy: {
    '/api': 'http://localhost:8086',
    '/user': 'http://localhost:8086',
  }
}
```

所有 `/api` 和 `/user` 开头的请求都会转发到后端。

## 模块说明

| 模块 | 入口文件 | 说明 |
|------|---------|------|
| 首页 | `src/main.js` | 视频列表滚动加载、搜索、排序 |
| 登录 | `src/pages/login.js` | 手机号验证码登录、用户名密码登录 |
| 视频播放 | `src/pages/video-play.js` | 视频详情、评论、点赞、收藏、关注、优惠券 |
| 用户中心 | `src/pages/user-center.js` | 个人信息、我的视频、收藏、关注、粉丝、设置、更换头像 |
| 视频上传 | `src/pages/video-upload.js` | 视频上传（支持进度条） |
| 公共模块 | `src/lib/common.js` | Toast、格式化、视频卡片组件、暗色/亮色主题切换 |
| API 封装 | `src/lib/api.js` | 所有后端接口调用 |

## 后端接口概览

详见 `API_Documentation_v2.md` 或导入 `openapi.yaml` 到 Postman。

| 模块 | 接口数 | 说明 |
|------|--------|------|
| 用户 | 10+ | 验证码、登录、信息、视频、收藏、关注、粉丝、观看历史、头像上传 |
| 视频 | 12 | 列表（滚动分页）、详情、上传、删除、更新、点赞、收藏、搜索、播放量、推荐 |
| 通知 | 4 | 列表、标记已读、全部已读、未读计数 |
| 优惠券 | 3 | 获取可用优惠券、抢购、我的优惠券 |
| 评论 | 5 | 发表、回复、列表、点赞、删除 |
| 管理后台 | 6 | 统计、视频管理、审核、用户管理、角色修改、评论管理 |

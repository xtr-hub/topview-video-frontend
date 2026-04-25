# 视频管理系统 - 部署说明

## 开发模式

```bash
npm run dev
```

Vite 开发服务器启动在 `http://localhost:8080`，支持热更新。自动代理 `/api` 和 `/user` 到后端 `:8086`。

## 构建部署

```bash
npm run build
```

构建产物输出到 `html/` 目录，使用 Nginx 托管即可。

## Nginx 配置（生产环境）

`conf/nginx.conf` 已配置：
- 静态文件指向 `html/`
- `/api/` 和 `/user/` 代理到 `http://localhost:8086`
- `/uploads/` 静态资源访问

## 启动/停止 Nginx

```bash
# 启动
nginx.exe

# 停止
nginx.exe -s stop

# 重载配置
nginx.exe -s reload
```

## 访问地址

- 首页：`http://localhost:8080/`
- 登录：`http://localhost:8080/pages/login.html`
- 视频播放：`http://localhost:8080/pages/video-play.html?id=xxx`
- 用户中心：`http://localhost:8080/pages/user-center.html`
- 视频上传：`http://localhost:8080/pages/video-upload.html`

## 注意事项

1. 确保 8080 端口未被占用
2. 后端服务需运行在 8086 端口
3. 上传的视频/封面需通过静态资源或后端返回 HTTP 可访问路径

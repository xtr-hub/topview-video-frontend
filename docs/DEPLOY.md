# 视频管理系统 - 部署说明

## 技术栈

- **前端**: 原生 JavaScript (ES Modules)
- **构建**: Vite 6
- **部署**: Nginx Windows（端口 8080）
- **后端**: Spring Boot（端口 8086）

## 快速开始

### 1. 安装依赖（首次运行）

```bash
npm install
```

### 2. 开发模式

```bash
npm run dev
```

Vite 开发服务器启动在 `http://localhost:8080`，支持热更新。自动代理 `/api` 和 `/user` 到后端 `:8086`。

### 3. 构建生产版本

```bash
npm run build
```

构建产物输出到 `html/` 目录。每次构建会自动清空旧文件。

### 4. 使用 Nginx 部署

确保后端（`:8086`）已启动，然后启动 Nginx：

```bash
nginx.exe
```

## Nginx 配置说明

`conf/nginx.conf` 已配置：
- `root` 指向 `html/` 目录（构建产物）
- `/api/` 和 `/user/` 代理到 `http://localhost:8086`
- `/uploads/` 静态资源访问（上传的视频和封面）

## Nginx 操作

```bash
# 启动
nginx.exe

# 停止
nginx.exe -s stop

# 重载配置（不中断请求）
nginx.exe -s reload

# 查看配置是否正确
nginx.exe -t
```

## 访问地址

| 页面 | URL |
|------|-----|
| 首页 | `http://localhost:8080/` |
| 登录 | `http://localhost:8080/pages/login.html` |
| 视频播放 | `http://localhost:8080/pages/video-play.html?id=xxx` |
| 用户中心 | `http://localhost:8080/pages/user-center.html` |
| 视频上传 | `http://localhost:8080/pages/video-upload.html` |

## 注意事项

1. 确保 8080 端口未被占用
2. 后端服务需运行在 8086 端口
3. 上传的视频/封面需通过后端静态资源服务可访问（如 Spring Boot 的 `WebMvcConfigurer` 配置）
4. 生产环境建议关闭 Vite 开发模式，仅使用 Nginx 托管 `html/` 目录

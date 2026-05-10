import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: 'src/index.html',
        login: 'src/pages/login.html',
        'video-upload': 'src/pages/video-upload.html',
        'user-center': 'src/pages/user-center.html',
        'video-play': 'src/pages/video-play.html',
        admin: 'src/pages/admin.html',
        notifications: 'src/pages/notifications.html',
      },
    },
  },
  server: {
    port: 8080,
    host: true,
    proxy: {
      '/api': 'http://localhost:8086',
      '/user': 'http://localhost:8086',
      '/uploads': 'http://localhost:8086',
    },
  },
});

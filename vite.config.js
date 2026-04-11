import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        demo: 'demo.html',
        minor: 'minor-review.html',
        moderator: 'moderator-view.html',
      },
    },
  },
});

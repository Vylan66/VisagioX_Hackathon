import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        minor: 'minor-review.html',
        moderator: 'moderator-view.html',
      },
    },
  },
});

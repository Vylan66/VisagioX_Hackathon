import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  publicDir: '../data',
  resolve: {
    alias: {
      '@huggingface/transformers': resolve('./node_modules/@huggingface/transformers'),
    },
  },
})

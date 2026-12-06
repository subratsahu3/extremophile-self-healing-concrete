import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/extremophile-self-healing-concrete/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});

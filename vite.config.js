import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Relative base: works under any repository name on GitHub Pages
export default defineConfig({ base: './', plugins: [react()] });

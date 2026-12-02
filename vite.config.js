import { defineConfig } from 'vite';

// Relative output works at both / and /<repository>/ on GitHub Pages.
export default defineConfig({ base: './' });

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite + React. The `test` block is Vitest config — it lives here so
// `npm test` needs no extra file.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node', // summarise() is pure maths, no DOM needed
    include: ['src/**/*.test.js'],
  },
});

import { defineConfig } from 'vitest/config';

export default defineConfig({
  // tsconfig memakai jsx "preserve" (untuk Next); tes komponen perlu JSX yang dikompilasi
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
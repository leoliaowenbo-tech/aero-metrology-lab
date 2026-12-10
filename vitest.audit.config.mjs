import { defineConfig } from 'vitest/config';
import path from 'node:path';
export default defineConfig({
  test: { environment: 'node', include: ['audit/**/*.test.ts'] },
  resolve: { alias: { '@': path.resolve('/Users/wenbo/Downloads/航空/src') } },
});

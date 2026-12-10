import path from 'node:path';
export default {
  test: {
    include: ['audit/scripts/**/*.test.ts'],
    environment: 'node',
  },
  resolve: { alias: { '@': path.resolve('src') } },
};

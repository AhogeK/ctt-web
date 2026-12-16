import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vite-plus'
import viteConfig from './vite.config'
import path from 'node:path'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      exclude: [...configDefaults.exclude, 'e2e/**', '.agents/**', '.claude/**', '.worktrees/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      // One test run feeds both the unit gate and SonarCloud: the lcov file is what the master
      // workflow hands to the scanner, so coverage cannot drift from the tests that produced it.
      coverage: {
        provider: 'v8',
        reporter: ['text-summary', 'lcovonly'],
        reportsDirectory: './coverage',
        include: ['src/**/*.{ts,vue}'],
        exclude: [
          'src/**/__tests__/**',
          'src/test/**',
          'src/**/*.test.ts',
          'src/**/*.spec.ts',
          'src/**/*.d.ts',
        ],
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  }),
)

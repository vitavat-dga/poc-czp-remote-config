import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createFeatureFlagsHandler } from './server/featureFlagsHandler.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['CZP_', 'VITE_FEATURE_FLAGS_PATH', 'MAJOR_V1_X_API_KEY', 'MajorV1-XApiKey'])
  if (!/^\/[^/]/.test(env.VITE_FEATURE_FLAGS_PATH)) {
    throw new Error('ตั้งค่า VITE_FEATURE_FLAGS_PATH ใน .env.local เป็น path ที่ขึ้นต้นด้วย /')
  }
  function register(server) {
    const handler = createFeatureFlagsHandler({
      baseUrl: env.CZP_BASE_URL,
      path: env.CZP_FEATURE_FLAGS_PATH,
      platform: env.CZP_X_CLIENT_PLATFORM,
      userId: env.CZP_X_OPEN_USER_ID,
      apiKey: env.MAJOR_V1_X_API_KEY || env['MajorV1-XApiKey'],
    })
    server.middlewares.use(env.VITE_FEATURE_FLAGS_PATH, handler)
  }
  return {
    server: { host: '127.0.0.1', port: 5174, strictPort: true },
    plugins: [react(), {
      name: 'czp-feature-flags',
      configureServer: register,
      configurePreviewServer: register,
    }],
  }
})

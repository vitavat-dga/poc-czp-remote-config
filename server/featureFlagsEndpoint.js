import { createFeatureFlagsHandler } from './featureFlagsHandler.js'

export function createFeatureFlagsEndpoint(env = process.env) {
  return createFeatureFlagsHandler({
    baseUrl: env.CZP_BASE_URL,
    path: env.CZP_FEATURE_FLAGS_PATH,
    platform: env.CZP_X_CLIENT_PLATFORM,
    userId: env.CZP_X_OPEN_USER_ID,
    apiKey: env.MAJOR_V1_X_API_KEY || env['MajorV1-XApiKey'],
  })
}

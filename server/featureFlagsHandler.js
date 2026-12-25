export function createFeatureFlagsHandlerFromEnv(env) {
  return createFeatureFlagsHandler({
    baseUrl: env.CZP_BASE_URL,
    path: env.CZP_FEATURE_FLAGS_PATH,
    platform: env.CZP_X_CLIENT_PLATFORM,
    userId: env.CZP_X_OPEN_USER_ID,
    apiKey: env.MAJOR_V1_X_API_KEY || env['MajorV1-XApiKey'],
  })
}

export function createFeatureFlagsHandler({ baseUrl, path, platform, userId, apiKey }, request = fetch) {
  return async (req, res) => {
    function send(status, body) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'GET') return send(405, { error: 'Method not allowed' })
    if (!apiKey) return send(503, { error: 'missing_api_key' })
    if (!baseUrl || !path || !platform || !userId) return send(503, { error: 'missing_czp_config' })

    try {
      const endpoint = `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
      const response = await request(endpoint, {
        method: 'GET',
        headers: {
          'X-Client-Platform': platform,
          'X-Open-UserId': userId,
          'x-api-key': apiKey,
        },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) return send(response.status, { error: 'upstream_error' })
      send(200, await response.json())
    } catch (error) {
      console.error('CZP request failed:', error.name)
      send(error.name === 'TimeoutError' ? 504 : 502, { error: 'upstream_error' })
    }
  }
}

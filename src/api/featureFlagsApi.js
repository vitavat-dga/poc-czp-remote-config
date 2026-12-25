export async function fetchFeatureFlags(path = import.meta.env.VITE_FEATURE_FLAGS_PATH) {
  const response = await fetch(path, { cache: 'no-store' })
  if (!response.ok) {
    if (response.status === 503) {
      const { error } = await response.json()
      if (error === 'missing_api_key') throw new Error('ยังไม่ได้ตั้งค่า MAJOR_V1_X_API_KEY ใน .env.local')
      if (error === 'missing_czp_config') throw new Error('ตั้งค่า CZP_* ใน .env.local ไม่ครบ')
    }
    throw new Error(`(HTTP ${response.status})`)
  }
  return response.json()
}

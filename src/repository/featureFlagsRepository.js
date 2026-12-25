import { fetchFeatureFlags } from '../api/featureFlagsApi.js'

export async function loadSnapshot(request = fetchFeatureFlags) {
  const data = await request()
  const featureFlags = data?.result?.flags
  if (!featureFlags || typeof featureFlags !== 'object' || Array.isArray(featureFlags) ||
      (Object.hasOwn(data, 'messageCode') && data.messageCode !== 200)) {
    throw new Error('รูปแบบข้อมูลจาก API ไม่ถูกต้อง')
  }
  return data
}

export function readFeatureFlag(snapshot, key, expectedType) {
  if (!snapshot) return { status: 'unloaded' }
  const featureFlags = snapshot.result.flags
  if (!Object.hasOwn(featureFlags, key)) return { status: 'missing' }
  const featureFlag = featureFlags[key]
  if (!featureFlag || !Object.hasOwn(featureFlag, 'value')) {
    return { status: 'error', message: 'ไม่พบฟิลด์ value' }
  }
  if (expectedType && typeof featureFlag.value !== expectedType) {
    return { status: 'error', message: `ชนิดข้อมูลไม่ตรงกับ ${expectedType}` }
  }
  return { status: 'found', value: featureFlag.value }
}

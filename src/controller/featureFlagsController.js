import { create } from 'zustand'
import { loadSnapshot, readFeatureFlag } from '../repository/featureFlagsRepository.js'

const previewTypes = { menu_enabled: 'boolean', announcement_text: 'string', button_color: 'string' }

function resolveRow(snapshot, key, type, previous, error) {
  const row = error ? { status: 'error', message: error } : readFeatureFlag(snapshot, key, type)
  if (row.status !== 'error') return row
  if (previous && Object.hasOwn(previous, 'value')) return { ...row, value: previous.value }
  return row
}

function previewRows(snapshot, previous = {}, error) {
  return Object.fromEntries(Object.entries(previewTypes).map(([key, type]) =>
    [key, resolveRow(snapshot, key, type, previous[key], error)]
  ))
}

function loadError(error) {
  return `โหลดข้อมูลไม่สำเร็จ ${error.message || 'ไม่สามารถเชื่อมต่อ API ได้'}`
}

export function createFeatureFlagsStore(load = loadSnapshot) {
  const lookupHistory = new Map()
  return create((set, get) => ({
    snapshot: null,
    preview: previewRows(null),
    lookupKey: null,
    lookupResult: null,
    reading: false,
    async lookup(key) {
      if (!key || get().reading) return
      const previous = lookupHistory.get(key)
      set({ reading: true, lookupKey: key, lookupResult: previous ?? null })
      let snapshot, error
      try {
        snapshot = await load()
      } catch (cause) {
        error = loadError(cause)
      }
      const result = resolveRow(snapshot, key, undefined, previous, error)
      if (result.status === 'found') lookupHistory.set(key, result)
      if (result.status === 'missing') lookupHistory.delete(key)
      set({ reading: false, lookupResult: result })
    },
    loadedAt: null,
    busy: false,
    error: null,
    read: (key, type) => readFeatureFlag(get().snapshot, key, type),
    async reload() {
      if (get().busy) return
      set({ busy: true, error: null })
      try {
        const snapshot = await load()
        set({ snapshot, preview: previewRows(snapshot, get().preview), loadedAt: new Date(), busy: false })
      } catch (error) {
        const message = loadError(error)
        set({ busy: false, error: message, preview: previewRows(null, get().preview, message) })
      }
    },
  }))
}

export const useFeatureFlags = createFeatureFlagsStore()

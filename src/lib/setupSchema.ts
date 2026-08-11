import { projectId, publicAnonKey } from '../../utils/supabase/info'

const BASE_URL = `https://${projectId}.supabase.co`

// Check if tables exist by hitting the REST API
export async function checkTablesExist(): Promise<boolean> {
  const res = await fetch(`${BASE_URL}/rest/v1/salon_settings?select=id&limit=1`, {
    headers: {
      apikey: publicAnonKey,
      Authorization: `Bearer ${publicAnonKey}`,
    },
  })
  // 200 = exists, PGRST205 code = table missing
  if (res.ok) return true
  const json = await res.json().catch(() => ({}))
  if (json?.code === 'PGRST205') return false
  return true
}

// Call our edge function setup endpoint
export async function runSetupViaEdgeFunction(): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${BASE_URL}/functions/v1/make-server-fbdd3e63/setup-schema`, {
      method: 'POST',
      headers: {
        apikey: publicAnonKey,
        Authorization: `Bearer ${publicAnonKey}`,
        'Content-Type': 'application/json',
      },
    })
    const json = await res.json().catch(() => ({}))
    return json
  } catch (e: any) {
    return { ok: false, error: e.message }
  }
}

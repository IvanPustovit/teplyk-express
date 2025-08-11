import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

export async function GET() {
  try {
    const db = await getDb()
    // Optionally run a ping
    try {
      await db.command({ ping: 1 })
    } catch {}
    return NextResponse.json({ ok: true, db: 'connected' })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'DB connection error' }, { status: 503 })
  }
}

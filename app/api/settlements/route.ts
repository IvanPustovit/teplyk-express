import { NextResponse, type NextRequest } from 'next/server'
import { getCollection } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const q = (searchParams.get('q') || '').trim()
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = Math.min(parseInt(searchParams.get('limit') || '10', 10), 50)
    const skip = (page - 1) * limit

    const col = await getCollection('settlements')
    const filter: any = q ? { $or: [ { nameUk: { $regex: q, $options: 'i' } }, { name: { $regex: q, $options: 'i' } } ] } : {}
    const [items, total] = await Promise.all([
      col.find(filter).project({ nameUk: 1, name: 1, deliveryFee: 1, distanceKm: 1 }).sort({ nameUk: 1 }).skip(skip).limit(limit).toArray(),
      col.countDocuments(filter)
    ])

    return NextResponse.json({ items, total, page, limit })
  } catch (e) {
    console.error('Public settlements list error', e)
    return NextResponse.json({ error: 'Failed to load settlements' }, { status: 500 })
  }
}

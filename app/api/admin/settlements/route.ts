import { NextResponse, type NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { getCollection } from '@/lib/db'
import { ObjectId } from 'mongodb'

export async function GET(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100)
    const skip = (page - 1) * limit
    const q = (searchParams.get('q') || '').trim()

    const col = await getCollection('settlements')
    const filter: any = q ? { $or: [ { nameUk: { $regex: q, $options: 'i' } }, { name: { $regex: q, $options: 'i' } } ] } : {}
    const [items, total] = await Promise.all([
      col.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
      col.countDocuments(filter)
    ])

    return NextResponse.json({ items, total, page, limit })
  } catch (e) {
    console.error('Admin settlements list error', e)
    return NextResponse.json({ error: 'Failed to load settlements' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { nameUk, name, deliveryFee, distanceKm } = body || {}
    if (!nameUk && !name) {
      return NextResponse.json({ error: 'nameUk or name is required' }, { status: 400 })
    }

    const col = await getCollection('settlements')
    const doc = {
      nameUk: (nameUk || name)?.toString().trim(),
      name: (name || nameUk)?.toString().trim(),
      deliveryFee: Number(deliveryFee ?? 0),
      distanceKm: Number(distanceKm ?? 0),
      createdAt: new Date(),
    }
    const res = await col.insertOne(doc as any)
    const created = await col.findOne({ _id: res.insertedId })
    return NextResponse.json({ item: created }, { status: 201 })
  } catch (e) {
    console.error('Admin settlements create error', e)
    return NextResponse.json({ error: 'Failed to create settlement' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

    const body = await request.json()
    const update: any = {}
    if (body.nameUk !== undefined) update.nameUk = String(body.nameUk)
    if (body.name !== undefined) update.name = String(body.name)
    if (body.deliveryFee !== undefined) update.deliveryFee = Number(body.deliveryFee)
    if (body.distanceKm !== undefined) update.distanceKm = Number(body.distanceKm)

    const col = await getCollection('settlements')
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...update, updatedAt: new Date() } },
      { returnDocument: 'after' as any }
    )
    const value = (updated as any)?.value ?? updated
    if (!value) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ item: value })
  } catch (e) {
    console.error('Admin settlements update error', e)
    return NextResponse.json({ error: 'Failed to update settlement' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

    const col = await getCollection('settlements')
    const res = await col.deleteOne({ _id: new ObjectId(id) })
    if (res.deletedCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('Admin settlements delete error', e)
    return NextResponse.json({ error: 'Failed to delete settlement' }, { status: 500 })
  }
}

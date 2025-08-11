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
    const partnerId = searchParams.get('partnerId')
    const categoryId = searchParams.get('categoryId')
    const q = (searchParams.get('q') || '').trim()

    const col = await getCollection('products')
    const and: any[] = []
    if (partnerId) {
      // match either stored as string or as ObjectId
      let partnerObj: ObjectId | null = null
      try { partnerObj = new ObjectId(partnerId) } catch {}
      and.push({ $or: [ { partnerId }, ...(partnerObj ? [{ partnerId: partnerObj }] : []) ] })
    }
    if (categoryId) {
      // usually stored as string, but allow ObjectId too
      let categoryObj: ObjectId | null = null
      try { categoryObj = new ObjectId(categoryId) } catch {}
      and.push({ $or: [ { categoryId }, ...(categoryObj ? [{ categoryId: categoryObj }] : []) ] })
    }
    if (q) {
      try {
        const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
        and.push({ $or: [ { nameUk: { $regex: regex } }, { name: { $regex: regex } } ] })
      } catch {
        // ignore invalid regex build
      }
    }
    const query = and.length ? { $and: and } : {}

    const [items, total] = await Promise.all([
      col.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
      col.countDocuments(query)
    ])

    return NextResponse.json({ items, total, page, limit })
  } catch (e) {
    console.error('Admin products list error', e)
    return NextResponse.json({ error: 'Failed to load products' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { nameUk, name, price, partnerId, categoryId, isAvailable, description, imageUrl } = body || {}
    if ((!nameUk && !name) || price == null) {
      return NextResponse.json({ error: 'nameUk or name and price are required' }, { status: 400 })
    }

    const col = await getCollection('products')
    const doc = {
      nameUk: nameUk || name,
      name: name || nameUk,
      price,
      partnerId: partnerId ?? null,
      categoryId: categoryId ?? null,
      isAvailable: !!isAvailable,
      description: description || null,
      imageUrl: imageUrl || null,
      createdAt: new Date(),
    }
    const res = await col.insertOne(doc as any)
    const created = await col.findOne({ _id: res.insertedId })
    return NextResponse.json({ item: created }, { status: 201 })
  } catch (e) {
    console.error('Admin products create error', e)
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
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
    const update: any = { ...body }

    const col = await getCollection('products')
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...update, updatedAt: new Date() } },
      { returnDocument: 'after' as any }
    )
    const value = (updated as any)?.value ?? updated
    if (!value) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ item: value })
  } catch (e) {
    console.error('Admin products update error', e)
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 })
  }
}

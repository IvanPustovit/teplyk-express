import { NextResponse, type NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { getCollection } from '@/lib/db'
import { ObjectId } from 'mongodb'

// GET: list customers with search & pagination
export async function GET(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (id) {
      const customersCol = await getCollection('customers')
      const customer = await customersCol.findOne({ _id: new ObjectId(id) })
      if (!customer) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      const [ordersCol, activityCol] = await Promise.all([
        getCollection('orders'),
        getCollection('customer_activity'),
      ])
      const [orders, activity] = await Promise.all([
        ordersCol
          .find({ customerId: new ObjectId(id) }, { projection: { _id: 1, orderNumber: 1, totalAmount: 1, status: 1, createdAt: 1 } })
          .sort({ createdAt: -1 })
          .limit(50)
          .toArray(),
        activityCol.find({ customerId: new ObjectId(id) }).sort({ timestamp: -1 }).limit(100).toArray(),
      ])
      return NextResponse.json({ customer, orders, activity })
    }

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100)
    const skip = (page - 1) * limit
    const q = (searchParams.get('q') || '').trim()

    const col = await getCollection('customers')

    const and: any[] = []
    if (q) {
      try {
        const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
        and.push({ $or: [
          { firstName: { $regex: regex } },
          { lastName: { $regex: regex } },
          { phone: { $regex: regex } },
          { email: { $regex: regex } },
        ] })
      } catch {}
    }
    const query = and.length ? { $and: and } : {}

    const [items, total] = await Promise.all([
      col.find(query).sort({ lastOrderAt: -1, createdAt: -1 }).skip(skip).limit(limit).toArray(),
      col.countDocuments(query)
    ])

    return NextResponse.json({ items, total, page, limit })
  } catch (e) {
    console.error('Admin customers list error', e)
    return NextResponse.json({ error: 'Failed to load customers' }, { status: 500 })
  }
}

// POST: create a customer
export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { firstName, lastName, phone, email, city, street, building, apartment, entrance, floor, addressComment, loyaltyLevel, discountPercent, notes } = body || {}
    if (!firstName || !lastName || !phone) {
      return NextResponse.json({ error: 'firstName, lastName, phone are required' }, { status: 400 })
    }

    const col = await getCollection('customers')
    const existing = await col.findOne({ $or: [ { phone }, ...(email ? [{ email }] : []) ] })
    if (existing) {
      return NextResponse.json({ error: 'Customer already exists (phone/email)' }, { status: 409 })
    }

    const doc = {
      firstName, lastName, phone, email: email || null,
      city: city || '', street: street || '', building: building || '',
      apartment: apartment || null, entrance: entrance || null, floor: floor || null, addressComment: addressComment || null,
      loyaltyLevel: loyaltyLevel ?? null,
      discountPercent: (discountPercent ?? null),
      notes: notes ?? null,
      totalOrders: 0,
      lastOrderAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    const res = await col.insertOne(doc as any)
    const created = await col.findOne({ _id: res.insertedId })
    return NextResponse.json({ item: created }, { status: 201 })
  } catch (e) {
    console.error('Admin customers create error', e)
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 })
  }
}

// PUT: update a customer by id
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
    const update: any = { ...body, updatedAt: new Date() }
    delete update._id

    const col = await getCollection('customers')
    const before = await col.findOne({ _id: new ObjectId(id) })
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: update },
      { returnDocument: 'after' as any }
    )
    const value = (updated as any)?.value ?? updated
    if (!value) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try {
      const activityCol = await getCollection('customer_activity')
      const changedFields = Object.keys(update || {})
      await activityCol.insertOne({
        customerId: new ObjectId(id),
        type: 'customer_updated',
        timestamp: new Date(),
        payload: { changedFields }
      } as any)
    } catch (e) {
      console.warn('Failed to log customer activity', e)
    }
    return NextResponse.json({ item: value })
  } catch (e) {
    console.error('Admin customers update error', e)
    return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 })
  }
}

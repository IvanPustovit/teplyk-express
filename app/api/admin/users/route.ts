import { NextResponse, type NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { getCollection } from '@/lib/db'
import bcrypt from 'bcryptjs'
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

    const col = await getCollection('users')
    const [items, total] = await Promise.all([
      col.find({}, { projection: { password: 0 } }).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
      col.countDocuments({})
    ])

    return NextResponse.json({ items, total, page, limit })
  } catch (e) {
    console.error('Admin users list error', e)
    return NextResponse.json({ error: 'Failed to load users' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { username, password, email, firstName, lastName, phone, role } = body || {}
    if (!username || !password || !role) {
      return NextResponse.json({ error: 'username, password, role are required' }, { status: 400 })
    }

    const users = await getCollection('users')
    const exists = await users.findOne({ $or: [{ username }, ...(email ? [{ email }] : [])] })
    if (exists) {
      return NextResponse.json({ error: 'User with same username/email already exists' }, { status: 409 })
    }

    const hashed = await bcrypt.hash(password, 10)
    const doc = {
      username,
      password: hashed,
      email: email || null,
      firstName: firstName || null,
      lastName: lastName || null,
      phone: phone || null,
      role,
      createdAt: new Date()
    }
    const res = await users.insertOne(doc as any)
    const created = await users.findOne({ _id: res.insertedId }, { projection: { password: 0 } })
    return NextResponse.json({ item: created }, { status: 201 })
  } catch (e) {
    console.error('Admin users create error', e)
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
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
    if (update.password) {
      update.password = await bcrypt.hash(update.password, 10)
    }
    // Prevent updating unique fields to duplicates
    if (update.username || update.email) {
      const users = await getCollection('users')
      const dup = await users.findOne({
        $and: [
          { _id: { $ne: new ObjectId(id) } },
          { $or: [
            ...(update.username ? [{ username: update.username }] : []),
            ...(update.email ? [{ email: update.email }] : [])
          ] }
        ]
      })
      if (dup) return NextResponse.json({ error: 'username/email already taken' }, { status: 409 })
    }

    const users = await getCollection('users')
    const updated = await users.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...update, updatedAt: new Date() } },
      { returnDocument: 'after', projection: { password: 0 } as any }
    )
    const value = (updated as any)?.value ?? updated
    if (!value) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ item: value })
  } catch (e) {
    console.error('Admin users update error', e)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}

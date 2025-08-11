import { NextResponse } from 'next/server'
import { getCollection } from '@/lib/db'
import { ObjectId } from 'mongodb'

export async function GET() {
  try {
    const col = await getCollection('categories')
    const categoriesList = await col
      .find({})
      .maxTimeMS(4000)
      .toArray()
    const mapped = categoriesList.map((c: any) => ({
      id: String(c._id),
      name: c.name,
      nameUk: c.nameUk,
      description: c.description,
      icon: c.icon,
      color: c.color,
    }))
    return NextResponse.json(mapped)
  } catch (error) {
    console.error('Categories API error:', error)
    return NextResponse.json(
      { message: 'Failed to fetch categories' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json()
    const col = await getCollection('categories')
    const result = await col.insertOne({ ...data, createdAt: new Date() })
    const created = await col.findOne({ _id: result.insertedId })
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { message: 'Failed to create category' },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ message: 'Missing id' }, { status: 400 })
    const patch = await request.json()
    const col = await getCollection('categories')
    await col.updateOne({ _id: new ObjectId(id) }, { $set: { ...patch } })
    const updated = await col.findOne({ _id: new ObjectId(id) })
    if (!updated) return NextResponse.json({ message: 'Not found' }, { status: 404 })
    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json(
      { message: 'Failed to update category' },
      { status: 500 }
    )
  }
}
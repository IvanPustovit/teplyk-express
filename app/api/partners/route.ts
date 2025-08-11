import { NextResponse } from 'next/server'
import { getCollection } from '@/lib/db'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const categoryId = searchParams.get('categoryId')
  console.log(categoryId)
  try {
    const col = await getCollection('partners')
    const partnersList = await col
      .find(categoryId ? { categoryId } : { isActive: true })
      .maxTimeMS(4000)
      .toArray()
    
    // console.log(partnersList)
    return NextResponse.json(partnersList)
  } catch (error) {
    return NextResponse.json(
      { message: 'Failed to fetch partners' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json()
    const col = await getCollection('partners')
    const result = await col.insertOne({ ...data, createdAt: new Date() })
    const created = await col.findOne({ _id: result.insertedId })
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { message: 'Failed to create partner' },
      { status: 500 }
    )
  }
}
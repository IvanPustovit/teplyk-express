import { NextResponse } from 'next/server'
import { getCollection } from '@/lib/db'
import { ObjectId } from 'mongodb'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const categoryId = searchParams.get('categoryId')
  const partnerId = searchParams.get('partnerId')
  const search = searchParams.get('search')
  const minPrice = searchParams.get('minPrice')
  const maxPrice = searchParams.get('maxPrice')

  try {
    const productsCol = await getCollection('products')
    const partnersCol = await getCollection('partners')

    // Build filters as AND parts to combine with search/price, etc.
    const and: any[] = [{ isAvailable: true }]

    if (categoryId) {
      try {
        const catObjId = new ObjectId(categoryId)
        and.push({ $or: [ { categoryId }, { categoryId: catObjId } ] })
      } catch {
        and.push({ categoryId })
      }
    }

    if (partnerId) {
      // If specific partner is requested, ensure it is active
      let partner
      try {
        const partnerObjId = new ObjectId(partnerId)
        partner = await partnersCol.findOne({ _id: partnerObjId })
      } catch {
        // Invalid ObjectId -> treat as non-existing partner
        return NextResponse.json([])
      }
      if (!partner || partner.isActive === false) {
        return NextResponse.json([])
      }
      // Match products where partnerId stored as string or as ObjectId
      and.push({ $or: [
        { partnerId },
        { partnerId: new ObjectId(partnerId) },
      ]})
    } else {
      // No specific partner — exclude products belonging to inactive partners
      // Consider partners with missing isActive as active
      const activePartners = await partnersCol
        .find({ $or: [ { isActive: true }, { isActive: { $exists: false } } ] })
        .project({ _id: 1 })
        .toArray()
      const activeIds = activePartners.map(p => String(p._id))
      const activeObjIds = activePartners.map(p => p._id as ObjectId)
      // Show products with active partnerId OR without partnerId
      and.push({ $or: [
        { partnerId: { $in: activeIds } },
        { partnerId: { $in: activeObjIds } },
        { partnerId: { $exists: false } },
        { partnerId: null },
      ]})
    }

    if (search) {
      and.push({ $or: [
        { nameUk: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ]})
    }

    if (minPrice || maxPrice) {
      const price: any = {}
      if (minPrice) price.$gte = parseFloat(minPrice)
      if (maxPrice) price.$lte = parseFloat(maxPrice)
      and.push({ price })
    }

    const finalQuery = and.length > 1 ? { $and: and } : and[0]

    const productsList = await productsCol
      .find(finalQuery)
      .maxTimeMS(4000)
      .toArray()
    // Map Mongo docs -> domain Product (id instead of _id, normalize types)
    const mapped = productsList.map((p: any) => ({
      id: String(p._id),
      name: p.name,
      nameUk: p.nameUk,
      description: p.description,
      price: typeof p.price === 'number' ? p.price.toFixed(2) : String(p.price),
      categoryId: p.categoryId != null ? String(p.categoryId) : null,
      partnerId: p.partnerId != null ? String(p.partnerId) : null,
      imageUrl: p.imageUrl ?? undefined,
      isAvailable: p.isAvailable !== false,
      rating: p.rating != null ? String(p.rating) : undefined,
      deliveryTime: typeof p.deliveryTime === 'number' ? p.deliveryTime : 60,
      unit: p.unit,
      createdAt: p.createdAt,
    }))
    return NextResponse.json(mapped)
  } catch (error) {
    return NextResponse.json(
      { message: 'Failed to fetch products' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json()
    const col = await getCollection('products')
    const doc = {
      ...data,
      price: typeof data.price === 'string' ? parseFloat(data.price) : data.price,
      createdAt: new Date(),
      isAvailable: data.isAvailable ?? true,
    }
    const result = await col.insertOne(doc)
    const created = await col.findOne({ _id: result.insertedId })
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { message: 'Failed to create product' },
      { status: 500 }
    )
  }
}
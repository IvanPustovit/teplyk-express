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
    const id = searchParams.get('id')
    if (id) {
      // Return full order with items and status history
      const ordersCol = await getCollection('orders')
      const order = await ordersCol.findOne({ _id: new ObjectId(id) })
      if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      const [itemsCol, historyCol] = await Promise.all([
        getCollection('order_items'),
        getCollection('order_status_history'),
      ])
      const [items, history] = await Promise.all([
        itemsCol.find({ orderId: new ObjectId(id) }).toArray(),
        historyCol.find({ orderId: new ObjectId(id) }).sort({ timestamp: -1 }).toArray(),
      ])
      return NextResponse.json({ order, items, history })
    }

    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100)
    const skip = (page - 1) * limit

    const col = await getCollection('orders')
    const [items, total] = await Promise.all([
      col
        .find({}, { projection: { _id: 1, orderNumber: 1, totalAmount: 1, status: 1, firstName: 1, lastName: 1, createdAt: 1, customerId: 1 } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      col.countDocuments({})
    ])

    return NextResponse.json({ items, total, page, limit })
  } catch (e) {
    console.error('Admin orders list error', e)
    return NextResponse.json({ error: 'Failed to load orders' }, { status: 500 })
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
    const { items, ...orderUpdate } = body as any
    const ordersCol = await getCollection('orders')
    const orderItemsCol = await getCollection('order_items')

    // If items provided, replace order items and recalc totals
    let totals: { totalAmount?: number; deliveryFee?: number } = {}
    if (Array.isArray(items)) {
      // Load products to get current prices
      const productsCol = await getCollection('products')
      const productIds = items.map((it: any) => new ObjectId(it.productId))
      const products = await productsCol
        .find({ _id: { $in: productIds } }, { projection: { _id: 1, price: 1, nameUk: 1, name: 1 } })
        .toArray()
      const priceMap = new Map<string, number>()
      const nameMap = new Map<string, string>()
      for (const p of products) {
        const key = String((p as any)._id)
        priceMap.set(key, Number((p as any).price) || 0)
        nameMap.set(key, (p as any).nameUk || (p as any).name || '')
      }
      // Replace order items
      await orderItemsCol.deleteMany({ orderId: new ObjectId(id) })
      const docs = items.map((it: any) => {
        const pid = String(it.productId)
        const price = priceMap.get(pid) ?? 0
        return {
          orderId: new ObjectId(id),
          productId: new ObjectId(pid),
          quantity: Number(it.quantity) || 1,
          price,
          productName: nameMap.get(pid) || '',
        }
      })
      if (docs.length) await orderItemsCol.insertMany(docs)
      const itemsTotal = docs.reduce((sum, d) => sum + d.price * d.quantity, 0)
      const deliveryFee = typeof body.deliveryFee === 'number' ? body.deliveryFee : 30
      totals = { totalAmount: parseFloat((itemsTotal + deliveryFee).toFixed(2)), deliveryFee }
    }

    const update: any = { ...orderUpdate, ...totals, updatedAt: new Date() }
    const updated = await ordersCol.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: update },
      { returnDocument: 'after' as any }
    )
    const value = (updated as any)?.value ?? updated
    if (!value) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ item: value })
  } catch (e) {
    console.error('Admin orders update error', e)
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
  }
}

import { NextResponse, type NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { getCollection } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const usersCol = await getCollection('users')
    const partnersCol = await getCollection('partners')
    const productsCol = await getCollection('products')
    const ordersCol = await getCollection('orders')

    const [usersCount, partnersCount, productsCount, ordersToday] = await Promise.all([
      usersCol.countDocuments({}),
      partnersCol.countDocuments({ isActive: true }),
      productsCol.countDocuments({}),
      ordersCol.countDocuments({
        createdAt: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0)),
          $lt: new Date(new Date().setHours(24, 0, 0, 0))
        }
      })
    ])

    const recentOrders = await ordersCol
      .find({}, { projection: { _id: 0, orderNumber: 1, totalAmount: 1, firstName: 1, lastName: 1, createdAt: 1, status: 1 } })
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray()

    const pendingPartners = await partnersCol
      .find({ $or: [{ isActive: { $ne: true } }, { isActive: { $exists: false } }] }, { projection: { _id: 0, nameUk: 1, name: 1, categoryId: 1 } })
      .limit(5)
      .toArray()

    return NextResponse.json({
      usersCount,
      partnersCount,
      productsCount,
      ordersToday,
      recentOrders,
      pendingPartners
    })
  } catch (e) {
    console.error('Admin stats error', e)
    return NextResponse.json({ error: 'Failed to load stats' }, { status: 500 })
  }
}

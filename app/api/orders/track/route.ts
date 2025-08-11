import { NextResponse } from 'next/server'
import { getCollection } from '@/lib/db'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const orderNumber = searchParams.get('orderNumber')
    const phone = searchParams.get('phone')

    if (!orderNumber) {
      return NextResponse.json({ message: 'orderNumber is required' }, { status: 400 })
    }

    const ordersCol = await getCollection('orders')
    const orderQuery: any = { orderNumber }
    if (phone) {
      orderQuery.phone = phone
    }

    const order = await ordersCol.findOne(orderQuery, { maxTimeMS: 4000 })
    if (!order) {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 })
    }

    const historyCol = await getCollection('order_status_history')
    const history = await historyCol
      .find({ orderId: order._id?.toString() || order.id })
      .maxTimeMS(4000)
      .sort({ timestamp: 1 })
      .toArray()

    return NextResponse.json({ order, history })
  } catch (error) {
    console.error('Track API error', error)
    return NextResponse.json({ message: 'Failed to fetch order status' }, { status: 500 })
  }
}

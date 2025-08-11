import { NextResponse } from 'next/server'
import { getCollection } from '@/lib/db'
import { ObjectId } from 'mongodb'
import { z } from 'zod'

const createOrderSchema = z.object({
  firstName: z.string().trim().min(1, 'Вкажіть імʼя'),
  lastName: z.string().trim().min(1, 'Вкажіть прізвище'),
  phone: z.string().trim().min(1, 'Вкажіть телефон'),
  email: z.string().trim().email('Некоректний email').optional().or(z.literal('').transform(() => undefined)),
  city: z.string().trim().min(1, 'Вкажіть місто'),
  street: z.string().trim().min(1, 'Вкажіть вулицю'),
  building: z.string().trim().min(1, 'Вкажіть будинок'),
  apartment: z.string().trim().optional(),
  entrance: z.string().trim().optional(),
  floor: z.string().trim().optional(),
  addressComment: z.string().trim().optional(),
  deliveryType: z.enum(['asap', 'scheduled'], { errorMap: () => ({ message: 'Оберіть тип доставки' }) }),
  scheduledDate: z.union([z.string(), z.date()]).optional(),
  scheduledTime: z.string().trim().optional(),
  paymentMethod: z.enum(['cash', 'card', 'online'], { errorMap: () => ({ message: 'Оберіть метод оплати' }) }),
  settlementId: z.string().trim().optional(),
  comment: z.string().trim().optional(),
  items: z.array(z.object({
    productId: z.string().trim().min(1, 'Невірний товар'),
    quantity: z.coerce.number().min(1, 'Кількість має бути ≥ 1')
  })).nonempty('Додайте принаймні один товар')
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const orderData = createOrderSchema.parse(body)
    const { items, ...orderInfo } = orderData

    // Upsert customer by phone/email
    const customersCol = await getCollection('customers')
    const customerQuery: any = {}
    if (orderInfo.phone) customerQuery.phone = orderInfo.phone
    // fallback by email if provided
    let customer = (orderInfo.phone ? await customersCol.findOne({ phone: orderInfo.phone }) : null) ||
                   (orderInfo.email ? await customersCol.findOne({ email: orderInfo.email }) : null)
    let customerId: ObjectId | undefined = undefined
    if (!customer) {
      const insertRes = await customersCol.insertOne({
        firstName: orderInfo.firstName,
        lastName: orderInfo.lastName,
        phone: orderInfo.phone,
        email: orderInfo.email || null,
        city: orderInfo.city,
        street: orderInfo.street,
        building: orderInfo.building,
        apartment: orderInfo.apartment || null,
        entrance: orderInfo.entrance || null,
        floor: orderInfo.floor || null,
        addressComment: orderInfo.addressComment || null,
        createdAt: new Date(),
        updatedAt: new Date(),
        totalOrders: 0,
        lastOrderAt: null,
      })
      customerId = insertRes.insertedId
      customer = await customersCol.findOne({ _id: customerId })
    } else {
      customerId = (customer as any)._id
      // Optionally refresh name/contact if changed
      await customersCol.updateOne(
        { _id: customerId },
        { $set: {
            firstName: orderInfo.firstName,
            lastName: orderInfo.lastName,
            phone: orderInfo.phone,
            email: orderInfo.email || null,
            city: orderInfo.city,
            street: orderInfo.street,
            building: orderInfo.building,
            apartment: orderInfo.apartment || null,
            entrance: orderInfo.entrance || null,
            floor: orderInfo.floor || null,
            addressComment: orderInfo.addressComment || null,
            updatedAt: new Date(),
          }
        }
      )
    }

    // Calculate total
    let totalAmount = 0
    if (items && Array.isArray(items)) {
      for (const item of items) {
        // Mock product price calculation - in real app would fetch from DB
        totalAmount += 150 * item.quantity // Mock price
      }
    }
    
    // Determine delivery fee from settlements directory
    let deliveryFee = 30
    let distanceKm: number | null = null
    let settlementId: ObjectId | null = null
    try {
      const settlementsCol = await getCollection('settlements')
      let settlementDoc: any = null
      if (orderInfo.settlementId && ObjectId.isValid(orderInfo.settlementId)) {
        settlementId = new ObjectId(orderInfo.settlementId)
        settlementDoc = await settlementsCol.findOne({ _id: settlementId })
      }
      if (!settlementDoc && orderInfo.city) {
        settlementDoc = await settlementsCol.findOne({ $or: [ { nameUk: orderInfo.city }, { name: orderInfo.city } ] })
        if (settlementDoc?._id) settlementId = settlementDoc._id
      }
      if (settlementDoc) {
        const feeNum = Number(settlementDoc.deliveryFee)
        const distNum = Number(settlementDoc.distanceKm)
        if (!Number.isNaN(feeNum)) deliveryFee = feeNum
        if (!Number.isNaN(distNum)) distanceKm = distNum
      }
    } catch {}
    totalAmount += deliveryFee
    
    const orderNumber = `ТД-${String(Date.now()).slice(-6)}`
    
    const ordersCol = await getCollection('orders')
    const orderDoc = {
      firstName: orderInfo.firstName,
      lastName: orderInfo.lastName,
      phone: orderInfo.phone,
      email: orderInfo.email,
      city: orderInfo.city,
      settlementId: settlementId ?? null,
      street: orderInfo.street,
      building: orderInfo.building,
      apartment: orderInfo.apartment,
      entrance: orderInfo.entrance,
      floor: orderInfo.floor,
      addressComment: orderInfo.addressComment,
      deliveryType: orderInfo.deliveryType,
      scheduledDate: orderInfo.scheduledDate ? new Date(orderInfo.scheduledDate) : null,
      scheduledTime: orderInfo.scheduledTime,
      paymentMethod: orderInfo.paymentMethod,
      comment: orderInfo.comment,
      orderNumber,
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      deliveryFee: parseFloat(deliveryFee.toFixed(2)),
      distanceKm: distanceKm,
      status: 'pending',
      customerId: customerId ?? undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    const result = await ordersCol.insertOne(orderDoc)
    const newOrder = await ordersCol.findOne({ _id: result.insertedId })
    
    // Create order items
    if (items && Array.isArray(items)) {
      const orderItemsCol = await getCollection('order_items')
      await orderItemsCol.insertMany(items.map((item) => ({
        orderId: result.insertedId,
        productId: item.productId,
        quantity: item.quantity,
        price: 150.00,
        productName: 'Mock Product',
      })))
    }
    
    // Create initial status history
    const historyCol = await getCollection('order_status_history')
    await historyCol.insertOne({
      orderId: result.insertedId,
      status: 'pending',
      note: 'Замовлення створено',
      timestamp: new Date(),
    })

    // Update customer stats and log activity
    if (customerId) {
      await customersCol.updateOne(
        { _id: customerId },
        { $inc: { totalOrders: 1 }, $set: { lastOrderAt: new Date() } }
      )
      const activityCol = await getCollection('customer_activity')
      await activityCol.insertOne({
        customerId,
        type: 'order_created',
        orderId: result.insertedId,
        timestamp: new Date(),
      })
    }

    return NextResponse.json(newOrder, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: 'Некоректні дані замовлення', errors: error.errors },
        { status: 400 }
      )
    } else {
      return NextResponse.json(
        { message: 'Не вдалося створити замовлення' },
        { status: 500 }
      )
    }
  }
}
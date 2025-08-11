import path from 'node:path'
import fs from 'node:fs'
import dotenv from 'dotenv'
// Load .env.local if present, fallback to default .env
try {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath })
  } else {
    dotenv.config()
  }
} catch {}
import { getDb } from '@/lib/db'
import { ObjectId } from 'mongodb'

async function run() {
  const db = await getDb()
  const customers = db.collection('customers')
  const activity = db.collection('customer_activity')

  // Ensure indexes
  await Promise.all([
    customers.createIndex({ phone: 1 }, { unique: false, sparse: true }),
    customers.createIndex({ email: 1 }, { unique: false, sparse: true }),
    customers.createIndex({ lastOrderAt: -1 }),
    customers.createIndex({ createdAt: -1 }),
    activity.createIndex({ customerId: 1, timestamp: -1 }),
    activity.createIndex({ type: 1, timestamp: -1 }),
  ])

  // Backfill fields for existing docs
  const cursor = customers.find({}, { projection: { _id: 1, loyaltyLevel: 1, discountPercent: 1, notes: 1, totalOrders: 1, lastOrderAt: 1, createdAt: 1, updatedAt: 1 } })
  const ops: any[] = []
  while (await cursor.hasNext()) {
    const doc: any = await cursor.next()
    const $set: any = {}
    if (typeof doc.loyaltyLevel === 'undefined') $set.loyaltyLevel = null
    if (typeof doc.discountPercent === 'undefined') $set.discountPercent = null
    if (typeof doc.notes === 'undefined') $set.notes = null
    if (typeof doc.totalOrders === 'undefined') $set.totalOrders = 0
    if (typeof doc.lastOrderAt === 'undefined') $set.lastOrderAt = null
    if (!doc.createdAt) $set.createdAt = new Date()
    $set.updatedAt = new Date()
    if (Object.keys($set).length) {
      ops.push({ updateOne: { filter: { _id: doc._id }, update: { $set } } })
    }
    if (ops.length >= 500) {
      await customers.bulkWrite(ops, { ordered: false })
      ops.length = 0
    }
  }
  if (ops.length) await customers.bulkWrite(ops, { ordered: false })

  console.log('Migration completed: customers fields ensured, indexes created')
}

run().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })

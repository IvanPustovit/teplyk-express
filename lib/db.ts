import { MongoClient, Db, Collection, type Document } from 'mongodb'

let cachedClient: MongoClient | null = null
let cachedDb: Db | null = null

export async function getDb(): Promise<Db> {
  if (cachedDb) return cachedDb

  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('MONGODB_URI is not defined')
  }

  const client = new MongoClient(uri, {
    // Avoid long hangs if DB is unreachable
    serverSelectionTimeoutMS: 5000,
  })
  await client.connect()

  const dbName = process.env.MONGODB_DB || new URL(uri).pathname.replace(/^\//, '') || 'teplicia'
  cachedClient = client
  cachedDb = client.db(dbName)
  return cachedDb
}

export async function getCollection<TSchema extends Document = Document>(name: string): Promise<Collection<TSchema>> {
  const db = await getDb()
  return db.collection<TSchema>(name)
}

export * from './types'
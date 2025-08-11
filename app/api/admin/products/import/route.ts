import { NextResponse, type NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { getCollection } from '@/lib/db'
import { ObjectId } from 'mongodb'
import ExcelJS from 'exceljs'
import path from 'path'
import { promises as fs } from 'fs'

export const runtime = 'nodejs'

/*
Expected Excel columns (first row as headers):
- nameUk (string, required if name empty)
- name (string, optional)
- price (number, required)
- partnerId (string ObjectId, optional) OR partnerName (string)
- categoryId (string ObjectId, optional) OR categoryName (string)
- isAvailable (boolean or 0/1 or "true"/"false")
- description (string, optional)
- imageUrl (string, optional)

Rows with missing name/price will be skipped.
*/

function toBool(val: any): boolean | undefined {
  if (val == null || val === '') return undefined
  if (typeof val === 'boolean') return val
  const s = String(val).trim().toLowerCase()
  if (s === '1' || s === 'true' || s === 'так' || s === 'yes') return true
  if (s === '0' || s === 'false' || s === 'ні' || s === 'no') return false
  return undefined
}

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request })
    if (!token || (token as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const form = await request.formData()
    const file = form.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'Excel файл не надіслано' }, { status: 400 })

    const ab = await file.arrayBuffer()
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(ab as any)
    const ws = wb.worksheets[0]
    if (!ws) return NextResponse.json({ error: 'Порожній файл' }, { status: 400 })

    // Read header row (assume first row)
    const headerRow: ExcelJS.Row = ws.getRow(1)
    const headers: string[] = []
    headerRow.eachCell((cell: ExcelJS.Cell, col: number) => {
      headers[col] = String((cell?.value as any) ?? '').trim()
    })
    const colIndex = (name: string) => {
      const idx = headers.findIndex(h => h?.toLowerCase() === name.toLowerCase())
      return idx // headers are stored 1-based to match exceljs cell indices
    }
    const nameUkCol = colIndex('nameUk') !== -1 ? colIndex('nameUk') : colIndex('Назва')
    const nameCol = colIndex('name') !== -1 ? colIndex('name') : colIndex('Name')
    const priceCol = colIndex('price') !== -1 ? colIndex('price') : colIndex('Ціна')
    const partnerIdCol = colIndex('partnerId')
    const partnerNameCol = colIndex('partnerName')
    const categoryIdCol = colIndex('categoryId')
    const categoryNameCol = colIndex('categoryName')
    const isAvailableCol = colIndex('isAvailable')
    const descriptionCol = colIndex('description')
    const imageCol = (colIndex('imageUrl') !== -1 ? colIndex('imageUrl') : colIndex('image'))
    if (priceCol === -1 || (nameUkCol === -1 && nameCol === -1)) {
      return NextResponse.json({ error: 'Відсутні обов’язкові колонки name/nameUk або price' }, { status: 400 })
    }

    const productsCol = await getCollection('products')
    const partnersCol = await getCollection('partners')
    const categoriesCol = await getCollection('categories')

    const toInsert: any[] = []

    // Helper: save image buffer to uploads and return public URL
    async function saveImage(buffer: Buffer, mime: string | undefined): Promise<string> {
      const uploadsRoot = path.join(process.cwd(), 'public', 'uploads')
      const targetDir = path.join(uploadsRoot, 'products')
      await fs.mkdir(targetDir, { recursive: true })
      const extMap: Record<string, string> = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' }
      const ext = extMap[mime || ''] || '.png'
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2,8)}${ext}`
      const filePath = path.join(targetDir, filename)
      await fs.writeFile(filePath, buffer)
      return `/uploads/products/${filename}`
    }

    // Build map of embedded images: key by row and col
    const embeddedByCell = new Map<string, { buffer: Buffer, extension: string }>()
    const images = (ws as any).getImages?.() as Array<{ imageId: number, range: { tl?: { row?: number, col?: number, nativeRow?: number, nativeCol?: number }, topLeft?: { row?: number, col?: number }, row?: number, col?: number } }> | undefined
    if (images && images.length) {
      for (const img of images) {
        const meta = wb.getImage(img.imageId)
        if (!meta) continue
        // Top-left cell of image
        const tl = img.range?.tl || img.range?.topLeft || img.range
        const row = (tl?.row ?? 0) + 1
        const col = (tl?.col ?? 0) + 1
        const key = `${row}:${col}`
        const rawBuf = (meta as any).buffer as Buffer | Uint8Array | ArrayBuffer | undefined
        if (!rawBuf) continue
        const buffer: Buffer = Buffer.isBuffer(rawBuf) ? (rawBuf as Buffer) : Buffer.from(rawBuf as any)
        const extension = (meta.extension as string) || 'png'
        embeddedByCell.set(key, { buffer, extension })
      }
    }

    // Preload partners/categories to speed up name lookup
    const [partnersAll, categoriesAll] = await Promise.all([
      partnersCol.find({}).project({ _id: 1, name: 1, nameUk: 1 }).toArray(),
      categoriesCol.find({}).project({ _id: 1, nameUk: 1, name: 1 }).toArray(),
    ])

    const partnerByName = new Map<string, ObjectId>()
    partnersAll.forEach(p => {
      if ((p as any).nameUk) partnerByName.set(String((p as any).nameUk).toLowerCase(), p._id)
      if ((p as any).name) partnerByName.set(String((p as any).name).toLowerCase(), p._id)
    })
    const categoryByName = new Map<string, ObjectId>()
    categoriesAll.forEach(c => {
      if ((c as any).nameUk) categoryByName.set(String((c as any).nameUk).toLowerCase(), c._id)
      if ((c as any).name) categoryByName.set(String((c as any).name).toLowerCase(), c._id)
    })

    // Iterate through data rows
    for (let rIndex = 2; rIndex <= ws.rowCount; rIndex++) {
      const row = ws.getRow(rIndex)
      const getText = (c: number | -1) => {
        if (c === -1) return ''
        const cell = row.getCell(c)
        const v = cell.value
        if (v == null) return ''
        if (typeof v === 'object' && (v as any).text) return String((v as any).text)
        return String(v)
      }
      const nameUk = getText(nameUkCol)
      const name = getText(nameCol)
      const priceStr = getText(priceCol)
      const price = priceStr ? parseFloat(String(priceStr).replace(',', '.')) : NaN
      if ((!nameUk && !name) || !Number.isFinite(price)) continue

      // Resolve partner/category
      const partnerIdStr = getText(partnerIdCol)
      const partnerName = getText(partnerNameCol)
      let partnerId: ObjectId | null = null
      if (partnerIdStr) { try { partnerId = new ObjectId(String(partnerIdStr)) } catch {} }
      if (!partnerId && partnerName) {
        const found = partnerByName.get(partnerName.toLowerCase())
        if (found) partnerId = found
      }

      const categoryIdStr = getText(categoryIdCol)
      const categoryName = getText(categoryNameCol)
      let categoryId: ObjectId | null = null
      if (categoryIdStr) { try { categoryId = new ObjectId(String(categoryIdStr)) } catch {} }
      if (!categoryId && categoryName) {
        const found = categoryByName.get(categoryName.toLowerCase())
        if (found) categoryId = found
      }

      const isAvailable = toBool(getText(isAvailableCol))
      const description = getText(descriptionCol) || null

      // Image: URL, data URI, or embedded
      let imageUrl: string | null = null
      const imageCellVal = getText(imageCol)
      if (imageCellVal) {
        if (/^https?:\/\//i.test(imageCellVal)) {
          imageUrl = imageCellVal
        } else if (/^data:image\//i.test(imageCellVal)) {
          const m = imageCellVal.match(/^data:(image\/[^;]+);base64,(.+)$/i)
          if (m) {
            const mime = m[1]
            const data = Buffer.from(m[2], 'base64')
            imageUrl = await saveImage(data, mime)
          }
        }
      }
      if (!imageUrl && imageCol !== -1) {
        const key = `${rIndex}:${imageCol}`
        const emb = embeddedByCell.get(key)
        if (emb) {
          const ext = emb.extension.toLowerCase()
          const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : `image/${ext}`
          imageUrl = await saveImage(emb.buffer, mime)
        }
      }

      toInsert.push({
        nameUk: nameUk || name,
        name: name || nameUk,
        price,
        partnerId: partnerId ? String(partnerId) : null,
        categoryId: categoryId ? String(categoryId) : null,
        isAvailable: isAvailable ?? true,
        description,
        imageUrl,
        createdAt: new Date(),
      })
    }

    if (!toInsert.length) {
      return NextResponse.json({ inserted: 0, message: 'Не знайдено валідних рядків у файлі' }, { status: 400 })
    }

    const res = await productsCol.insertMany(toInsert as any)
    return NextResponse.json({ inserted: res.insertedCount })
  } catch (e) {
    console.error('Import products error', e)
    return NextResponse.json({ error: 'Не вдалося імпортувати товари' }, { status: 500 })
  }
}

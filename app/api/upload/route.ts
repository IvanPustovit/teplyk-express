import { NextResponse } from 'next/server'
import path from 'path'
import { promises as fs } from 'fs'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const form = await request.formData()
    const file = form.get('file') as File | null
    const folder = (form.get('folder') as string) || 'products'

    if (!file) {
      return NextResponse.json({ message: 'Не передано файл' }, { status: 400 })
    }

    // Server-side validation
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
    const maxBytes = 5 * 1024 * 1024
    const contentType = (file as any).type as string | undefined
    const size = (file as any).size as number | undefined
    if (!contentType || !allowed.includes(contentType)) {
      return NextResponse.json({ message: 'Непідтримуваний тип файлу' }, { status: 415 })
    }
    if (typeof size === 'number' && size > maxBytes) {
      return NextResponse.json({ message: 'Файл завеликий (макс 5MB)' }, { status: 413 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const ext = path.extname(file.name || '').toLowerCase() || '.png'
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext) ? ext : '.png'
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2,8)}${safeExt}`

    const uploadsRoot = path.join(process.cwd(), 'public', 'uploads')
    const targetDir = path.join(uploadsRoot, folder)
    await fs.mkdir(targetDir, { recursive: true })

    const filePath = path.join(targetDir, filename)
    await fs.writeFile(filePath, buffer)

    const publicUrl = `/uploads/${folder}/${filename}`
    return NextResponse.json({ url: publicUrl }, { status: 201 })
  } catch (e) {
    return NextResponse.json({ message: 'Не вдалося завантажити файл' }, { status: 500 })
  }
}

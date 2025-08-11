import { NextResponse } from 'next/server'
import { getCollection } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const registerSchema = z.object({
  username: z.string().min(3, 'Ім\'я користувача повинно містити мінімум 3 символи'),
  password: z.string().min(6, 'Пароль повинен містити мінімум 6 символів'),
  firstName: z.string().min(1, 'Ім\'я обов\'язкове'),
  lastName: z.string().min(1, 'Прізвище обов\'язкове'),
  email: z.string().email('Невірний формат email').optional().or(z.literal('')),
  phone: z.string().optional(),
  role: z.enum(['customer', 'partner']).default('customer')
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validatedData = registerSchema.parse(body)

    // Check if username already exists
    const usersCol = await getCollection('users')
    const existingUser = await usersCol.findOne({ username: validatedData.username })

    if (existingUser) {
      return NextResponse.json(
        { message: 'Користувач з таким ім\'ям вже існує' },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(validatedData.password, 10)

    // Create user
    const insertRes = await usersCol.insertOne({
      username: validatedData.username,
      password: hashedPassword,
      firstName: validatedData.firstName,
      lastName: validatedData.lastName,
      email: validatedData.email || undefined,
      phone: validatedData.phone,
      role: validatedData.role,
      createdAt: new Date(),
    })
    const newUser = await usersCol.findOne({ _id: insertRes.insertedId })

    return NextResponse.json(
      { 
        message: 'Користувач успішно зареєстрований',
        user: {
          id: String(newUser?._id),
          username: newUser?.username,
          firstName: newUser?.firstName,
          lastName: newUser?.lastName,
          email: newUser?.email,
          role: newUser?.role,
        }
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          message: 'Невірні дані',
          errors: error.errors.map(e => e.message)
        },
        { status: 400 }
      )
    }

    console.error('Registration error:', error)
    return NextResponse.json(
      { message: 'Помилка реєстрації' },
      { status: 500 }
    )
  }
}
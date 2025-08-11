// Mongo-first TypeScript domain types (no Drizzle/Postgres)

export interface User {
  id: string
  username: string
  password: string
  email?: string
  firstName?: string
  lastName?: string
  phone?: string
  role: 'customer' | 'partner' | 'admin'
  createdAt?: string | Date
}

export interface Category {
  id: string
  name: string
  nameUk: string
  description?: string
  icon?: string
  color?: string
}

export interface Partner {
  id: string
  name: string
  nameUk: string
  categoryId?: string | null
  description?: string
  address?: string
  phone?: string
  email?: string
  rating?: string
  isActive?: boolean
  deliveryTime: number // minutes
  imageUrl?: string
  workingHours?: string
  createdAt?: string | Date
}

export interface Product {
  id: string
  name: string
  nameUk: string
  description?: string
  price: string
  categoryId?: string | null
  partnerId?: string | null
  imageUrl?: string
  isAvailable?: boolean
  rating?: string
  deliveryTime: number // minutes
  unit?: string
  createdAt?: string | Date
}

export interface Order {
  id: string
  orderNumber: string
  customerId?: string | null
  status: 'pending' | 'confirmed' | 'preparing' | 'delivering' | 'delivered' | 'cancelled'
  totalAmount: string
  deliveryFee?: string
  paymentMethod: 'cash' | 'card' | 'online'
  deliveryType: 'asap' | 'scheduled'
  scheduledDate?: string | Date | null
  scheduledTime?: string | null

  firstName: string
  lastName: string
  phone: string
  email?: string

  city: string
  street: string
  building: string
  apartment?: string
  entrance?: string
  floor?: string
  addressComment?: string

  comment?: string
  courierName?: string
  courierPhone?: string

  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface OrderItem {
  id: string
  orderId: string
  productId?: string | null
  quantity: number
  price: string
  productName: string
}

export interface OrderStatusHistory {
  id: string
  orderId: string
  status: string
  timestamp?: string | Date
  note?: string
}

export interface Customer {
  id: string
  firstName: string
  lastName: string
  phone: string
  email?: string | null
  city?: string
  street?: string
  building?: string
  apartment?: string | null
  entrance?: string | null
  floor?: string | null
  addressComment?: string | null
  // Loyalty / notes
  loyaltyLevel?: string | null
  discountPercent?: string | number | null
  notes?: string | null
  // Stats
  totalOrders?: number
  lastOrderAt?: string | Date | null
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface CustomerActivity {
  id: string
  customerId: string
  type: 'order_created' | 'order_updated' | 'note_added' | string
  orderId?: string
  timestamp?: string | Date
  payload?: Record<string, any>
}

export interface Settlement {
  id: string
  nameUk: string
  name?: string
  deliveryFee: string | number
  distanceKm: string | number
  createdAt?: string | Date
  updatedAt?: string | Date
}
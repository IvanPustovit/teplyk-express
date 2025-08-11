import { getCollection } from './db'
import bcrypt from 'bcryptjs'
import { pathToFileURL } from 'url'
import dotenv from 'dotenv'

// Load env variables from .env.local (fallback to default .env)
dotenv.config({ path: '.env.local' })

export async function seedDatabase() {
  console.log('🌱 Starting database seeding...')
  
  try {
    // Seed categories (idempotent upsert by name)
    console.log('📂 Seeding categories...')
    const categoriesCol = await getCollection('categories')
    const categoriesData = [
      { name: 'Food & Drinks', nameUk: 'Їжа та напої', description: 'Restaurants and cafes', icon: 'fas fa-utensils', color: 'orange' },
      { name: 'Grocery', nameUk: 'Продукти', description: 'Fresh products and essentials', icon: 'fas fa-shopping-basket', color: 'green' },
      { name: 'Pharmacy', nameUk: 'Аптеки', description: 'Medicine and health products', icon: 'fas fa-pills', color: 'red' },
      { name: 'Services', nameUk: 'Послуги', description: 'Various services', icon: 'fas fa-tools', color: 'blue' },
    ]
    for (const c of categoriesData) {
      await categoriesCol.updateOne(
        { $or: [ { name: c.name }, { nameUk: c.nameUk } ] },
        { $setOnInsert: { name: c.name, nameUk: c.nameUk, createdAt: new Date() }, $set: { description: c.description, icon: c.icon, color: c.color } },
        { upsert: true }
      )
    }

    const categoriesList = await categoriesCol.find({}).toArray()
    const foodCategoryId = categoriesList.find((c: any) => c.name === 'Food & Drinks')?._id
    const groceryCategoryId = categoriesList.find((c: any) => c.name === 'Grocery')?._id
    const pharmacyCategoryId = categoriesList.find((c: any) => c.name === 'Pharmacy')?._id
    const servicesCategoryId = categoriesList.find((c: any) => c.name === 'Services')?._id

    // Seed partners (idempotent upsert by name)
    console.log('🏪 Seeding partners...')
    const partnersCol = await getCollection('partners')
    const partnersData = [
      {
        name: 'Ukrainian Dishes Restaurant',
        nameUk: 'Ресторан "Українські страви"',
        categoryId: foodCategoryId,
        description: 'Traditional Ukrainian cuisine with homemade dishes',
        address: 'вул. Центральна, 10, смт Теплиця',
        phone: '+380 XX XXX XX XX',
        email: 'info@ukrainian-dishes.com',
        rating: '4.8',
        isActive: true,
        deliveryTime: 35,
        imageUrl: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200',
        workingHours: '8:00 - 22:00',
      },
      {
        name: 'Coffee House Teplytsia',
        nameUk: 'Кавʼярня «Теплиця»',
        categoryId: foodCategoryId,
        description: 'Свіжа кава, десерти та сендвічі',
        address: 'вул. Незалежності, 3, смт Теплиця',
        phone: '+380 XX XXX XX XX',
        email: 'hello@coffee-teplytsia.ua',
        rating: '4.7',
        isActive: true,
        deliveryTime: 25,
        imageUrl: 'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=400&h=200',
        workingHours: '8:00 - 21:00',
      },
      {
        name: 'Dobrobut Supermarket',
        nameUk: 'Супермаркет "Добробут"',
        categoryId: groceryCategoryId,
        description: 'Wide range of products and essentials',
        address: 'вул. Шкільна, 5, смт Теплиця',
        phone: '+380 XX XXX XX XX',
        email: 'info@dobrobut.com',
        rating: '4.6',
        isActive: true,
        deliveryTime: 50,
        imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200',
        workingHours: '7:00 - 23:00',
      },
      {
        name: 'Fresh Farm Grocer',
        nameUk: 'Магазин «Свіжа Ферма»',
        categoryId: groceryCategoryId,
        description: 'Свіжі овочі, фрукти та молочні продукти',
        address: 'вул. Садова, 8, смт Теплиця',
        phone: '+380 XX XXX XX XX',
        email: 'farm@fresh.ua',
        rating: '4.5',
        isActive: true,
        deliveryTime: 40,
        imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&h=200',
        workingHours: '8:00 - 20:00',
      },
      {
        name: "Health+ Pharmacy",
        nameUk: "Аптека \"Здоров'я+\"",
        categoryId: pharmacyCategoryId,
        description: 'Medicine, vitamins and health products',
        address: 'вул. Миру, 12, смт Теплиця',
        phone: '+380 XX XXX XX XX',
        email: 'info@health-plus.com',
        rating: '4.9',
        isActive: true,
        deliveryTime: 25,
        imageUrl: 'https://images.unsplash.com/photo-1576602976047-174e57a47881?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200',
        workingHours: '24/7',
      },
      {
        name: 'QuickFix Service',
        nameUk: 'Сервіс «Швидкий Ремонт»',
        categoryId: servicesCategoryId,
        description: 'Компʼютерна допомога, ремонт побутової техніки',
        address: 'вул. Механізаторів, 2, смт Теплиця',
        phone: '+380 XX XXX XX XX',
        email: 'support@quickfix.ua',
        rating: '4.6',
        isActive: true,
        deliveryTime: 60,
        imageUrl: 'https://images.unsplash.com/photo-1518779578993-ec3579fee39f?auto=format&fit=crop&w=400&h=200',
        workingHours: '9:00 - 19:00',
      },
    ]
    for (const p of partnersData) {
      await partnersCol.updateOne(
        { $or: [ { name: p.name }, { nameUk: p.nameUk } ] },
        { $setOnInsert: { name: p.name, nameUk: p.nameUk, createdAt: new Date() }, $set: { description: p.description, address: p.address, phone: p.phone, email: p.email, rating: p.rating, isActive: p.isActive, deliveryTime: p.deliveryTime, imageUrl: p.imageUrl, workingHours: p.workingHours, categoryId: p.categoryId } },
        { upsert: true }
      )
    }

    const partnersList = await partnersCol.find({}).toArray()
    const restaurantPartnerId = partnersList.find((p: any) => p.name === 'Ukrainian Dishes Restaurant')?._id
    const coffeePartnerId = partnersList.find((p: any) => p.name === 'Coffee House Teplytsia')?._id
    const supermarketPartnerId = partnersList.find((p: any) => p.name === 'Dobrobut Supermarket')?._id
    const farmGrocerPartnerId = partnersList.find((p: any) => p.name === 'Fresh Farm Grocer')?._id
    const pharmacyPartnerId = partnersList.find((p: any) => p.name === 'Health+ Pharmacy')?._id
    const quickfixPartnerId = partnersList.find((p: any) => p.name === 'QuickFix Service')?._id

    // Seed products (idempotent upsert by name)
    console.log('📦 Seeding products...')
    const productsCol = await getCollection('products')
    const productsData = [
      {
        name: 'Traditional Borscht',
        nameUk: 'Борщ традиційний',
        description: 'Homemade borscht with fresh vegetables and meat',
        price: '120.00',
        categoryId: foodCategoryId,
        partnerId: restaurantPartnerId,
        imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250',
        isAvailable: true,
        rating: '4.8',
        deliveryTime: 30,
        unit: 'порція',
      },
      {
        name: 'Chicken Cutlet with Mashed Potatoes',
        nameUk: 'Котлета з пюре',
        description: 'Соковита куряча котлета з картопляним пюре',
        price: '95.00',
        categoryId: foodCategoryId,
        partnerId: restaurantPartnerId,
        imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&h=250',
        isAvailable: true,
        rating: '4.6',
        deliveryTime: 35,
        unit: 'порція',
      },
      {
        name: 'Rye Bread',
        nameUk: 'Хліб житній',
        description: 'Fresh rye bread from local bakery',
        price: '25.00',
        categoryId: groceryCategoryId,
        partnerId: supermarketPartnerId,
        imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250',
        isAvailable: true,
        rating: '4.9',
        deliveryTime: 45,
        unit: 'шт',
      },
      {
        name: 'Apples, 1kg',
        nameUk: 'Яблука, 1 кг',
        description: 'Сезонні яблука з місцевих садів',
        price: '35.00',
        categoryId: groceryCategoryId,
        partnerId: farmGrocerPartnerId,
        imageUrl: 'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?auto=format&fit=crop&w=400&h=250',
        isAvailable: true,
        rating: '4.5',
        deliveryTime: 40,
        unit: 'кг',
      },
      {
        name: 'B-Complex Vitamins',
        nameUk: 'Вітаміни групи B',
        description: 'Vitamin complex to support immunity',
        price: '180.00',
        categoryId: pharmacyCategoryId,
        partnerId: pharmacyPartnerId,
        imageUrl: 'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250',
        isAvailable: true,
        rating: '4.7',
        deliveryTime: 20,
        unit: 'упак',
      },
      {
        name: 'Pain Relief Tablets',
        nameUk: 'Знеболювальні таблетки',
        description: 'Ефективне полегшення болю, 12 шт.',
        price: '85.00',
        categoryId: pharmacyCategoryId,
        partnerId: pharmacyPartnerId,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=400&h=250',
        isAvailable: true,
        rating: '4.4',
        deliveryTime: 25,
        unit: 'упак',
      },
      {
        name: 'Cappuccino 300ml',
        nameUk: 'Капучино 300 мл',
        description: 'Ароматна кава з молочною пінкою',
        price: '55.00',
        categoryId: foodCategoryId,
        partnerId: coffeePartnerId,
        imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&h=250',
        isAvailable: true,
        rating: '4.8',
        deliveryTime: 20,
        unit: 'склянка',
      },
      {
        name: 'Computer Diagnostics',
        nameUk: 'Діагностика компʼютера',
        description: 'Первинна діагностика несправностей ПК/ноутбука',
        price: '200.00',
        categoryId: servicesCategoryId,
        partnerId: quickfixPartnerId,
        imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&h=250',
        isAvailable: true,
        rating: '4.6',
        deliveryTime: 60,
        unit: 'послуга',
      },
      {
        name: 'Home Cleaning (2h)',
        nameUk: 'Прибирання квартири (2 год)',
        description: 'Базове прибирання квартири протягом 2 годин',
        price: '400.00',
        categoryId: servicesCategoryId,
        partnerId: quickfixPartnerId,
        imageUrl: 'https://images.unsplash.com/photo-1583947581924-860bda6a26f4?auto=format&fit=crop&w=400&h=250',
        isAvailable: true,
        rating: '4.3',
        deliveryTime: 90,
        unit: 'послуга',
      },
    ]
    for (const pr of productsData) {
      await productsCol.updateOne(
        { $or: [ { name: pr.name }, { nameUk: pr.nameUk } ] },
        { $setOnInsert: { name: pr.name, nameUk: pr.nameUk, createdAt: new Date() }, $set: { description: pr.description, price: pr.price, categoryId: pr.categoryId, partnerId: pr.partnerId, imageUrl: pr.imageUrl, isAvailable: pr.isAvailable, rating: pr.rating, deliveryTime: pr.deliveryTime, unit: pr.unit } },
        { upsert: true }
      )
    }

    // Seed admin user (idempotent upsert by username)
    console.log('👤 Seeding admin user...')
    const hashedPassword = await bcrypt.hash('admin123', 10)
    const usersCol = await getCollection('users')
    await usersCol.updateOne(
      { username: 'admin' },
      {
        $setOnInsert: { createdAt: new Date() },
        $set: {
          password: hashedPassword,
          firstName: 'Адміністратор',
          lastName: 'Системи',
          email: 'admin@teplytsia-delivery.ua',
          phone: '+380501234567',
          role: 'admin',
        },
      },
      { upsert: true }
    )

    // Seed test customer user
    console.log('👤 Seeding test customer user...')
    const testPass = await bcrypt.hash('password123', 10)
    await usersCol.updateOne(
      { username: 'testuser' },
      {
        $setOnInsert: { createdAt: new Date() },
        $set: {
          password: testPass,
          firstName: 'Тестовий',
          lastName: 'Користувач',
          email: 'testuser@example.com',
          phone: '+380671112233',
          role: 'customer',
        },
      },
      { upsert: true }
    )

    // Seed a sample order and its status history for the Track page
    console.log('🧾 Seeding sample order for tracking...')
    const freshTestUser = await usersCol.findOne({ username: 'testuser' })
    const ordersCol = await getCollection('orders')
    const orderNumber = 'ТД-0001'
    const existingOrder = await ordersCol.findOne({ orderNumber })
    let orderId: any
    if (existingOrder) {
      orderId = existingOrder._id
      await ordersCol.updateOne(
        { _id: orderId },
        {
          $set: {
            status: existingOrder.status || 'pending',
            totalAmount: existingOrder.totalAmount || '255.00',
            deliveryType: existingOrder.deliveryType || 'asap',
            phone: existingOrder.phone || '+380671112233',
          },
        }
      )
    } else {
      const insertRes = await ordersCol.insertOne({
        orderNumber,
        customerId: freshTestUser?._id?.toString() || null,
        status: 'pending',
        totalAmount: '255.00',
        deliveryFee: '40.00',
        paymentMethod: 'cash',
        deliveryType: 'asap',
        firstName: 'Тестовий',
        lastName: 'Користувач',
        phone: '+380671112233',
        email: 'testuser@example.com',
        city: 'смт Теплиця',
        street: 'Центральна',
        building: '1',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      orderId = insertRes.insertedId
    }

    const statusCol = await getCollection('order_status_history')
    const existingHistory = await statusCol.find({ orderId: orderId?.toString() }).toArray()
    if (existingHistory.length === 0) {
      await statusCol.insertMany([
        { orderId: orderId?.toString(), status: 'pending', timestamp: new Date(Date.now() - 1000 * 60 * 60), note: 'Замовлення створено' },
        { orderId: orderId?.toString(), status: 'confirmed', timestamp: new Date(Date.now() - 1000 * 60 * 30), note: 'Замовлення підтверджено' },
        { orderId: orderId?.toString(), status: 'preparing', timestamp: new Date(Date.now() - 1000 * 60 * 20), note: 'Готується до відправки' },
      ])
    }

    console.log('✅ Database seeding completed successfully!')
  } catch (error) {
    console.error('❌ Error seeding database:', error)
    throw error
  }
}

// Run seeding if this file is executed directly (ESM-safe)
const isDirectRun = typeof process !== 'undefined' && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isDirectRun) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
}
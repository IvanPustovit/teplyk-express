import TelegramBot from 'node-telegram-bot-api'
import { getCollection } from './db'
import bcrypt from 'bcryptjs'

const token = process.env.TELEGRAM_BOT_TOKEN

if (!token) {
  console.warn('TELEGRAM_BOT_TOKEN is not defined. Telegram bot will not be available.')
}

let bot: TelegramBot | null = null

if (token) {
  bot = new TelegramBot(token, { polling: true })
}

// Bot command handlers
export function initTelegramBot() {
  if (!bot) {
    console.warn('Telegram bot is not initialized')
    return
  }

  // Start command
  bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id
    const welcomeMessage = `🚚 Вітаємо в Теплик Delivery!

Я можу допомогти вам:
📱 Переглянути каталог товарів
🛒 Зробити замовлення
📦 Відстежити замовлення
📍 Дізнатись про доставку

Використовуйте команди:
/catalog - Переглянути каталог
/order - Зробити замовлення
/track - Відстежити замовлення
/help - Допомога`

    bot?.sendMessage(chatId, welcomeMessage)
  })

  // Help command
  bot.onText(/\/help/, async (msg) => {
    const chatId = msg.chat.id
    const helpMessage = `📋 Доступні команди:

/start - Почати роботу з ботом
/catalog - Переглянути каталог товарів
/order - Зробити замовлення
/track <номер> - Відстежити замовлення
/contact - Контактна інформація
/help - Ця довідка

💡 Також ви можете написати назву товару для пошуку!`

    bot?.sendMessage(chatId, helpMessage)
  })

  // Catalog command
  bot.onText(/\/catalog/, async (msg) => {
    const chatId = msg.chat.id
    
    try {
      const categoriesCol = await getCollection('categories')
      const categoriesList = await categoriesCol.find({}).toArray()
      
      const keyboard = {
        inline_keyboard: categoriesList.map((category: any) => [{
          text: category.nameUk,
          callback_data: `category_${category.id || category._id}`
        }])
      }
      
      bot?.sendMessage(chatId, '📱 Оберіть категорію:', { reply_markup: keyboard })
    } catch (error) {
      bot?.sendMessage(chatId, '❌ Помилка завантаження каталогу. Спробуйте пізніше.')
    }
  })

  // Track order command
  bot.onText(/\/track (.+)/, async (msg, match) => {
    const chatId = msg.chat.id
    const orderNumber = match?.[1]
    
    if (!orderNumber) {
      bot?.sendMessage(chatId, '❌ Будь ласка, вкажіть номер замовлення.\nПриклад: /track ТД-001234')
      return
    }
    
    try {
      const ordersCol = await getCollection('orders')
      const order = await ordersCol.findOne({ orderNumber })
      
      if (!order) {
        bot?.sendMessage(chatId, '❌ Замовлення не знайдено. Перевірте правильність номера.')
        return
      }
      
      const statusLabels: Record<string, string> = {
        pending: '⏳ Очікується',
        confirmed: '✅ Підтверджено',
        preparing: '👨‍🍳 Готується',
        delivering: '🚚 Доставляється',
        delivered: '✅ Доставлено',
        cancelled: '❌ Скасовано'
      }
      
      const statusMessage = `📦 Замовлення #${order.orderNumber}

📊 Статус: ${statusLabels[order.status] || order.status}
💰 Сума: ${order.totalAmount} ₴
📅 Створено: ${new Date(order.createdAt).toLocaleString('uk-UA')}
📍 Адреса: ${order.city}, ${order.street} ${order.building}
📞 Телефон: ${order.phone}`

      bot?.sendMessage(chatId, statusMessage)
    } catch (error) {
      bot?.sendMessage(chatId, '❌ Помилка отримання інформації про замовлення.')
    }
  })

  // Contact command
  bot.onText(/\/contact/, async (msg) => {
    const chatId = msg.chat.id
    const contactMessage = `📞 Контакти Теплик Delivery:

☎️ Телефон: +380 XX XXX XX XX
📧 Email: info@teplytsia-delivery.ua
🕐 Графік роботи: 8:00 - 23:00

📍 Зона доставки:
• Теплиця
• Підмихайля
• Красне
• Берегове
• Великі Геївці
• Малі Геївці

🚚 Вартість доставки: 30 ₴
🎁 Безкоштовна доставка від 300 ₴`

    bot?.sendMessage(chatId, contactMessage)
  })

  // Handle callback queries (category selection)
  bot.on('callback_query', async (callbackQuery) => {
    const message = callbackQuery.message
    const chatId = message?.chat.id
    const data = callbackQuery.data
    
    if (!chatId || !data) return
    
    if (data.startsWith('category_')) {
      const categoryId = data.replace('category_', '')
      
      try {
        const productsCol = await getCollection('products')
        const productsList = await productsCol.find({ categoryId }).limit(10).toArray()
        
        if (productsList.length === 0) {
          bot?.sendMessage(chatId, '❌ В цій категорії поки немає товарів.')
          return
        }
        
        let productsMessage = '🛍️ Товари в категорії:\n\n'
        
        productsList.forEach((product: any) => {
          productsMessage += `📦 ${product.nameUk}\n💰 ${product.price} ₴\n🕐 Доставка: ${product.deliveryTime} хв\n\n`
        })
        
        productsMessage += 'Для замовлення зверніться за номером: +380 XX XXX XX XX'
        
        bot?.sendMessage(chatId, productsMessage)
      } catch (error) {
        bot?.sendMessage(chatId, '❌ Помилка завантаження товарів.')
      }
    }
    
    // Answer callback query to remove loading state
    bot?.answerCallbackQuery(callbackQuery.id)
  })

  // Handle product search
  bot.on('message', async (msg) => {
    const chatId = msg.chat.id
    const messageText = msg.text?.toLowerCase()
    
    // Skip commands
    if (!messageText || messageText.startsWith('/')) return
    
    try {
      const productsCol = await getCollection('products')
      const searchResults = await productsCol.find({
        $or: [
          { nameUk: { $regex: messageText, $options: 'i' } },
          { name: { $regex: messageText, $options: 'i' } },
        ]
      }).limit(5).toArray()
      
      if (searchResults.length === 0) {
        bot?.sendMessage(chatId, '❌ Товарів за вашим запитом не знайдено. Спробуйте використати команду /catalog для перегляду всіх категорій.')
        return
      }
      
      let searchMessage = `🔍 Знайдені товари за запитом "${messageText}":\n\n`
      
      searchResults.forEach((product: any) => {
        searchMessage += `📦 ${product.nameUk}\n💰 ${product.price} ₴\n🕐 Доставка: ${product.deliveryTime} хв\n⭐ Рейтинг: ${product.rating}\n\n`
      })
      
      searchMessage += 'Для замовлення зверніться за номером: +380 XX XXX XX XX або створіть замовлення на сайті.'
      
      bot?.sendMessage(chatId, searchMessage)
    } catch (error) {
      console.error('Search error:', error)
    }
  })

  console.log('Telegram bot initialized successfully!')
}

export { bot }
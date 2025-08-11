import { seedDatabase } from './seed-data'
import { initTelegramBot } from './telegram-bot'

export async function initializeApp() {
  console.log('🚀 Initializing Теплик Delivery Platform...')
  
  try {
    // Seed database if needed
    console.log('🗃️  Setting up database...')
    await seedDatabase()
    
    // Initialize Telegram bot
    console.log('🤖 Starting Telegram bot...')
    initTelegramBot()
    
    console.log('✅ Application initialized successfully!')
  } catch (error) {
    console.error('❌ Error initializing application:', error)
    throw error
  }
}

// Auto-initialize if running in development
if (process.env.NODE_ENV === 'development') {
  initializeApp().catch(console.error)
}
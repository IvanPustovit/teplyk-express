#!/usr/bin/env node

import { execSync } from 'child_process'
import { existsSync } from 'fs'

console.log('🚀 Starting Теплик Delivery Platform (Next.js)...')

// Check if .env.local exists
if (!existsSync('.env.local')) {
  console.log('⚠️  .env.local file not found. Please create it based on .env.local.example')
  process.exit(1)
}

// Check for MongoDB env vars
if (!process.env.MONGODB_URI) {
  console.log('⚠️  MONGODB_URI is not set in environment. Please set it in .env.local')
  process.exit(1)
}

try {
  console.log('📦 Installing dependencies...')
  execSync('npm install', { stdio: 'inherit' })
  
  console.log('🗃️  Ensuring database has seed data (MongoDB)...')
  
  console.log('🌱 Seeding database...')
  execSync('npx tsx lib/seed-data.ts', { stdio: 'inherit' })
  
  console.log('🤖 Initializing Telegram bot...')
  
  console.log('▲ Starting Next.js development server...')
  execSync('npm run dev', { stdio: 'inherit' })
} catch (error) {
  console.error('❌ Error starting application:', error)
  process.exit(1)
}
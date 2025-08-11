import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { getCollection } from './db'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null
        }

        try {
          const usersCol = await getCollection('users')
          const identifier = String(credentials.username).trim()
          const user = await usersCol.findOne({
            $or: [
              { username: identifier },
              { email: identifier }
            ]
          })

          if (!user) {
            return null
          }

          const isPasswordValid = await bcrypt.compare(credentials.password, user.password)

          if (!isPasswordValid) {
            return null
          }

          return {
            id: String(user._id),
            email: user.email ?? null,
            name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username,
            image: null,
            // role passed via callbacks
            ...(user.role ? { role: user.role } : {}),
          } as any
        } catch (error) {
          console.error('Auth error:', error)
          return null
        }
      }
    })
  ],
  session: {
    strategy: 'jwt'
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user && 'role' in user) {
        ;(token as any).role = (user as any).role
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub as string
        ;(session.user as any).role = (token as any).role
      }
      return session
    }
  },
  pages: {
    signIn: '/auth/login',
  }
}
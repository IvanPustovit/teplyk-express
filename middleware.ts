import { withAuth } from "next-auth/middleware"

export default withAuth(
  function middleware(req) {
    // Add any middleware logic here
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Check if the user is trying to access admin routes
        if (req.nextUrl.pathname.startsWith("/admin") || req.nextUrl.pathname.startsWith("/api/admin")) {
          return token?.role === "admin"
        }
        
        // Check if the user is trying to access partner routes
        if (req.nextUrl.pathname.startsWith("/partner") || req.nextUrl.pathname.startsWith("/api/partner")) {
          return token?.role === "partner" || token?.role === "admin"
        }
        
        // For other protected routes, just check if user is authenticated
        if (req.nextUrl.pathname.startsWith("/profile")) {
          return !!token
        }
        
        return true
      },
    },
  }
)

export const config = {
  matcher: [
    "/admin/:path*",
    "/partner/:path*",
    "/profile/:path*",
    "/api/admin/:path*",
    "/api/partner/:path*"
  ]
}
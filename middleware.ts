// middleware.ts
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  if (pathname === '/login') return NextResponse.next()

  // supabase-js simpan session di cookie dengan nama sb-<project-ref>-auth-token
  const hasCookie = request.cookies.getAll()
    .some(c => c.name.startsWith('sb-') && c.name.endsWith('-auth-token'))

  if (!hasCookie) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
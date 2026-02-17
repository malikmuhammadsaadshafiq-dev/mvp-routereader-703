import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'RouteReader - API Documentation Generator',
  description: 'Analyze backend source code to extract and document REST API endpoints',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  )
}
import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'TS-AI-PYTHON Chat',
  description: 'A TypeScript AI chat application with FastAPI backend',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}

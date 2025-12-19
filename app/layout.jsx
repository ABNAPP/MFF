import './globals.css'

export const metadata = {
  title: 'MFFI Dashboard',
  description: 'Market Fear & FOMO Index Dashboard',
}

export default function RootLayout({ children }) {
  return (
    <html lang="sv">
      <body>{children}</body>
    </html>
  )
}


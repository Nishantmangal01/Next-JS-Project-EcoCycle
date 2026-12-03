// layout.js - wraps every page: Navbar on top, Footer at the bottom (the same as EcoCycle.jsx in React)
import './globals.css'

import Navbar from './Components/Navbar.js'
import Footer from './Components/Footer.js'

export const metadata = {
  title: 'EcoCycle',
  description: 'E-Waste Collection and EPR Records',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="eco-app">
          <Navbar />
          <main className="eco-main">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  )
}

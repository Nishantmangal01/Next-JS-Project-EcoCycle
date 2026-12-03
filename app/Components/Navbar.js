'use client'
// Navbar.js - logo, links based on the logged-in role, and Logout
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { getStoredUser } from '../Axios.js'

function Navbar() {
  const router = useRouter()
  const pathname = usePathname() // makes the navbar refresh whenever the page changes (for example after login)
  const [user, setUser] = useState(null)

  useEffect(() => {
    setUser(getStoredUser())
  }, [pathname])

  // Remove the saved user and go to the home page
  function handleLogout() {
    localStorage.removeItem('ecoUser')
    setUser(null)
    router.push('/')
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="logo">EcoCycle</Link>

        <nav className="nav-links">
          {!user && (
            <>
              <Link href="/login">Login</Link>
              <Link href="/register">Register</Link>
            </>
          )}

          {user && user.role === 'citizen' && (
            <>
              <Link href="/requests">My Requests</Link>
              <Link href="/requests/new">New Request</Link>
            </>
          )}

          {user && user.role === 'partner' && <Link href="/partner">Dashboard</Link>}

          {user && user.role === 'admin' && <Link href="/admin">Admin</Link>}

          {user && (
            <>
              <span className="nav-user">{user.username} ({user.role})</span>
              <button className="btn btn-outline btn-small" onClick={handleLogout}>Logout</button>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

export default Navbar

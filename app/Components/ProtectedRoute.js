'use client'
// ProtectedRoute.js - redirects to /login if not logged in or the role is wrong.
// This is only for a better user experience. The real protection is on the server.
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getStoredUser } from '../Axios.js'

function ProtectedRoute({ allowedRoles, children }) {
  const router = useRouter()
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    const user = getStoredUser()
    if (!user || !allowedRoles.includes(user.role)) {
      router.replace('/login')
    } else {
      setAllowed(true)
    }
  }, [])

  return allowed ? children : null
}

export default ProtectedRoute

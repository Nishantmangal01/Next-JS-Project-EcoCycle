'use client'
// AdminLayout.js - nested routes: side links on the left, the chosen admin page in {children}
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ProtectedRoute from '@/app/Components/ProtectedRoute.js'

function AdminLink({ href, end, children }) {
  const pathname = usePathname()
  const isActive = end ? pathname === href : pathname === href || pathname.startsWith(href + '/')
  return <Link href={href} className={isActive ? 'active' : ''}>{children}</Link>
}

export default function AdminLayout({ children }) {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <AdminLink href="/admin" end>Home</AdminLink>
          <AdminLink href="/admin/partners">Partners</AdminLink>
          <AdminLink href="/admin/requests">Requests</AdminLink>
          <AdminLink href="/admin/organizations">Organizations</AdminLink>
          <AdminLink href="/admin/epr">EPR Records</AdminLink>
          <AdminLink href="/admin/audit">Audit Log</AdminLink>
        </aside>

        <section>{children}</section>
      </div>
    </ProtectedRoute>
  )
}

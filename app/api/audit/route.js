// GET /api/audit
import { AuditLog } from '@/models'
import { apiHandler, sendResponse, requireLogin, requireRole } from '@/lib/helpers'

export const GET = apiHandler(async (req) => {
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'admin')
  if (roleError) return roleError

  const logs = await AuditLog.find().populate('performedBy', 'username role').sort({ createdAt: -1 })
  return sendResponse(200, 'Audit log loaded', logs)
})

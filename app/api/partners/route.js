// GET /api/partners
import { User } from '@/models'
import { apiHandler, sendResponse, requireLogin, requireRole } from '@/lib/helpers'

// List all partner users (password hash is never sent)
export const GET = apiHandler(async (req) => {
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'admin')
  if (roleError) return roleError

  const partners = await User.find({ role: 'partner' }).select('-password').sort({ createdAt: -1 })
  return sendResponse(200, 'Partners loaded', partners)
})

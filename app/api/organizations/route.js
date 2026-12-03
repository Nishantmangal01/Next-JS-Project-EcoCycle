// GET and POST /api/organizations
import { Organization } from '@/models'
import { apiHandler, sendResponse, readBody, requireLogin, requireRole } from '@/lib/helpers'

export const GET = apiHandler(async (req) => {
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'admin')
  if (roleError) return roleError

  const organizations = await Organization.find().sort({ createdAt: -1 })
  return sendResponse(200, 'Organizations loaded', organizations)
})

export const POST = apiHandler(async (req) => {
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'admin')
  if (roleError) return roleError

  const { name, contactEmail } = await readBody(req)
  if (!name || !contactEmail) {
    return sendResponse(400, 'Name and contact email are required')
  }
  if (!contactEmail.includes('@')) {
    return sendResponse(400, 'Enter a valid contact email')
  }

  const organization = await Organization.create({ name, contactEmail, createdBy: user._id })
  return sendResponse(201, 'Organization added', organization)
})

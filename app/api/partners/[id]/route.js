// PATCH /api/partners/:id
import { User } from '@/models'
import { apiHandler, sendResponse, readBody, requireLogin, requireRole, isValidId, writeAudit } from '@/lib/helpers'

// Approve or reject a partner
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'admin')
  if (roleError) return roleError

  const { approvalStatus } = await readBody(req)
  if (!isValidId(id)) {
    return sendResponse(400, 'Invalid partner id')
  }
  if (!['Approved', 'Rejected'].includes(approvalStatus)) {
    return sendResponse(400, 'approvalStatus must be Approved or Rejected')
  }

  const partner = await User.findOne({ _id: id, role: 'partner' })
  if (!partner) {
    return sendResponse(404, 'Partner not found')
  }

  partner.approvalStatus = approvalStatus
  await partner.save()
  await writeAudit(`Partner ${partner.username} ${approvalStatus.toLowerCase()}`, user._id, 'Partner', partner._id)

  const partnerData = partner.toObject()
  delete partnerData.password
  return sendResponse(200, `Partner ${approvalStatus.toLowerCase()}`, partnerData)
})

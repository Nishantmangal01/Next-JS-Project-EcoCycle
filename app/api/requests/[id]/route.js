// GET and PATCH /api/requests/:id
import { User, Request, AuditLog } from '@/models'
import {
  apiHandler,
  sendResponse,
  readBody,
  requireLogin,
  requireRole,
  isApprovedPartner,
  isValidId,
  writeAudit,
  REQUEST_STATUSES,
} from '@/lib/helpers'

// Get one request with its status history (from the audit log)
export const GET = apiHandler(async (req, { params }) => {
  const { id } = await params
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse

  if (!isValidId(id)) {
    return sendResponse(400, 'Invalid request id')
  }

  const request = await Request.findById(id)
    .populate('citizenId', 'username city')
    .populate('partnerId', 'username partnerType')
  if (!request) {
    return sendResponse(404, 'Request not found')
  }

  // Access rules per role
  if (user.role === 'citizen' && String(request.citizenId._id) !== String(user._id)) {
    return sendResponse(403, 'This is not your request')
  }
  if (user.role === 'partner') {
    if (!isApprovedPartner(user)) {
      return sendResponse(403, 'Only approved partners can view requests')
    }
    const assignedToOther = request.partnerId && String(request.partnerId._id) !== String(user._id)
    if (assignedToOther) {
      return sendResponse(403, 'This request is assigned to another partner')
    }
  }

  const history = await AuditLog.find({ targetType: 'Request', targetId: request._id })
    .populate('performedBy', 'username role')
    .sort({ createdAt: 1 })
  return sendResponse(200, 'Request loaded', { request, history })
})

// Update status, partner and verified weight (approved partner or admin only)
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'partner', 'admin')
  if (roleError) return roleError

  if (!isValidId(id)) {
    return sendResponse(400, 'Invalid request id')
  }
  if (user.role === 'partner' && !isApprovedPartner(user)) {
    return sendResponse(403, 'Your partner account is not approved yet')
  }

  const request = await Request.findById(id)
  if (!request) {
    return sendResponse(404, 'Request not found')
  }

  const { status, partnerId, verifiedWeightKg } = await readBody(req)

  // A Verified request is final: its weight may already be copied into an EPR record
  if (request.status === 'Verified') {
    return sendResponse(400, 'This request is already Verified and cannot be changed')
  }

  // A partner can only work on open requests or requests assigned to them
  if (user.role === 'partner' && request.partnerId && String(request.partnerId) !== String(user._id)) {
    return sendResponse(403, 'This request is assigned to another partner')
  }

  // Validate the new values
  if (status !== undefined && !REQUEST_STATUSES.includes(status)) {
    return sendResponse(400, 'Invalid status')
  }
  if (verifiedWeightKg !== undefined && !(Number(verifiedWeightKg) > 0)) {
    return sendResponse(400, 'Verified weight must be a positive number')
  }
  if (partnerId !== undefined) {
    if (user.role !== 'admin') {
      return sendResponse(403, 'Only an admin can assign a partner')
    }
    if (!isValidId(partnerId)) {
      return sendResponse(400, 'Invalid partner id')
    }
    const partner = await User.findById(partnerId)
    if (!partner || !isApprovedPartner(partner)) {
      return sendResponse(400, 'Partner not found or not approved')
    }
  }

  const finalWeight = verifiedWeightKg !== undefined ? Number(verifiedWeightKg) : request.verifiedWeightKg
  if (status === 'Verified' && !finalWeight) {
    return sendResponse(400, 'Enter the verified weight before marking a request Verified')
  }

  const auditActions = []

  // A partner who works on a request becomes its assigned partner
  if (user.role === 'partner' && !request.partnerId) {
    request.partnerId = user._id
    auditActions.push('Request taken by partner ' + user.username)
  }
  if (partnerId !== undefined && String(request.partnerId) !== String(partnerId)) {
    request.partnerId = partnerId
    auditActions.push('Partner assigned by admin')
  }
  if (status !== undefined && status !== request.status) {
    request.status = status
    auditActions.push('Status changed to ' + status)
  }
  if (verifiedWeightKg !== undefined && Number(verifiedWeightKg) !== request.verifiedWeightKg) {
    request.verifiedWeightKg = Number(verifiedWeightKg)
    auditActions.push('Verified weight set to ' + Number(verifiedWeightKg) + ' kg')
  }

  if (auditActions.length === 0) {
    return sendResponse(200, 'Nothing changed', request)
  }

  await request.save()
  for (const action of auditActions) {
    await writeAudit(action, user._id, 'Request', request._id)
  }
  return sendResponse(200, 'Request updated', request)
})

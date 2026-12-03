// GET and POST /api/epr
import { User, Request, Organization, EprRecord } from '@/models'
import { apiHandler, sendResponse, readBody, requireLogin, requireRole, isValidId, writeAudit } from '@/lib/helpers'

export const GET = apiHandler(async (req) => {
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'admin')
  if (roleError) return roleError

  const records = await EprRecord.find()
    .populate('organizationId', 'name')
    .populate('requestId', 'deviceType quantity city')
    .populate('recycledBy', 'username organizationName')
    .sort({ createdAt: -1 })
  return sendResponse(200, 'EPR records loaded', records)
})

// Create an EPR record. Allowed only for a Verified request.
export const POST = apiHandler(async (req) => {
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'admin')
  if (roleError) return roleError

  const { organizationId, requestId, recycledBy, notes } = await readBody(req)

  if (!organizationId || !requestId || !recycledBy) {
    return sendResponse(400, 'Organization, request and recycler are required')
  }
  if (!isValidId(organizationId) || !isValidId(requestId) || !isValidId(recycledBy)) {
    return sendResponse(400, 'One of the ids is invalid')
  }

  const organization = await Organization.findById(organizationId)
  if (!organization) {
    return sendResponse(404, 'Organization not found')
  }

  const request = await Request.findById(requestId)
  if (!request) {
    return sendResponse(404, 'Request not found')
  }
  if (request.status !== 'Verified') {
    return sendResponse(400, 'EPR records can only be created for Verified requests')
  }

  const alreadyRecorded = await EprRecord.findOne({ requestId })
  if (alreadyRecorded) {
    return sendResponse(409, 'An EPR record already exists for this request')
  }

  const recycler = await User.findOne({ _id: recycledBy, role: 'partner', partnerType: 'recycler' })
  if (!recycler) {
    return sendResponse(400, 'Recycler must be a partner of type recycler')
  }

  const record = await EprRecord.create({
    organizationId,
    requestId,
    weightKg: request.verifiedWeightKg, // copied from the verified request
    recycledBy,
    notes,
    createdBy: user._id,
  })
  await writeAudit(
    `EPR record created for ${organization.name} (${request.verifiedWeightKg} kg)`,
    user._id,
    'EprRecord',
    record._id
  )
  return sendResponse(201, 'EPR record created', record)
})

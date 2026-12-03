// GET and POST /api/requests
import { Request } from '@/models'
import { apiHandler, sendResponse, readBody, requireLogin, requireRole, isApprovedPartner, writeAudit } from '@/lib/helpers'

// List requests: citizen sees own, partner sees open or assigned, admin sees all
export const GET = apiHandler(async (req) => {
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse

  let filter = {}

  if (user.role === 'citizen') {
    filter = { citizenId: user._id }
  } else if (user.role === 'partner') {
    if (!isApprovedPartner(user)) {
      return sendResponse(403, `Your partner account is ${user.approvalStatus}. Only approved partners can see requests`)
    }
    // open requests (not taken yet) or requests assigned to this partner
    filter = { $or: [{ partnerId: { $exists: false } }, { partnerId: null }, { partnerId: user._id }] }
  }

  const requests = await Request.find(filter)
    .populate('citizenId', 'username city')
    .populate('partnerId', 'username partnerType')
    .sort({ createdAt: -1 })
  return sendResponse(200, 'Requests loaded', requests)
})

// Create a request (citizen only)
export const POST = apiHandler(async (req) => {
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'citizen')
  if (roleError) return roleError

  const { deviceType, quantity, address, city, description } = await readBody(req)

  if (!deviceType || !quantity || !address || !city) {
    return sendResponse(400, 'Device type, quantity, address and city are required')
  }
  if (!Request.schema.path('deviceType').enumValues.includes(deviceType)) {
    return sendResponse(400, 'Invalid device type')
  }
  if (!(Number(quantity) >= 1)) {
    return sendResponse(400, 'Quantity must be a positive number')
  }

  const newRequest = await Request.create({
    citizenId: user._id,
    deviceType,
    quantity: Number(quantity),
    address,
    city,
    description,
  })
  await writeAudit('Request created', user._id, 'Request', newRequest._id)
  return sendResponse(201, 'Pickup request created', newRequest)
})

// GET /api/stats
import { User, Request, EprRecord } from '@/models'
import { apiHandler, sendResponse, requireLogin, requireRole, REQUEST_STATUSES } from '@/lib/helpers'

export const GET = apiHandler(async (req) => {
  const { user, errorResponse } = await requireLogin(req)
  if (errorResponse) return errorResponse
  const roleError = requireRole(user, 'admin')
  if (roleError) return roleError

  const totalRequests = await Request.countDocuments()
  const partnerCount = await User.countDocuments({ role: 'partner' })
  const eprRecordCount = await EprRecord.countDocuments()

  // requests by status (every status is listed, even when it is 0)
  const requestsByStatus = {}
  for (const status of REQUEST_STATUSES) {
    requestsByStatus[status] = await Request.countDocuments({ status })
  }

  const weightResult = await Request.aggregate([
    { $match: { status: 'Verified' } },
    { $group: { _id: null, total: { $sum: '$verifiedWeightKg' } } },
  ])
  const totalVerifiedWeightKg = weightResult.length > 0 ? weightResult[0].total : 0

  return sendResponse(200, 'Stats loaded', {
    totalRequests,
    requestsByStatus,
    totalVerifiedWeightKg,
    partnerCount,
    eprRecordCount,
  })
})

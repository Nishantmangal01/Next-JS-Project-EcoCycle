// POST /api/auth/register
import bcrypt from 'bcryptjs'
import { User } from '@/models'
import { apiHandler, sendResponse, readBody } from '@/lib/helpers'

// Register a citizen or a partner (admin can never register here)
export const POST = apiHandler(async (req) => {
  const { username, email, password, role, partnerType, organizationName, city } = await readBody(req)

  if (!username || !email || !password || !role || !city) {
    return sendResponse(400, 'Username, email, password, role and city are required')
  }
  if (!['citizen', 'partner'].includes(role)) {
    return sendResponse(400, 'Role must be citizen or partner')
  }
  if (password.length < 6) {
    return sendResponse(400, 'Password must be at least 6 characters')
  }
  if (role === 'partner' && !['center', 'recycler'].includes(partnerType)) {
    return sendResponse(400, 'Partner type must be center or recycler')
  }

  const emailLower = email.toLowerCase().trim()
  const existingUser = await User.findOne({ email: emailLower })
  if (existingUser) {
    return sendResponse(409, 'This email is already registered')
  }

  const hashedPassword = await bcrypt.hash(password, 10)
  const newUser = { username, email: emailLower, password: hashedPassword, role, city }
  if (role === 'partner') {
    newUser.partnerType = partnerType
    newUser.organizationName = organizationName
    newUser.approvalStatus = 'Pending'
  }
  const savedUser = await User.create(newUser)

  if (role === 'partner') {
    return sendResponse(201, 'Registered. Please wait for admin approval', { id: savedUser._id })
  }
  return sendResponse(201, 'Registered successfully', { id: savedUser._id })
})

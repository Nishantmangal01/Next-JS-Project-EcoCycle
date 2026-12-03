// POST /api/auth/login
import bcrypt from 'bcryptjs'
import { User } from '@/models'
import { apiHandler, sendResponse, readBody } from '@/lib/helpers'

// Login: checks the password and returns id, username and role (never the hash)
export const POST = apiHandler(async (req) => {
  const { email, password } = await readBody(req)
  if (!email || !password) {
    return sendResponse(400, 'Email and password are required')
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() })
  const passwordMatches = user ? await bcrypt.compare(password, user.password) : false
  if (!user || !passwordMatches) {
    return sendResponse(401, 'Wrong email or password')
  }

  return sendResponse(200, 'Login successful', {
    id: user._id,
    username: user.username,
    role: user.role,
  })
})

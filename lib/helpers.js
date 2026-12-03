// helpers.js - shared helpers for the API routes (the same helpers that were at the top of server.js)
// Sections: 1 imports, 2 helper functions, 3 database connection, 4 helper middleware, 5 error handling

// ================= 1. IMPORTS =================
import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { User, AuditLog } from '@/models'

// ================= 2. HELPER FUNCTIONS =================
export const REQUEST_STATUSES = ['Requested', 'Scheduled', 'Picked Up', 'Delivered to Recycler', 'Verified', 'Rejected']

// Sends every response in the same shape: { success, message, data }
export function sendResponse(statusCode, message, data = null) {
  return NextResponse.json({ success: statusCode < 400, message, data }, { status: statusCode })
}

// Checks that a text is a valid MongoDB ObjectId
export function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id)
}

// Reads the JSON body of a request (an empty object if there is none)
export async function readBody(req) {
  try {
    return await req.json()
  } catch {
    return {}
  }
}

// Saves one audit log entry (who did what, and when)
export async function writeAudit(action, performedBy, targetType, targetId) {
  await AuditLog.create({ action, performedBy, targetType, targetId })
}

// ================= 3. DATABASE CONNECTION =================
// Connects once and reuses the same connection, so a new one is not opened on every request.
const cache = globalThis.ecoCycleMongoose || (globalThis.ecoCycleMongoose = { connection: null, promise: null })

async function connectDatabase() {
  if (cache.connection) return cache.connection
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Create a .env file (see .env.example).')
  }
  if (!cache.promise) {
    cache.promise = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
      .then((connection) => {
        console.log('MongoDB connected')
        return connection
      })
      .catch((error) => {
        cache.promise = null // allow a retry on the next request
        throw error
      })
  }
  cache.connection = await cache.promise
  return cache.connection
}

// ================= 4. HELPER MIDDLEWARE =================
// Reads x-user-id and finds that user in MongoDB.
// The role always comes from the database, never from the browser.
export async function requireLogin(req) {
  const userId = req.headers.get('x-user-id')
  if (!userId || !isValidId(userId)) {
    return { errorResponse: sendResponse(401, 'Please log in first') }
  }
  const user = await User.findById(userId)
  if (!user) {
    return { errorResponse: sendResponse(401, 'User not found. Please log in again') }
  }
  return { user }
}

// Allows the request only if the logged-in user has one of the given roles
export function requireRole(user, ...allowedRoles) {
  if (!allowedRoles.includes(user.role)) {
    return sendResponse(403, 'You are not allowed to do this')
  }
  return null
}

// Partners must be approved by the admin before they can work on requests
export function isApprovedPartner(user) {
  return user.role === 'partner' && user.approvalStatus === 'Approved'
}

// ================= 5. ERROR HANDLING =================
// Wraps every route: connects to the database first, and hides stack traces from the browser
// (they are only printed in the server terminal)
export function apiHandler(handler) {
  return async (req, context) => {
    try {
      await connectDatabase()
    } catch (error) {
      console.error('MongoDB connection failed:', error.message)
      return sendResponse(500, 'Database connection failed')
    }
    try {
      return await handler(req, context)
    } catch (error) {
      console.error(error)
      if (error.code === 11000) {
        return sendResponse(409, 'This value already exists')
      }
      if (error.name === 'ValidationError') {
        return sendResponse(400, 'Some fields are invalid')
      }
      return sendResponse(500, 'Something went wrong on the server')
    }
  }
}

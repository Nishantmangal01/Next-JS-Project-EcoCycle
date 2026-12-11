
import dns from 'node:dns'
dns.setServers(['8.8.8.8', '1.1.1.1'])

import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { User, AuditLog } from '@/models'


export const REQUEST_STATUSES = ['Requested', 'Scheduled', 'Picked Up', 'Delivered to Recycler', 'Verified', 'Rejected']


export function sendResponse(statusCode, message, data = null) {
  return NextResponse.json({ success: statusCode < 400, message, data }, { status: statusCode })
}


export function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id)
}


export async function readBody(req) {
  try {
    return await req.json()
  } catch {
    return {}
  }
}


export async function writeAudit(action, performedBy, targetType, targetId) {
  await AuditLog.create({ action, performedBy, targetType, targetId })
}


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
        cache.promise = null 
        throw error
      })
  }
  cache.connection = await cache.promise
  return cache.connection
}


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


export function requireRole(user, ...allowedRoles) {
  if (!allowedRoles.includes(user.role)) {
    return sendResponse(403, 'You are not allowed to do this')
  }
  return null
}


export function isApprovedPartner(user) {
  return user.role === 'partner' && user.approvalStatus === 'Approved'
}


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

// Error types for Prisma and API errors
export interface PrismaError extends Error {
  code?: string
  meta?: {
    target?: string[]
  }
}

export interface ApiError {
  error: string
  code?: string
}


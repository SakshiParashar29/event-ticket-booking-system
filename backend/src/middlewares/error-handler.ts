
import type {
  ErrorRequestHandler,
  RequestHandler
} from "express";

import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string
  ) {
    super(message);

    this.name = "ApiError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const notFoundHandler: RequestHandler = (
  req,
  _res,
  next
) => {
  next(
    new ApiError(
      404,
      "ROUTE_NOT_FOUND",
      `Route ${req.method} ${req.originalUrl} not found`
    )
  );
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  _next
) => {
  // Application-generated errors.
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message
      }
    });
    return;
  }

  // Request validation errors.
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      }
    });
    return;
  }

  // Malformed JSON request bodies.
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  ) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body contains invalid JSON"
      }
    });
    return;
  }

  // Prisma errors are recognized by their known error name.
  if (
    error instanceof Error &&
    error.name === "PrismaClientKnownRequestError"
  ) {
    const prismaError = error as Error & { code?: string };

    if (prismaError.code === "P2002") {
      res.status(409).json({
        success: false,
        error: {
          code: "RESOURCE_CONFLICT",
          message: "A record with this unique value already exists"
        }
      });
      return;
    }

    if (prismaError.code === "P2025") {
      res.status(404).json({
        success: false,
        error: {
          code: "RECORD_NOT_FOUND",
          message: "The requested record was not found"
        }
      });
      return;
    }

    if (prismaError.code === "P2003") {
      res.status(409).json({
        success: false,
        error: {
          code: "RELATION_CONFLICT",
          message: "This operation conflicts with related records"
        }
      });
      return;
    }
  }

  // Log the real error on the server, not in the API response.
  console.error("Unhandled application error:", error);

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred"
    }
  });
};

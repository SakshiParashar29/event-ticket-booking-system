
import type { RequestHandler } from "express";

import { ApiError } from "./error-handler.js";

type UserRole = "ADMIN" | "CUSTOMER";

export function authorize(
  ...allowedRoles: UserRole[]
): RequestHandler {
  return (req, _res, next) => {
    const user = req.authUser;

    if (!user) {
      next(
        new ApiError(
          401,
          "UNAUTHENTICATED",
          "Authentication is required"
        )
      );
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      next(
        new ApiError(
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action"
        )
      );
      return;
    }

    next();
  };
}

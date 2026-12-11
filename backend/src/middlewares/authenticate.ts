
import type { RequestHandler } from "express";

import jwt from "jsonwebtoken";

import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";

import { ApiError } from "./error-handler.js";

export const authenticate: RequestHandler = async (
  req,
  _res,
  next
) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization) {
      throw new ApiError(
        401,
        "AUTH_TOKEN_MISSING",
        "Authentication token is required"
      );
    }

    const parts = authorization.split(" ");

    if (
      parts.length !== 2 ||
      parts[0] !== "Bearer" ||
      !parts[1]
    ) {
      throw new ApiError(
        401,
        "INVALID_AUTH_HEADER",
        "Authorization header must use Bearer token format"
      );
    }

    const token = parts[1];

    let decoded: jwt.JwtPayload;

    try {
      const verified = jwt.verify(
        token,
        env.JWT_SECRET,
        {
          algorithms: ["HS256"],
          issuer: env.JWT_ISSUER,
          audience: env.JWT_AUDIENCE
        }
      );

      if (
        typeof verified === "string" ||
        typeof verified.sub !== "string"
      ) {
        throw new Error("Invalid token subject");
      }

      decoded = verified;
    } catch {
      throw new ApiError(
        401,
        "INVALID_OR_EXPIRED_TOKEN",
        "Authentication token is invalid or expired"
      );
    }

    const user = await prisma.user.findUnique({
      where: {
        id: decoded.sub
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      }
    });

    if (!user) {
      throw new ApiError(
        401,
        "USER_NOT_FOUND",
        "The account associated with this token no longer exists"
      );
    }

    req.authUser = user;

    next();
  } catch (error) {
    next(error);
  }
};

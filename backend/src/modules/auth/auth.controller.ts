
import argon2 from "argon2";
import jwt from "jsonwebtoken";

import type { Request, Response } from "express";

import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";

import { ApiError } from "../../middlewares/error-handler.js";

import {
  loginSchema,
  registerSchema
} from "./auth.schema.js";

function createAccessToken(userId: string): string {
  return jwt.sign(
    {},
    env.JWT_SECRET,
    {
      algorithm: "HS256",
      subject: userId,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      expiresIn: 15 * 60
    }
  );
}

function toPublicUser(user: {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "CUSTOMER";
  createdAt: Date;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt
  };
}

export async function register(
  req: Request,
  res: Response
): Promise<void> {
  const input = registerSchema.parse(req.body);

  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.email
    },
    select: {
      id: true
    }
  });

  if (existingUser) {
    throw new ApiError(
      409,
      "EMAIL_ALREADY_REGISTERED",
      "An account with this email already exists"
    );
  }

  const passwordHash = await argon2.hash(input.password, {
    type: argon2.argon2id
  });

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,

      // Public registration can only create customers.
      role: "CUSTOMER"
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true
    }
  });

  const accessToken = createAccessToken(user.id);

  res.status(201).json({
    success: true,
    message: "Registration successful",
    data: {
      user,
      accessToken,
      tokenType: "Bearer",
      expiresIn: 900
    }
  });
}

export async function login(
  req: Request,
  res: Response
): Promise<void> {
  const input = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: {
      email: input.email
    }
  });

  // Keep the response identical for unknown emails and
  // incorrect passwords.
  if (!user) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password"
    );
  }

  const passwordMatches = await argon2.verify(
    user.passwordHash,
    input.password
  );

  if (!passwordMatches) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password"
    );
  }

  const accessToken = createAccessToken(user.id);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: {
      user: toPublicUser(user),
      accessToken,
      tokenType: "Bearer",
      expiresIn: 900
    }
  });
}

export async function getCurrentUser(
  req: Request,
  res: Response
): Promise<void> {
  // The authentication middleware populates this property.
  const user = req.authUser;

  if (!user) {
    throw new ApiError(
      401,
      "UNAUTHENTICATED",
      "Authentication is required"
    );
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }
    }
  });
}


import jwt from "jsonwebtoken";
import { User } from "../models.js";

export async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || "";

  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : null;

  if (!token) {
    return res.status(401).json({
      error: "Authentication required"
    });
  }

  let decoded;

  // First verify the JWT.
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        error: "Authentication service is not configured"
      });
    }

    decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id) {
      return res.status(401).json({
        error: "Invalid authentication token"
      });
    }
  } catch {
    return res.status(401).json({
      error: "Invalid or expired token"
    });
  }

  // Then retrieve the user's current permissions from MongoDB.
  try {
    const user = await User.findById(decoded.id)
      .select("name email role")
      .lean();

    if (!user) {
      return res.status(401).json({
        error: "Account no longer exists"
      });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();
  } catch (error) {
    console.error("Authentication database error:", error.message);

    return res.status(500).json({
      error: "Unable to verify account permissions"
    });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      error: "Admin access required"
    });
  }

  next();
}


import express from "express";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../Models/User.js";

const router = express.Router();

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

// ==========================================
// 1. GOOGLE LOGIN
// ==========================================

router.post("/google", async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential is missing.",
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID || !process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Authentication configuration is missing.",
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Database unavailable.",
      });
    }

    // Verify Google account
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      return res.status(401).json({
        message: "Invalid or unverified Google account.",
      });
    }

    const email = payload.email.toLowerCase();

    // Find existing user
    let user = await User.findOne({
      googleId: payload.sub,
    });

    if (!user) {
      user = await User.findOne({ email });
    }

    // Update existing user or create new user
    if (user) {
      user.googleId = payload.sub;
      user.name = payload.name || user.name;
      user.email = email;
      user.picture = payload.picture || user.picture;

      await user.save();
    } else {
      user = await User.create({
        googleId: payload.sub,
        name: payload.name || "RepoPulse User",
        email,
        picture: payload.picture || "",
      });
    }

    // JWT now contains MongoDB user ID
    const token = jwt.sign(
      {
        userId: user._id.toString(),
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    // Set secure HTTP-only cookie
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    return res.status(200).json({
      message: "Google login successful.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    });
  } catch (error) {
    console.error("Google authentication error:", error);

    return res.status(500).json({
      message: "Google authentication failed.",
    });
  }
});

// ==========================================
// 2. CHECK LOGIN SESSION
// ==========================================

router.get("/me", async (req, res) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        message: "Not logged in.",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (!decoded.userId) {
      return res.status(401).json({
        message: "Invalid session.",
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Database unavailable.",
      });
    }

    const user = await User.findById(decoded.userId).select(
      "name email picture"
    );

    if (!user) {
      return res.status(401).json({
        message: "User not found.",
      });
    }

    return res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    });
  } catch (error) {
    console.error("Session error:", error.message);

    return res.status(401).json({
      message: "Session expired or invalid.",
    });
  }
});

// ==========================================
// 3. LOGOUT
// ==========================================

router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return res.status(200).json({
    message: "Logged out successfully.",
  });
});

export default router;

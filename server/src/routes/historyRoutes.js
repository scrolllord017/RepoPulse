
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import AnalysisHistory from "../Models/AnalysisHistory.js";

const router = express.Router();

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

const authenticateUser = (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        message: "Please log in to access your history.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.userId || !mongoose.Types.ObjectId.isValid(decoded.userId)) {
      return res.status(401).json({
        message: "Invalid user session.",
      });
    }

    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Session expired or invalid. Please log in again.",
    });
  }
};

// All routes below require authentication.
router.use(authenticateUser);

// ==========================================
// 1. SAVE REPOSITORY ANALYSIS
// POST /api/history
// ==========================================

router.post("/", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Database unavailable.",
      });
    }

    const {
      repositoryName,
      fullName,
      repositoryUrl,
      owner,
      stars,
      forks,
      openIssues,
      language,
      healthScore,
    } = req.body;

    if (!repositoryName || !fullName || !repositoryUrl || !owner) {
      return res.status(400).json({
        message: "Required repository details are missing.",
      });
    }

    const history = await AnalysisHistory.create({
      userId: req.userId,
      repositoryName,
      fullName,
      repositoryUrl,
      owner,
      stars,
      forks,
      openIssues,
      language,
      healthScore,
    });

    return res.status(201).json({
      message: "Repository analysis saved successfully.",
      history,
    });
  } catch (error) {
    console.error("Save history error:", error);

    return res.status(500).json({
      message: "Unable to save repository history.",
    });
  }
});

// ==========================================
// 2. GET USER'S ANALYSIS HISTORY
// GET /api/history
// ==========================================

router.get("/", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Database unavailable.",
      });
    }

    const history = await AnalysisHistory.find({
      userId: req.userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      total: history.length,
      history,
    });
  } catch (error) {
    console.error("Fetch history error:", error);

    return res.status(500).json({
      message: "Unable to fetch repository history.",
    });
  }
});

// ==========================================
// 3. UPDATE REPOSITORY HEALTH SCORE
// PATCH /api/history/:id/score
// ==========================================

router.patch("/:id/score", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Database unavailable.",
      });
    }

    const { id } = req.params;
    const { healthScore } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid history ID.",
      });
    }

    if (
      typeof healthScore !== "number" ||
      !Number.isFinite(healthScore) ||
      healthScore < 0 ||
      healthScore > 100
    ) {
      return res.status(400).json({
        message: "Health score must be a number between 0 and 100.",
      });
    }

    const history = await AnalysisHistory.findOneAndUpdate(
      {
        _id: id,
        userId: req.userId,
      },
      {
        healthScore: Math.round(healthScore),
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!history) {
      return res.status(404).json({
        message: "History entry not found.",
      });
    }

    return res.status(200).json({
      message: "Health score updated successfully.",
      history,
    });
  } catch (error) {
    console.error("Update health score error:", error);

    return res.status(500).json({
      message: "Unable to update health score.",
    });
  }
});

// ==========================================
// 3. DELETE HISTORY ENTRY
// DELETE /api/history/:id
// ==========================================

router.delete("/:id", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Database unavailable.",
      });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid history ID.",
      });
    }

    const deletedHistory = await AnalysisHistory.findOneAndDelete({
      _id: id,
      userId: req.userId,
    });

    if (!deletedHistory) {
      return res.status(404).json({
        message: "History entry not found.",
      });
    }

    return res.status(200).json({
      message: "History entry deleted successfully.",
    });
  } catch (error) {
    console.error("Delete history error:", error);

    return res.status(500).json({
      message: "Unable to delete history entry.",
    });
  }
});

export default router;

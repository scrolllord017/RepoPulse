
import mongoose from "mongoose";

const analysisHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    repositoryName: {
      type: String,
      required: true,
    },

    fullName: {
      type: String,
      required: true,
    },

    repositoryUrl: {
      type: String,
      required: true,
    },

    owner: {
      type: String,
      required: true,
    },

    stars: {
      type: Number,
      default: 0,
    },

    forks: {
      type: Number,
      default: 0,
    },

    openIssues: {
      type: Number,
      default: 0,
    },

    language: {
      type: String,
      default: "Unknown",
    },

    healthScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
);

analysisHistorySchema.index({ userId: 1, createdAt: -1 });

const AnalysisHistory = mongoose.model(
  "AnalysisHistory",
  analysisHistorySchema
);

export default AnalysisHistory;

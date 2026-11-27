
import historyRoutes from "./routes/historyRoutes.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import authRoutes from "./Routes/authRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// GITHUB API HELPER
// ==========================================

const githubFetch = async (url) => {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "RepoPulse",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  return fetch(url, {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(20000),
  });
};

const handleGithubError = async (response, res, fallback) => {
  let message = fallback;

  try {
    const data = await response.json();

    if (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") {
      message = "GitHub API rate limit exceeded. Please try again later.";
    } else if (response.status === 404) {
      message = "Repository not found.";
    } else {
      message = data.message || fallback;
    }
  } catch {
    // Keep fallback message.
  }

  return res.status(response.status).json({ message });
};

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

app.use("/api/auth", authRoutes);
app.use("/api/history", historyRoutes);

// ==========================================
// 1. HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to RepoPulse API!",
  });
});

// ==========================================
// 2. HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.json({
    status: "Server is running",
    database:
      mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
    githubAuthentication: process.env.GITHUB_TOKEN ? "Enabled" : "Disabled",
  });
});

// ==========================================
// 3. REPOSITORY OVERVIEW
// ==========================================

app.get("/api/repository/:owner/:repo", async (req, res) => {
  try {
    const { owner, repo } = req.params;

    const response = await githubFetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
    );

    if (!response.ok) {
      return handleGithubError(
        response,
        res,
        "Unable to fetch repository from GitHub"
      );
    }

    const data = await response.json();

    res.json({
      name: data.name,
      fullName: data.full_name,
      description: data.description,
      stars: data.stargazers_count,
      forks: data.forks_count,
      watchers: data.subscribers_count,
      openIssues: data.open_issues_count,
      language: data.language,
      license: data.license?.spdx_id || "Not specified",
      defaultBranch: data.default_branch,
      visibility: data.visibility,
      htmlUrl: data.html_url,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      pushedAt: data.pushed_at,
      topics: data.topics,
      owner: {
        username: data.owner.login,
        avatar: data.owner.avatar_url,
      },
    });
  } catch (error) {
    console.error("GitHub repository error:", error);

    res.status(500).json({
      message: "Unable to connect to GitHub. Check your internet connection.",
    });
  }
});

// ==========================================
// 4. RECENT COMMITS
// ==========================================

app.get("/api/repository/:owner/:repo/commits", async (req, res) => {
  try {
    const { owner, repo } = req.params;

    const requestedLimit = Number(req.query.limit) || 10;
    const limit = Math.min(Math.max(requestedLimit, 5), 10);

    const response = await githubFetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?per_page=${limit}`
    );

    if (!response.ok) {
      return handleGithubError(
        response,
        res,
        "Unable to fetch commits from GitHub"
      );
    }

    const data = await response.json();

    const commits = data.map((item) => ({
      sha: item.sha,
      shortSha: item.sha.substring(0, 7),
      message: item.commit.message,
      author: item.author?.login || item.commit.author?.name || "Unknown",
      avatar: item.author?.avatar_url || null,
      date: item.commit.author?.date || null,
      url: item.html_url,
    }));

    res.json({
      repository: `${owner}/${repo}`,
      totalReturned: commits.length,
      commits,
    });
  } catch (error) {
    console.error("GitHub commits error:", error);

    res.status(500).json({
      message: "Unable to fetch recent commits",
    });
  }
});

// ==========================================
// 5. PULL REQUEST ANALYTICS
// ==========================================

app.get("/api/repository/:owner/:repo/pulls", async (req, res) => {
  try {
    const { owner, repo } = req.params;

    const response = await githubFetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?state=all&sort=created&direction=desc&per_page=10`
    );

    if (!response.ok) {
      return handleGithubError(
        response,
        res,
        "Unable to fetch pull requests from GitHub"
      );
    }

    const data = await response.json();

    const pullRequests = data.map((item) => ({
      id: item.id,
      number: item.number,
      title: item.title,
      author: item.user?.login || "Unknown",
      avatar: item.user?.avatar_url || null,
      state: item.state,
      merged: item.merged_at !== null,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      closedAt: item.closed_at,
      mergedAt: item.merged_at,
      url: item.html_url,
    }));

    res.json({
      repository: `${owner}/${repo}`,
      totalReturned: pullRequests.length,
      pullRequests,
    });
  } catch (error) {
    console.error("GitHub pull requests error:", error);

    res.status(500).json({
      message: "Unable to fetch pull requests",
    });
  }
});

// ==========================================
// 6. ISSUE ANALYTICS
// ==========================================

app.get("/api/repository/:owner/:repo/issues", async (req, res) => {
  try {
    const { owner, repo } = req.params;

    const response = await githubFetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues?state=all&sort=created&direction=desc&per_page=10`
    );

    if (!response.ok) {
      return handleGithubError(
        response,
        res,
        "Unable to fetch issues from GitHub"
      );
    }

    const data = await response.json();

    // Exclude pull requests from GitHub's Issues API.
    const issues = data
      .filter((item) => !item.pull_request)
      .map((item) => ({
        id: item.id,
        number: item.number,
        title: item.title,
        author: item.user?.login || "Unknown",
        avatar: item.user?.avatar_url || null,
        state: item.state,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        closedAt: item.closed_at,
        labels: (item.labels || []).map((label) => ({
          name: label.name,
          color: label.color,
        })),
        url: item.html_url,
      }));

    res.json({
      repository: `${owner}/${repo}`,
      totalReturned: issues.length,
      issues,
    });
  } catch (error) {
    console.error("GitHub issues error:", error);

    res.status(500).json({
      message: "Unable to fetch issues",
    });
  }
});

// ==========================================
// 7. CONTRIBUTOR ANALYTICS
// ==========================================

app.get("/api/repository/:owner/:repo/contributors", async (req, res) => {
  try {
    const { owner, repo } = req.params;

    const response = await githubFetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contributors?per_page=10`
    );

    if (!response.ok) {
      return handleGithubError(
        response,
        res,
        "Unable to fetch contributors from GitHub"
      );
    }

    const data = await response.json();

    const contributors = data.map((item) => ({
      username: item.login,
      avatar: item.avatar_url,
      profileUrl: item.html_url,
      contributions: item.contributions,
    }));

    res.json({
      repository: `${owner}/${repo}`,
      totalReturned: contributors.length,
      contributors,
    });
  } catch (error) {
    console.error("GitHub contributors error:", error);

    res.status(500).json({
      message: "Unable to fetch contributor analytics",
    });
  }
});

// ==========================================
// 8. CONNECT MONGODB AND START SERVER
// ==========================================

const startServer = async () => {
  app.listen(PORT, () => {
    console.log(`RepoPulse server running on port ${PORT}`);

    if (process.env.GITHUB_TOKEN) {
      console.log("GitHub API authentication enabled!");
    } else {
      console.warn("WARNING: GITHUB_TOKEN is missing from .env");
    }
  });

  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is missing from the .env file");
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: "RepoPulse",
    });

    console.log("MongoDB connected successfully!");
  } catch (error) {
    console.error("MongoDB connection failed:");
    console.error(error.message);
    console.log("RepoPulse is running without database access.");
  }
};

startServer();

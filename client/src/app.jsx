
import SettingsPage from "./components/Settings.jsx";
import { useState, useEffect } from "react";
import AnalysisHistory from "./components/AnalysisHistory.jsx";
import axios from "axios";

import CommitAnalytics from "./components/CommitAnalytics.jsx";
import PullRequestAnalytics from "./components/PullRequestAnalytics.jsx";
import IssueAnalytics from "./components/IssueAnalytics.jsx";
import ContributorAnalytics from "./components/ContributorAnalytics.jsx";
import RepositoryHealth from "./components/RepositoryHealth.jsx";
import RepositoryComparison from "./components/RepositoryComparison.jsx";

import {
  LayoutDashboard,
  GitCommitHorizontal,
  GitPullRequest,
  CircleDot,
  Users,
  HeartPulse,
  GitCompareArrows,
  History,
  Settings,
  Search,
  Bell,
  Star,
  GitFork,
  Eye,
  Github,
  ArrowUpRight,
  Activity,
  Zap,
  ExternalLink,
  Code2,
  Loader2,
  AlertCircle,
} from "lucide-react";

const API_URL = "http://localhost:5000";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Commit Analytics", icon: GitCommitHorizontal },
  { name: "Pull Requests", icon: GitPullRequest },
  { name: "Issues", icon: CircleDot },
  { name: "Contributors", icon: Users },
  { name: "Repository Health", icon: HeartPulse },
  { name: "Compare Repositories", icon: GitCompareArrows },
  { name: "History & Reports", icon: History },
];

function App({ user, onOpenLogin, onLogout }) {
  const [activePage, setActivePage] = useState("Overview");
  const [repoInput, setRepoInput] = useState("");
  const [repository, setRepository] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [latestHistoryId, setLatestHistoryId] = useState(null);
  const [latestHealthScore, setLatestHealthScore] = useState(null);

  // Save repository health score in database
  useEffect(() => {
    if (!latestHistoryId || latestHealthScore === null || !user?.id) {
      return;
    }

    const saveHealthScore = async () => {
      try {
        await axios.patch(
          `${API_URL}/api/history/${latestHistoryId}/score`,
          { healthScore: latestHealthScore },
          { withCredentials: true }
        );

        console.log("Repository health score saved:", latestHealthScore);
      } catch (err) {
        console.error(
          "Unable to save health score:",
          err.response?.data || err.message
        );
      }
    };

    saveHealthScore();
  }, [latestHistoryId, latestHealthScore, user]);

  // Convert GitHub URL or owner/repo into API parameters
  const parseRepository = (input) => {
    const cleaned = input.trim();

    if (!cleaned) {
      throw new Error("Please enter a GitHub repository name or URL.");
    }

    let parts;

    if (/github\.com/i.test(cleaned)) {
      let url;

      try {
        url = new URL(
          cleaned.startsWith("http") ? cleaned : `https://${cleaned}`
        );
      } catch {
        throw new Error("Please enter a valid GitHub repository URL.");
      }

      if (
        !["github.com", "www.github.com"].includes(
          url.hostname.toLowerCase()
        )
      ) {
        throw new Error("Please enter a valid GitHub repository URL.");
      }

      parts = url.pathname.split("/").filter(Boolean);
    } else {
      parts = cleaned.split("/");
    }

    if (parts.length !== 2 || parts.some((part) => !part.trim())) {
      throw new Error(
        "Invalid repository. Enter owner/repository or a GitHub URL."
      );
    }

    const owner = parts[0].trim();
    const repo = parts[1].trim().replace(/\.git$/i, "");

    if (!owner || !repo || repo.includes(".")) {
      throw new Error("Please enter a valid GitHub repository.");
    }

    return [owner, repo];
  };

  // Fetch repository information
  const analyzeRepository = async (input = repoInput) => {
    try {
      setLatestHistoryId(null);
      setLatestHealthScore(null);
      setLoading(true);
      setError("");

      const [owner, repo] = parseRepository(input);

      // Fetch repository information from GitHub
      const response = await axios.get(
        `${API_URL}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
      );

      const repoData = response.data;

      // Display repository information
      setRepository(repoData);

      // Save analysis only for logged-in users
      if (user?.id) {
        try {
          const saveResponse = await axios.post(
            `${API_URL}/api/history`,
            {
              repositoryName: repoData.name,
              fullName: repoData.fullName,
              repositoryUrl: repoData.htmlUrl,
              owner: repoData.owner.username,
              stars: repoData.stars,
              forks: repoData.forks,
              openIssues: repoData.openIssues,
              language: repoData.language || "Unknown",
            },
            {
              withCredentials: true,
            }
          );

          const savedHistory =
            saveResponse.data.history || saveResponse.data;

          setLatestHistoryId(savedHistory._id);

          console.log("Repository analysis saved to history!");
        } catch (historyError) {
          console.error(
            "Unable to save repository history:",
            historyError.response?.data || historyError.message
          );
        }
      }
    } catch (err) {
      setRepository(null);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to fetch repository details."
      );
    } finally {
      setLoading(false);
    }
  };

  // Repository statistics
  const stats = repository
    ? [
        {
          label: "Total Stars",
          value: repository.stars?.toLocaleString() ?? "—",
          icon: Star,
        },
        {
          label: "Total Forks",
          value: repository.forks?.toLocaleString() ?? "—",
          icon: GitFork,
        },
        {
          label: "Open Issues",
          value: repository.openIssues?.toLocaleString() ?? "—",
          icon: CircleDot,
        },
        {
          label: "Watchers",
          value: repository.watchers?.toLocaleString() ?? "—",
          icon: Eye,
        },
      ]
    : [
        { label: "Total Stars", value: "—", icon: Star },
        { label: "Total Forks", value: "—", icon: GitFork },
        { label: "Open Issues", value: "—", icon: CircleDot },
        { label: "Watchers", value: "—", icon: Eye },
      ];

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="h-screen overflow-hidden bg-[#09090f] text-white flex">

      {/* Sidebar */}
      <aside className="w-64 h-screen sticky top-0 border-r border-white/10 bg-[#0d0d15] p-5 hidden md:flex flex-col shrink-0">

        {/* Logo */}
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
            <Activity size={23} />
          </div>

          <div>
            <h1 className="text-xl font-bold">RepoPulse</h1>
            <p className="text-xs text-gray-500">
              Repository Intelligence
            </p>
          </div>
        </div>

        <p className="text-xs text-gray-500 uppercase tracking-widest mb-4">
          Workspace
        </p>

        {/* Navigation */}
        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.name;

            return (
              <button
                key={item.name}
                onClick={() => setActivePage(item.name)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition ${
                  active
                    ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/20"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={18} />
                {item.name}
              </button>
            );
          })}
        </nav>

        {/* Settings Button */}
        <div className="mt-auto border-t border-white/10 pt-5">
          <button
            onClick={() => setActivePage("Settings")}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition ${
              activePage === "Settings"
                ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/20"
                : "text-gray-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Settings size={18} />
            Settings
          </button>

          <p className="text-xs text-gray-600 mt-6">
            RepoPulse v1.0.0
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 h-screen overflow-y-auto">

        {/* Topbar */}
        <header className="min-h-20 border-b border-white/10 flex items-center justify-between px-5 md:px-8 gap-4">

          <div>
            <h2 className="font-semibold text-lg">{activePage}</h2>

            <p className="text-xs text-gray-500">
              GitHub repository analytics dashboard
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button className="text-gray-400 hover:text-white p-2">
              <Bell size={20} />
            </button>

            {user ? (
              <div className="flex items-center gap-3">

                <div className="flex items-center gap-2">
                  {user.picture ? (
                    <img
                      src={user.picture}
                      alt="Profile"
                      className="w-9 h-9 rounded-full border border-indigo-500/40"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center font-semibold">
                      {user.name?.charAt(0)?.toUpperCase() || "U"}
                    </div>
                  )}

                  <span className="hidden sm:block text-sm text-gray-300 max-w-32 truncate">
                    {user.name}
                  </span>
                </div>

                <button
                  onClick={onLogout}
                  className="text-xs sm:text-sm text-gray-400 hover:text-red-400 border border-white/10 hover:border-red-500/30 px-3 py-2 rounded-lg transition"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenLogin("signin")}
                  className="text-sm text-gray-300 hover:text-white px-3 py-2 transition"
                >
                  Sign In
                </button>

                <button
                  onClick={() => onOpenLogin("signup")}
                  className="text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-lg transition"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="p-5 md:p-8 max-w-7xl mx-auto">

          {/* Welcome - Overview only */}
          {activePage === "Overview" && (
            <div className="mb-8">
              <p className="text-indigo-400 text-sm mb-2 flex items-center gap-2">
                <Zap size={15} />
                Repository Intelligence Platform
              </p>

              <h1 className="text-3xl font-bold mb-2">
                Understand your repository.
              </h1>

              <p className="text-gray-500">
                Track activity, analyze collaboration and measure repository
                health.
              </p>
            </div>
          )}

          {/* Repository Search - Hidden on Settings */}
          {activePage !== "Settings" && (
            <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5 mb-8">

              <label className="text-sm text-gray-400 mb-3 block">
                Analyze a GitHub repository
              </label>

              <div className="flex flex-col sm:flex-row gap-3">

                <div className="flex-1 flex items-center gap-3 bg-[#09090f] border border-white/10 rounded-xl px-4">
                  <Github size={20} className="text-gray-400 shrink-0" />

                  <input
                    value={repoInput}
                    onChange={(e) => setRepoInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") analyzeRepository();
                    }}
                    placeholder="Enter repository name or GitHub URL"
                    className="bg-transparent outline-none w-full py-3 text-sm"
                  />
                </div>

                <button
                  onClick={() => analyzeRepository()}
                  disabled={loading || !repoInput.trim()}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-6 py-3 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Search size={17} />
                      Analyze Repository
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-gray-600 mt-3">
                Example: facebook/react or https://github.com/facebook/react
              </p>

              {error && (
                <div className="mt-4 flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl p-3">
                  <AlertCircle size={18} />
                  {error}
                </div>
              )}
            </div>
          )}

          {/* OVERVIEW PAGE */}
          {activePage === "Overview" && (
            <>
              {repository ? (
                <>
                  {/* Repository Details */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">

                    <div className="flex items-center gap-3">
                      <img
                        src={repository.owner.avatar}
                        alt="Repository owner"
                        className="w-12 h-12 rounded-full border border-white/10"
                      />

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-xl font-bold">
                            {repository.fullName}
                          </h2>

                          <span className="text-xs bg-green-500/10 text-green-400 border border-green-500/20 px-3 py-1 rounded-lg">
                            {repository.visibility}
                          </span>
                        </div>

                        <p className="text-sm text-gray-500 mt-1">
                          {repository.description ||
                            "No description available."}
                        </p>
                      </div>
                    </div>

                    <a
                      href={repository.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-400 hover:text-indigo-300 text-sm flex items-center gap-2"
                    >
                      View on GitHub <ExternalLink size={15} />
                    </a>
                  </div>

                  {/* Statistics */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
                    {stats.map((stat) => {
                      const Icon = stat.icon;

                      return (
                        <div
                          key={stat.label}
                          className="bg-[#12121c] border border-white/10 rounded-2xl p-5 hover:border-indigo-500/40 transition"
                        >
                          <div className="flex justify-between items-center mb-5">
                            <p className="text-sm text-gray-500">
                              {stat.label}
                            </p>

                            <Icon size={19} className="text-indigo-400" />
                          </div>

                          <h3 className="text-3xl font-bold">
                            {stat.value}
                          </h3>

                          <p className="text-xs text-green-400 mt-2">
                            Live GitHub data
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Repository Information */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-8">

                    <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
                      <h3 className="font-semibold mb-5">
                        Repository Information
                      </h3>

                      <div className="space-y-4 text-sm">

                        <div className="flex justify-between gap-3">
                          <span className="text-gray-500">Language</span>
                          <span className="flex items-center gap-2">
                            <Code2 size={16} className="text-indigo-400" />
                            {repository.language || "Not specified"}
                          </span>
                        </div>

                        <div className="flex justify-between gap-3">
                          <span className="text-gray-500">License</span>
                          <span>{repository.license || "Not specified"}</span>
                        </div>

                        <div className="flex justify-between gap-3">
                          <span className="text-gray-500">Default Branch</span>
                          <span>{repository.defaultBranch}</span>
                        </div>

                        <div className="flex justify-between gap-3">
                          <span className="text-gray-500">Created</span>
                          <span>{formatDate(repository.createdAt)}</span>
                        </div>

                        <div className="flex justify-between gap-3">
                          <span className="text-gray-500">Last Updated</span>
                          <span>{formatDate(repository.updatedAt)}</span>
                        </div>

                        <div className="flex justify-between gap-3">
                          <span className="text-gray-500">Last Push</span>
                          <span>{formatDate(repository.pushedAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
                      <h3 className="font-semibold mb-5">
                        Repository Topics
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {repository.topics?.length > 0 ? (
                          repository.topics.map((topic) => (
                            <span
                              key={topic}
                              className="text-xs bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-3 py-2 rounded-lg"
                            >
                              {topic}
                            </span>
                          ))
                        ) : (
                          <p className="text-sm text-gray-500">
                            No topics available.
                          </p>
                        )}
                      </div>

                      <div className="border-t border-white/10 mt-6 pt-5">
                        <p className="text-xs text-gray-500 mb-2">
                          Repository Owner
                        </p>

                        <p className="font-medium">
                          {repository.owner.username}
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                /* Empty State */
                <div className="bg-[#12121c] border border-white/10 rounded-2xl p-10 text-center mb-8">
                  <Github size={42} className="mx-auto text-indigo-400 mb-4" />

                  <h3 className="text-lg font-semibold mb-2">
                    Ready to analyze?
                  </h3>

                  <p className="text-sm text-gray-500">
                    Search for a public GitHub repository to see its statistics.
                  </p>
                </div>
              )}

              {/* RepoPulse Development Activity */}
              <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6 mb-8">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                  <div>
                    <h3 className="font-semibold text-lg">
                      RepoPulse Development Activity
                    </h3>

                    <p className="text-sm text-gray-500 mt-1">
                      Latest commits made to the RepoPulse project
                    </p>
                  </div>

                  <span className="text-xs bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-3 py-2 rounded-lg w-fit">
                    GitHub connection pending
                  </span>
                </div>

                <div className="border border-dashed border-white/10 rounded-xl p-8 text-center">
                  <GitCommitHorizontal
                    size={35}
                    className="mx-auto text-indigo-400 mb-3"
                  />

                  <h4 className="font-medium mb-2">
                    Your development journey starts here
                  </h4>

                  <p className="text-sm text-gray-500 max-w-md mx-auto">
                    Once RepoPulse is pushed to GitHub, this section will
                    display its latest 10 commits, including commit messages,
                    contributor names, dates and links to GitHub.
                  </p>
                </div>
              </div>

              {/* Explore Analytics */}
              <div>
                <h3 className="font-semibold mb-4">Explore Analytics</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {[
                    { name: "Commit Analytics", icon: GitCommitHorizontal },
                    { name: "Pull Requests", icon: GitPullRequest },
                    { name: "Issues", icon: CircleDot },
                    { name: "Contributors", icon: Users },
                    { name: "Repository Health", icon: HeartPulse },
                    { name: "Compare Repositories", icon: GitCompareArrows },
                  ].map((module) => {
                    const Icon = module.icon;

                    return (
                      <button
                        key={module.name}
                        onClick={() => setActivePage(module.name)}
                        className="text-left bg-[#12121c] border border-white/10 rounded-xl p-5 hover:border-indigo-500/40 transition"
                      >
                        <Icon size={22} className="text-indigo-400 mb-4" />

                        <p className="font-medium text-sm">
                          {module.name}
                        </p>

                        <div className="flex items-center justify-between mt-3">
                          <span className="text-xs text-gray-600">
                            Explore module
                          </span>

                          <ArrowUpRight size={15} className="text-gray-500" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* COMMIT ANALYTICS */}
          {activePage === "Commit Analytics" && repository && (
            <CommitAnalytics
              repository={repository}
              apiUrl={API_URL}
            />
          )}

          {/* PULL REQUEST ANALYTICS */}
          {activePage === "Pull Requests" && repository && (
            <PullRequestAnalytics
              repository={repository}
              apiUrl={API_URL}
            />
          )}

          {/* ISSUE ANALYTICS */}
          {activePage === "Issues" && repository && (
            <IssueAnalytics
              repository={repository}
              apiUrl={API_URL}
            />
          )}

          {/* CONTRIBUTOR ANALYTICS */}
          {activePage === "Contributors" && repository && (
            <ContributorAnalytics
              repository={repository}
              apiUrl={API_URL}
            />
          )}

          {/* REPOSITORY HEALTH */}
          {activePage === "Repository Health" && repository && (
            <RepositoryHealth
              repository={repository}
              apiUrl={API_URL}
              onScoreCalculated={setLatestHealthScore}
            />
          )}

          {/* REPOSITORY COMPARISON */}
          {activePage === "Compare Repositories" && (
            <RepositoryComparison apiUrl={API_URL} />
          )}

          {/* HISTORY & REPORTS */}
          {activePage === "History & Reports" && (
            <AnalysisHistory
              onOpenRepository={(fullName) => {
                setRepoInput(fullName);
                setActivePage("Overview");
                analyzeRepository(fullName);
              }}
            />
          )}

          {/* SETTINGS PAGE */}
          {activePage === "Settings" && (
            <SettingsPage
              user={user}
              onLogout={onLogout}
            />
          )}

          {/* No Repository Selected */}
          {activePage !== "Overview" &&
            activePage !== "Compare Repositories" &&
            activePage !== "History & Reports" &&
            activePage !== "Settings" &&
            !repository && (
              <div className="bg-[#12121c] border border-white/10 rounded-2xl p-10 text-center">
                <Github size={38} className="mx-auto text-indigo-400 mb-4" />

                <h3 className="text-lg font-semibold mb-2">
                  No repository selected
                </h3>

                <p className="text-sm text-gray-500">
                  Search for a GitHub repository above to view this analysis.
                </p>
              </div>
            )}

          {/* Footer */}
          <footer className="border-t border-white/10 mt-10 pt-6 text-center text-xs text-gray-600">
            RepoPulse — GitHub Repository Health and Collaboration Analytics
            Dashboard
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;

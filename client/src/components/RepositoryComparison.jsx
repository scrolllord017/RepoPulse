
import { useState } from "react";
import axios from "axios";
import {
  GitCompareArrows,
  Star,
  GitFork,
  Eye,
  CircleDot,
  GitCommitHorizontal,
  Users,
  HeartPulse,
  Loader2,
  Github,
  ExternalLink,
  Trophy
} from "lucide-react";

const getHealthScore = (repository, commits, pulls, issues, contributors) => {
  const commitScore = Math.min((commits.length / 10) * 100, 100);

  const closedIssues = issues.filter(
    (issue) => issue.state === "closed"
  ).length;

  const issueScore = issues.length
    ? (closedIssues / issues.length) * 100
    : 100;

  const mergedPRs = pulls.filter((pr) => pr.merged).length;

  const pullScore = pulls.length
    ? (mergedPRs / pulls.length) * 100
    : 100;

  const contributorScore = Math.min(
    (contributors.length / 10) * 100,
    100
  );

  let documentationScore = 0;

  if (repository.description) documentationScore += 30;
  if (repository.license) documentationScore += 30;
  if (repository.topics?.length > 0) documentationScore += 40;

  const daysSincePush = repository.pushedAt
    ? (Date.now() - new Date(repository.pushedAt).getTime()) /
      (1000 * 60 * 60 * 24)
    : Infinity;

  let maintenanceScore = 20;

  if (daysSincePush <= 30) maintenanceScore = 100;
  else if (daysSincePush <= 90) maintenanceScore = 80;
  else if (daysSincePush <= 180) maintenanceScore = 60;
  else if (daysSincePush <= 365) maintenanceScore = 40;

  const factors = [
    { score: commitScore, weight: 20 },
    { score: issueScore, weight: 20 },
    { score: pullScore, weight: 20 },
    { score: contributorScore, weight: 15 },
    { score: documentationScore, weight: 10 },
    { score: maintenanceScore, weight: 15 }
  ];

  return Math.round(
    factors.reduce(
      (total, factor) =>
        total + (factor.score * factor.weight) / 100,
      0
    )
  );
};

function getLabel(score) {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Moderate";
  return "Needs Improvement";
}

function RepositoryCard({ data, title, score }) {
  if (!data) return null;

  const metrics = [
    { label: "Stars", value: data.repository.stars, icon: Star },
    { label: "Forks", value: data.repository.forks, icon: GitFork },
    { label: "Watchers", value: data.repository.watchers, icon: Eye },
    { label: "Open Issues", value: data.repository.openIssues, icon: CircleDot },
    { label: "Recent Commits", value: data.commits.length, icon: GitCommitHorizontal },
    { label: "Contributors (top 10)", value: data.contributors.length, icon: Users }
  ];

  return (
    <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">

      <p className="text-xs uppercase tracking-widest text-indigo-400 mb-4">
        {title}
      </p>

      <div className="flex items-center gap-3 mb-5">

        <img
          src={data.repository.owner.avatar}
          alt="Repository owner"
          className="w-12 h-12 rounded-full"
        />

        <div className="min-w-0">
          <h3 className="font-bold text-lg break-all">
            {data.repository.fullName}
          </h3>

          <p className="text-xs text-gray-500">
            {data.repository.language || "Language not specified"}
          </p>
        </div>

      </div>

      <p className="text-sm text-gray-400 mb-5 min-h-10">
        {data.repository.description || "No description available."}
      </p>

      <div className="grid grid-cols-2 gap-3">

        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="bg-[#191927] rounded-xl p-3"
            >
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <Icon size={15} />
                <span className="text-xs">{metric.label}</span>
              </div>

              <p className="text-xl font-semibold">
                {Number(metric.value || 0).toLocaleString()}
              </p>
            </div>
          );
        })}

      </div>

      <div className="mt-4 bg-[#191927] rounded-xl p-4">

        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-400">
            RepoPulse Health Score
          </span>

          <HeartPulse size={17} className="text-indigo-400" />
        </div>

        <p className="text-3xl font-bold text-indigo-400">
          {score}/100
        </p>

        <p className="text-xs text-gray-500 mt-1">
          {getLabel(score)}
        </p>

      </div>

      <a
        href={data.repository.htmlUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-5 flex items-center justify-center gap-2 text-sm text-indigo-400 hover:text-indigo-300"
      >
        View on GitHub <ExternalLink size={15} />
      </a>

    </div>
  );
}

export default function RepositoryComparison({ apiUrl }) {
  const [repoOne, setRepoOne] = useState("facebook/react");
  const [repoTwo, setRepoTwo] = useState("vuejs/core");

  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const parseRepo = (input) => {
    const cleaned = input.trim().replace(/\/+$/, "");

    let parts;

    if (cleaned.includes("github.com/")) {
      const url = new URL(
        cleaned.startsWith("http") ? cleaned : `https://${cleaned}`
      );

      if (url.hostname !== "github.com") {
        throw new Error("Please enter a valid GitHub URL.");
      }

      parts = url.pathname.split("/").filter(Boolean);
    } else {
      parts = cleaned.split("/");
    }

    if (parts.length !== 2 || parts.some((part) => !part)) {
      throw new Error("Enter a valid repository in owner/repository format.");
    }

    return parts;
  };

  const fetchRepository = async (input) => {
    const [owner, repo] = parseRepo(input);

    const base = `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

    const [repositoryResponse, commitResponse, pullResponse, issueResponse, contributorResponse] =
      await Promise.all([
        axios.get(base),
        axios.get(`${base}/commits?limit=10`),
        axios.get(`${base}/pulls`),
        axios.get(`${base}/issues`),
        axios.get(`${base}/contributors`)
      ]);

    const data = {
      repository: repositoryResponse.data,
      commits: commitResponse.data.commits || [],
      pulls: pullResponse.data.pulls || [],
      issues: issueResponse.data.issues || [],
      contributors: contributorResponse.data.contributors || []
    };

    data.healthScore = getHealthScore(
      data.repository,
      data.commits,
      data.pulls,
      data.issues,
      data.contributors
    );

    return data;
  };

  const compareRepositories = async () => {
    try {
      setLoading(true);
      setError("");
      setComparison(null);

      if (repoOne.trim().toLowerCase() === repoTwo.trim().toLowerCase()) {
        throw new Error("Please enter two different repositories.");
      }

      const [first, second] = await Promise.all([
        fetchRepository(repoOne),
        fetchRepository(repoTwo)
      ]);

      setComparison({ first, second });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to compare repositories."
      );
    } finally {
      setLoading(false);
    }
  };

  const comparisons = comparison
    ? [
        {
          label: "Stars",
          first: comparison.first.repository.stars || 0,
          second: comparison.second.repository.stars || 0
        },
        {
          label: "Forks",
          first: comparison.first.repository.forks || 0,
          second: comparison.second.repository.forks || 0
        },
        {
          label: "Open Issues",
          first: comparison.first.repository.openIssues || 0,
          second: comparison.second.repository.openIssues || 0,
          lowerIsBetter: true
        },
        {
          label: "Recent Commits",
          first: comparison.first.commits.length,
          second: comparison.second.commits.length
        },
        {
          label: "Contributors (top 10)",
          first: comparison.first.contributors.length,
          second: comparison.second.contributors.length
        },
        {
          label: "Health Score",
          first: comparison.first.healthScore,
          second: comparison.second.healthScore
        }
      ]
    : [];

  const getWinner = (metric) => {
    if (metric.first === metric.second) return "Tie";

    if (metric.lowerIsBetter) {
      return metric.first < metric.second ? "Repository A" : "Repository B";
    }

    return metric.first > metric.second ? "Repository A" : "Repository B";
  };

  return (
    <section className="space-y-6">

      {/* Heading */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <GitCompareArrows size={25} className="text-indigo-400" />

          <h2 className="text-2xl font-bold">
            Repository Comparison
          </h2>
        </div>

        <p className="text-sm text-gray-500">
          Compare two GitHub repositories side by side.
        </p>
      </div>

      {/* Repository Inputs */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <div>
            <label className="text-sm text-gray-400 block mb-2">
              Repository A
            </label>

            <div className="flex items-center gap-2 bg-[#09090f] border border-white/10 rounded-xl px-3">
              <Github size={18} className="text-gray-500" />

              <input
                value={repoOne}
                onChange={(e) => setRepoOne(e.target.value)}
                placeholder="facebook/react"
                className="bg-transparent outline-none w-full py-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-400 block mb-2">
              Repository B
            </label>

            <div className="flex items-center gap-2 bg-[#09090f] border border-white/10 rounded-xl px-3">
              <Github size={18} className="text-gray-500" />

              <input
                value={repoTwo}
                onChange={(e) => setRepoTwo(e.target.value)}
                placeholder="vuejs/core"
                className="bg-transparent outline-none w-full py-3 text-sm"
              />
            </div>
          </div>

        </div>

        <button
          onClick={compareRepositories}
          disabled={loading || !repoOne.trim() || !repoTwo.trim()}
          className="mt-5 w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-6 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Comparing...
            </>
          ) : (
            <>
              <GitCompareArrows size={17} />
              Compare Repositories
            </>
          )}
        </button>

        {error && (
          <p className="mt-4 text-sm text-red-400">
            {error}
          </p>
        )}

      </div>

      {/* Comparison Results */}
      {comparison && (
        <>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

            <RepositoryCard
              title="Repository A"
              data={comparison.first}
              score={comparison.first.healthScore}
            />

            <RepositoryCard
              title="Repository B"
              data={comparison.second}
              score={comparison.second.healthScore}
            />

          </div>

          {/* Detailed Comparison */}
          <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">

            <h3 className="font-semibold text-lg mb-5">
              Detailed Comparison
            </h3>

            <div className="overflow-x-auto">

              <table className="w-full text-sm text-left">

                <thead>
                  <tr className="border-b border-white/10 text-gray-500">
                    <th className="py-3 pr-3">Metric</th>
                    <th className="py-3 px-3">Repository A</th>
                    <th className="py-3 px-3">Repository B</th>
                    <th className="py-3 pl-3">Leading</th>
                  </tr>
                </thead>

                <tbody>
                  {comparisons.map((metric) => {
                    const winner = getWinner(metric);

                    return (
                      <tr
                        key={metric.label}
                        className="border-b border-white/5"
                      >
                        <td className="py-4 pr-3 text-gray-300">
                          {metric.label}
                        </td>

                        <td className="py-4 px-3 font-semibold">
                          {metric.first.toLocaleString()}
                        </td>

                        <td className="py-4 px-3 font-semibold">
                          {metric.second.toLocaleString()}
                        </td>

                        <td className="py-4 pl-3">
                          <span className="text-xs text-indigo-400">
                            {winner}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

              </table>

            </div>

          </div>

          {/* Winner Summary */}
          <div className="bg-[#191927] border border-indigo-500/20 rounded-2xl p-6">

            <div className="flex items-center gap-3 mb-3">
              <Trophy size={22} className="text-yellow-400" />

              <h3 className="font-semibold text-lg">
                Comparison Summary
              </h3>
            </div>

            <p className="text-sm text-gray-400 mb-3">
              Based on the six metrics displayed above:
            </p>

            <div className="flex flex-wrap gap-3">

              {["Repository A", "Repository B", "Tie"].map((name) => {
                const wins = comparisons.filter(
                  (metric) => getWinner(metric) === name
                ).length;

                return (
                  <div
                    key={name}
                    className="bg-[#12121c] rounded-xl p-4 flex-1 min-w-32"
                  >
                    <p className="text-xs text-gray-500 mb-2">
                      {name}
                    </p>

                    <p className="text-2xl font-bold text-indigo-400">
                      {wins}
                    </p>

                    <p className="text-xs text-gray-500">
                      {wins === 1 ? "Metric lead" : "Metric leads"}
                    </p>
                  </div>
                );
              })}

            </div>

            <p className="text-xs text-gray-500 mt-4">
              A higher score is not automatically a better choice for every project.
              Choose repositories according to your requirements.
            </p>

          </div>

        </>
      )}

    </section>
  );
}

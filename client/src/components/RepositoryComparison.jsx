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
  Trophy,
  ArrowLeftRight,
  GitPullRequest,
  CheckCircle2,
  XCircle,
  Sparkles,
  FileDown,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const getHealthScore = (repository, commits, pulls, issues, contributors) => {
  const commitScore = Math.min((commits.length / 10) * 100, 100);

  const closedIssues = issues.filter(
    (issue) => issue.state === "closed",
  ).length;

  const issueScore = issues.length ? (closedIssues / issues.length) * 100 : 100;

  const mergedPRs = pulls.filter((pr) => pr.merged).length;

  const pullScore = pulls.length ? (mergedPRs / pulls.length) * 100 : 100;

  const contributorScore = Math.min((contributors.length / 10) * 100, 100);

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
    { score: maintenanceScore, weight: 15 },
  ];

  return Math.round(
    factors.reduce(
      (total, factor) => total + (factor.score * factor.weight) / 100,
      0,
    ),
  );
};

const getLabel = (score) => {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Moderate";
  return "Needs Improvement";
};

const formatNumber = (value) => Number(value || 0).toLocaleString();

function RepositoryCard({ data, title, score, color }) {
  if (!data) return null;

  const repo = data.repository;

  const metrics = [
    { label: "Stars", value: repo.stars, icon: Star },
    { label: "Forks", value: repo.forks, icon: GitFork },
    { label: "Watchers", value: repo.watchers, icon: Eye },
    { label: "Open Issues", value: repo.openIssues, icon: CircleDot },
    {
      label: "Recent Commits",
      value: data.commits.length,
      icon: GitCommitHorizontal,
    },
    { label: "Contributors", value: data.contributors.length, icon: Users },
    { label: "Pull Requests", value: data.pulls.length, icon: GitPullRequest },
    {
      label: "Merged PRs",
      value: data.pulls.filter((pr) => pr.merged).length,
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5 hover:border-indigo-500/30 transition-all">
      <div className="flex items-center justify-between mb-5">
        <span className="text-xs uppercase tracking-widest text-indigo-400 font-semibold">
          {title}
        </span>
        <Github size={19} className="text-gray-500" />
      </div>

      <div className="flex items-center gap-3 mb-4">
        <img
          src={repo.owner?.avatar}
          alt="Repository owner"
          className="w-12 h-12 rounded-full border border-white/10"
        />

        <div className="min-w-0">
          <h3 className="font-bold text-lg break-all">{repo.fullName}</h3>
          <p className="text-xs text-gray-500">
            {repo.language || "Language not specified"}
          </p>
        </div>
      </div>

      <p className="text-sm text-gray-400 mb-5 min-h-10">
        {repo.description || "No description available."}
      </p>

      <div className="grid grid-cols-2 gap-3">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <div key={metric.label} className="bg-[#191927] rounded-xl p-3">
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <Icon size={15} />
                <span className="text-xs">{metric.label}</span>
              </div>
              <p className="text-xl font-semibold">
                {formatNumber(metric.value)}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 bg-[#191927] rounded-xl p-4">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <HeartPulse size={17} className="text-indigo-400" />
            RepoPulse Health Score
          </div>
          <span className="text-xs text-gray-500">{getLabel(score)}</span>
        </div>

        <div className="flex items-end justify-between mb-2">
          <span className="text-3xl font-bold text-indigo-400">
            {score}
            <span className="text-sm text-gray-500">/100</span>
          </span>
        </div>

        <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 rounded-full transition-all"
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      <a
        href={repo.htmlUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-5 flex items-center justify-center gap-2 text-sm text-indigo-400 hover:text-indigo-300"
      >
        View on GitHub <ExternalLink size={15} />
      </a>
    </div>
  );
}

function ComparisonBar({ metric, winner }) {
  const max = Math.max(metric.first, metric.second, 1);
  const firstWidth = (metric.first / max) * 100;
  const secondWidth = (metric.second / max) * 100;

  return (
    <div className="py-4 border-b border-white/5 last:border-0">
      <div className="flex justify-between items-center mb-3">
        <span className="text-sm text-gray-300 font-medium">
          {metric.label}
        </span>
        <span className="text-xs text-indigo-400">
          {winner === "Tie" ? "Equal" : `${winner} leads`}
        </span>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] gap-3 items-center">
        <div className="text-right">
          <p className="font-semibold mb-2">{formatNumber(metric.first)}</p>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full ml-auto"
              style={{ width: `${firstWidth}%` }}
            />
          </div>
        </div>

        <span className="text-xs text-gray-600">VS</span>

        <div>
          <p className="font-semibold mb-2">{formatNumber(metric.second)}</p>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-500 rounded-full"
              style={{ width: `${secondWidth}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RepositoryComparison({ apiUrl }) {
  const [repoOne, setRepoOne] = useState("");
  const [repoTwo, setRepoTwo] = useState("");

  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const parseRepo = (input) => {
    const cleaned = input.trim().replace(/\/+$/, "");

    let parts;

    if (cleaned.includes("github.com/")) {
      const url = new URL(
        cleaned.startsWith("http") ? cleaned : `https://${cleaned}`,
      );

      if (url.hostname !== "github.com") {
        throw new Error("Please enter a valid GitHub URL.");
      }

      parts = url.pathname.split("/").filter(Boolean);
    } else {
      parts = cleaned.split("/");
    }

    if (
      parts.length !== 2 ||
      parts.some((part) => !part) ||
      parts.some((part) => part.startsWith("."))
    ) {
      throw new Error("Enter a valid repository in owner/repository format.");
    }

    return parts;
  };

  const fetchRepository = async (input) => {
    const [owner, repo] = parseRepo(input);

    const base = `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

    const [
      repositoryResponse,
      commitResponse,
      pullResponse,
      issueResponse,
      contributorResponse,
    ] = await Promise.all([
      axios.get(base),
      axios.get(`${base}/commits?limit=10`),
      axios.get(`${base}/pulls`),
      axios.get(`${base}/issues`),
      axios.get(`${base}/contributors`),
    ]);

    const data = {
      repository: repositoryResponse.data,
      commits: commitResponse.data.commits || [],
      pulls: pullResponse.data.pulls || pullResponse.data.pullRequests || [],
      issues: issueResponse.data.issues || [],
      contributors: contributorResponse.data.contributors || [],
    };

    data.healthScore = getHealthScore(
      data.repository,
      data.commits,
      data.pulls,
      data.issues,
      data.contributors,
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
        fetchRepository(repoTwo),
      ]);

      setComparison({ first, second });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to compare repositories. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const swapRepositories = () => {
    setRepoOne(repoTwo);
    setRepoTwo(repoOne);
    setComparison(null);
    setError("");
  };

  const comparisons = comparison
    ? [
        {
          label: "Stars",
          first: comparison.first.repository.stars || 0,
          second: comparison.second.repository.stars || 0,
        },
        {
          label: "Forks",
          first: comparison.first.repository.forks || 0,
          second: comparison.second.repository.forks || 0,
        },
        {
          label: "Watchers",
          first: comparison.first.repository.watchers || 0,
          second: comparison.second.repository.watchers || 0,
        },
        {
          label: "Open Issues",
          first: comparison.first.repository.openIssues || 0,
          second: comparison.second.repository.openIssues || 0,
          lowerIsBetter: true,
        },
        {
          label: "Recent Commits",
          first: comparison.first.commits.length,
          second: comparison.second.commits.length,
        },
        {
          label: "Contributors",
          first: comparison.first.contributors.length,
          second: comparison.second.contributors.length,
        },
        {
          label: "Pull Requests",
          first: comparison.first.pulls.length,
          second: comparison.second.pulls.length,
        },
        {
          label: "PR Merge Rate",
          first: comparison.first.pulls.length
            ? Math.round(
                (comparison.first.pulls.filter((pr) => pr.merged).length /
                  comparison.first.pulls.length) *
                  100,
              )
            : 100,
          second: comparison.second.pulls.length
            ? Math.round(
                (comparison.second.pulls.filter((pr) => pr.merged).length /
                  comparison.second.pulls.length) *
                  100,
              )
            : 100,
        },
        {
          label: "Issue Closure Rate",
          first: comparison.first.issues.length
            ? Math.round(
                (comparison.first.issues.filter((i) => i.state === "closed")
                  .length /
                  comparison.first.issues.length) *
                  100,
              )
            : 100,
          second: comparison.second.issues.length
            ? Math.round(
                (comparison.second.issues.filter((i) => i.state === "closed")
                  .length /
                  comparison.second.issues.length) *
                  100,
              )
            : 100,
        },
        {
          label: "Health Score",
          first: comparison.first.healthScore,
          second: comparison.second.healthScore,
        },
      ]
    : [];

  const getWinner = (metric) => {
    if (metric.first === metric.second) return "Tie";

    if (metric.lowerIsBetter) {
      return metric.first < metric.second ? "Repository A" : "Repository B";
    }

    return metric.first > metric.second ? "Repository A" : "Repository B";
  };

  const winsA = comparisons.filter(
    (metric) => getWinner(metric) === "Repository A",
  ).length;

  const winsB = comparisons.filter(
    (metric) => getWinner(metric) === "Repository B",
  ).length;

  const overallWinner =
    winsA === winsB
      ? "It's a Tie!"
      : winsA > winsB
        ? "Repository A Leads"
        : "Repository B Leads";

  const generateComparisonPDF = () => {
    if (!comparison) return;

    const doc = new jsPDF();
    const first = comparison.first;
    const second = comparison.second;

    const safeName = (name) =>
      (name || "repository").replace(/[^a-z0-9]/gi, "_");

    doc.setFontSize(22);
    doc.setTextColor(79, 70, 229);
    doc.text("RepoPulse", 14, 20);

    doc.setFontSize(15);
    doc.setTextColor(30, 30, 40);
    doc.text("Repository Comparison Report", 14, 31);

    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 39);

    autoTable(doc, {
      startY: 47,
      head: [["Repository Details", "Repository A", "Repository B"]],
      body: [
        ["Name", first.repository.fullName, second.repository.fullName],
        [
          "Language",
          first.repository.language || "N/A",
          second.repository.language || "N/A",
        ],
        ["Stars", first.repository.stars || 0, second.repository.stars || 0],
        ["Forks", first.repository.forks || 0, second.repository.forks || 0],
        [
          "Watchers",
          first.repository.watchers || 0,
          second.repository.watchers || 0,
        ],
        [
          "Open Issues",
          first.repository.openIssues || 0,
          second.repository.openIssues || 0,
        ],
        ["Recent Commits", first.commits.length, second.commits.length],
        ["Contributors", first.contributors.length, second.contributors.length],
        ["Pull Requests", first.pulls.length, second.pulls.length],
        [
          "Health Score",
          `${first.healthScore}/100`,
          `${second.healthScore}/100`,
        ],
      ],
      theme: "grid",
      headStyles: { fillColor: [79, 70, 229] },
      styles: { fontSize: 8, cellPadding: 3 },
    });

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 10,
      head: [["Metric", "Repository A", "Repository B", "Leading"]],
      body: comparisons.map((metric) => [
        metric.label,
        metric.first,
        metric.second,
        getWinner(metric),
      ]),
      theme: "grid",
      headStyles: { fillColor: [79, 70, 229] },
      styles: { fontSize: 8, cellPadding: 3 },
    });

    doc.setFontSize(10);
    doc.setTextColor(70, 70, 70);
    doc.text(
      `Overall Result: ${overallWinner}`,
      14,
      doc.lastAutoTable.finalY + 12,
    );

    doc.save(
      `RepoPulse_Comparison_${safeName(first.repository.fullName)}_vs_${safeName(second.repository.fullName)}.pdf`,
    );
  };

  return (
    <section className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <GitCompareArrows size={25} className="text-indigo-400" />
          <h2 className="text-2xl font-bold">Repository Comparison</h2>
        </div>

        <p className="text-sm text-gray-500">
          Compare GitHub repositories and discover which one performs better.
        </p>
      </div>

      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400 block mb-2">
              Repository A
            </label>

            <div className="flex items-center gap-2 bg-[#09090f] border border-white/10 rounded-xl px-3 focus-within:border-indigo-500/50">
              <Github size={18} className="text-indigo-400" />
              <input
                value={repoOne}
                onChange={(e) => setRepoOne(e.target.value)}
                placeholder="Enter a repository (e.g. facebook/react)"
                className="bg-transparent outline-none w-full py-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-400 block mb-2">
              Repository B
            </label>

            <div className="flex items-center gap-2 bg-[#09090f] border border-white/10 rounded-xl px-3 focus-within:border-purple-500/50">
              <Github size={18} className="text-purple-400" />
              <input
                value={repoTwo}
                onChange={(e) => setRepoTwo(e.target.value)}
                placeholder="Enter another repository (e.g. vuejs/core)"
                className="bg-transparent outline-none w-full py-3 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mt-5">
          <button
            onClick={compareRepositories}
            disabled={loading || !repoOne.trim() || !repoTwo.trim()}
            className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-6 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition"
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

          <button
            onClick={swapRepositories}
            disabled={loading}
            className="px-5 py-3 rounded-xl border border-white/10 hover:bg-white/5 text-sm flex items-center justify-center gap-2 transition"
          >
            <ArrowLeftRight size={17} />
            Swap
          </button>
        </div>

        {error && (
          <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex gap-2 text-sm text-red-400">
            <XCircle size={17} className="shrink-0" />
            {error}
          </div>
        )}
      </div>

      {loading && (
        <div className="bg-[#12121c] border border-white/10 rounded-2xl p-10 flex flex-col items-center gap-3">
          <Loader2 size={30} className="animate-spin text-indigo-400" />
          <p className="text-sm text-gray-400">
            Fetching repository analytics...
          </p>
        </div>
      )}

      {comparison && !loading && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles size={19} className="text-indigo-400" />
              <h3 className="font-semibold text-lg">Repository Overview</h3>
            </div>

            <button
              onClick={generateComparisonPDF}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-xl text-sm font-semibold transition"
            >
              <FileDown size={17} />
              Download Comparison PDF
            </button>
          </div>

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

          <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">
            <h3 className="font-semibold text-lg mb-2">
              Performance Comparison
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Visual comparison of repository metrics.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-5 text-xs">
              <div className="bg-[#191927] rounded-lg p-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                Repository A
              </div>
              <div className="bg-[#191927] rounded-lg p-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                Repository B
              </div>
            </div>

            {comparisons.map((metric) => (
              <ComparisonBar
                key={metric.label}
                metric={metric}
                winner={getWinner(metric)}
              />
            ))}
          </div>

          <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">
            <h3 className="font-semibold text-lg mb-4">Detailed Comparison</h3>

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

                        <td
                          className={`py-4 px-3 font-semibold ${
                            winner === "Repository A" ? "text-indigo-400" : ""
                          }`}
                        >
                          {formatNumber(metric.first)}
                          {metric.label.includes("Rate") ? "%" : ""}
                          {metric.label === "Health Score" ? "/100" : ""}
                        </td>

                        <td
                          className={`py-4 px-3 font-semibold ${
                            winner === "Repository B" ? "text-purple-400" : ""
                          }`}
                        >
                          {formatNumber(metric.second)}
                          {metric.label.includes("Rate") ? "%" : ""}
                          {metric.label === "Health Score" ? "/100" : ""}
                        </td>

                        <td className="py-4 pl-3">
                          <span
                            className={`text-xs ${
                              winner === "Repository A"
                                ? "text-indigo-400"
                                : winner === "Repository B"
                                  ? "text-purple-400"
                                  : "text-gray-500"
                            }`}
                          >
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

          <div className="bg-[#12121c] border border-indigo-500/20 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <Trophy size={23} className="text-yellow-400" />
              <div>
                <h3 className="font-semibold text-lg">Comparison Summary</h3>
                <p className="text-xs text-gray-500">
                  Based on {comparisons.length} repository metrics
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-[#191927] rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-2">Repository A</p>
                <p className="text-3xl font-bold text-indigo-400">{winsA}</p>
                <p className="text-xs text-gray-500">Metric leads</p>
              </div>

              <div className="bg-[#191927] rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-2">Repository B</p>
                <p className="text-3xl font-bold text-purple-400">{winsB}</p>
                <p className="text-xs text-gray-500">Metric leads</p>
              </div>

              <div className="bg-[#191927] rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-2">Overall Result</p>
                <p className="text-lg font-bold text-white mt-1">
                  {overallWinner}
                </p>
                <p className="text-xs text-gray-500">Metric-based result</p>
              </div>
            </div>

            <p className="text-xs text-gray-500 mt-5">
              This result compares the displayed metrics only. A higher metric
              count does not automatically mean a repository is better for every
              project.
            </p>
          </div>
        </>
      )}
    </section>
  );
}

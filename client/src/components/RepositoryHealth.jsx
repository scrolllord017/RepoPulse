import { useEffect, useState } from "react";

function getScoreLabel(score) {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Moderate";
  return "Needs Improvement";
}

function getScoreColor(score) {
  if (score >= 80) return "text-green-400";
  if (score >= 60) return "text-blue-400";
  if (score >= 40) return "text-yellow-400";
  return "text-red-400";
}

function calculateHealth(repository, commits, pulls, issues, contributors) {
  const commitScore = Math.min((commits.length / 10) * 100, 100);

  const closedIssues = issues.filter(
    (issue) => issue.state === "closed",
  ).length;

  const issueScore =
    issues.length > 0 ? (closedIssues / issues.length) * 100 : 100;

  const mergedPRs = pulls.filter((pr) => pr.merged).length;

  const pullScore = pulls.length > 0 ? (mergedPRs / pulls.length) * 100 : 100;

  const contributorScore = Math.min((contributors.length / 10) * 100, 100);

  let documentationScore = 0;

  if (repository.description) documentationScore += 30;
  if (repository.license) documentationScore += 30;
  if (repository.topics?.length > 0) documentationScore += 40;

  const lastPush = repository.pushedAt ? new Date(repository.pushedAt) : null;

  const daysSincePush = lastPush
    ? (Date.now() - lastPush.getTime()) / (1000 * 60 * 60 * 24)
    : Infinity;

  let maintenanceScore = 0;

  if (daysSincePush <= 30) maintenanceScore = 100;
  else if (daysSincePush <= 90) maintenanceScore = 80;
  else if (daysSincePush <= 180) maintenanceScore = 60;
  else if (daysSincePush <= 365) maintenanceScore = 40;
  else maintenanceScore = 20;

  const factors = [
    { name: "Commit Activity", score: commitScore, weight: 20 },
    { name: "Issue Management", score: issueScore, weight: 20 },
    { name: "PR Management", score: pullScore, weight: 20 },
    { name: "Contributor Activity", score: contributorScore, weight: 15 },
    { name: "Documentation Signals", score: documentationScore, weight: 10 },
    { name: "Repository Maintenance", score: maintenanceScore, weight: 15 },
  ];

  const totalScore = Math.round(
    factors.reduce(
      (total, factor) => total + (factor.score * factor.weight) / 100,
      0,
    ),
  );

  return { totalScore, factors, daysSincePush };
}

export default function RepositoryHealth({
  repository,
  apiUrl,
  onScoreCalculated,
}) {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repository?.fullName) return;

    const [owner, repo] = repository.fullName.split("/");

    async function fetchHealthData() {
      try {
        setLoading(true);
        setError("");

        const endpoints = [
          `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?limit=10`,
          `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`,
          `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues`,
          `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contributors`,
        ];

        const responses = await Promise.all(
          endpoints.map(async (url) => {
            const response = await fetch(url);

            if (!response.ok) {
              const errorText = await response.text();

              throw new Error(
                `API failed: ${url}\nStatus: ${response.status}\n${errorText}`,
              );
            }

            return response;
          }),
        );

        const [commitData, pullData, issueData, contributorData] =
          await Promise.all(responses.map((response) => response.json()));

        const result = calculateHealth(
          repository,
          commitData.commits || [],
          pullData.pulls || pullData.pullRequests || [],
          issueData.issues || [],
          contributorData.contributors || [],
        );

        setHealth(result);

        // Send the calculated score to App.jsx
        onScoreCalculated?.(result.totalScore);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }

    fetchHealthData();
  }, [repository, apiUrl, onScoreCalculated]);

  if (loading) {
    return (
      <section className="mt-8 rounded-2xl border border-white/10 bg-[#11111b] p-6">
        <p className="text-gray-400">Calculating repository health...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mt-8 rounded-2xl border border-white/10 bg-[#11111b] p-6">
        <h2 className="text-xl font-semibold">Repository Health</h2>
        <p className="mt-3 text-red-400">{error}</p>
      </section>
    );
  }

  if (!health) return null;

  return (
    <section className="mt-8 rounded-2xl border border-white/10 bg-[#11111b] p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Repository Health Score</h2>
        <p className="mt-1 text-sm text-gray-400">
          An indicative score calculated using RepoPulse analytics.
        </p>
      </div>

      <div className="mb-8 flex flex-col items-center justify-center rounded-xl bg-[#191927] p-8">
        <p className="text-sm text-gray-400">Overall Health Score</p>

        <div
          className={`my-3 text-6xl font-bold ${getScoreColor(health.totalScore)}`}
        >
          {health.totalScore}
          <span className="text-2xl text-gray-500">/100</span>
        </div>

        <p className={`font-semibold ${getScoreColor(health.totalScore)}`}>
          {getScoreLabel(health.totalScore)}
        </p>
      </div>

      <h3 className="mb-4 text-lg font-semibold">Score Breakdown</h3>

      <div className="space-y-5">
        {health.factors.map((factor) => (
          <div key={factor.name}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-sm text-gray-300">
                {factor.name}
                <span className="ml-2 text-xs text-gray-500">
                  ({factor.weight}%)
                </span>
              </span>

              <span className="text-sm font-semibold text-white">
                {Math.round(factor.score)}/100
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-gray-700">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                style={{ width: `${factor.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-lg border border-white/10 bg-[#191927] p-4">
        <p className="text-sm text-gray-400">
          The score uses the latest data returned by GitHub. Commit, PR, issue
          and contributor scores are based on the retrieved sample, while
          documentation and maintenance use repository metadata. This is a
          project-specific estimate, not an official GitHub score.
        </p>
      </div>
    </section>
  );
}


import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import {
  GitCommitHorizontal,
  ExternalLink,
  Loader2,
  AlertCircle,
  CalendarDays,
  UserRound
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";

function CommitAnalytics({ repository, apiUrl }) {
  const [commits, setCommits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repository?.fullName) return;

    const fetchCommits = async () => {
      try {
        setLoading(true);
        setError("");
        setCommits([]);

        const [owner, repo] = repository.fullName.split("/");

        const response = await axios.get(
          `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?limit=10`
        );

        setCommits(response.data.commits || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to fetch commit history."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCommits();
  }, [repository?.fullName, apiUrl]);

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const chartData = useMemo(() => {
    const grouped = {};

    commits.forEach((commit) => {
      if (!commit.date) return;

      const date = new Date(commit.date);

      const label = date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short"
      });

      grouped[label] = (grouped[label] || 0) + 1;
    });

    return Object.entries(grouped)
      .map(([date, count]) => ({ date, count }))
      .reverse();
  }, [commits]);

  if (loading) {
    return (
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-10 text-center mb-8">
        <Loader2
          size={30}
          className="animate-spin text-indigo-400 mx-auto mb-3"
        />
        <p className="text-sm text-gray-400">
          Fetching commit history...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6 mb-8">
        <div className="flex items-center gap-2 text-red-400 mb-2">
          <AlertCircle size={20} />
          <h3 className="font-semibold">Commit Analytics</h3>
        </div>
        <p className="text-sm text-gray-400">{error}</p>
      </div>
    );
  }

  return (
    <section className="space-y-5 mb-8">

      {/* Section Heading */}
      <div>
        <p className="text-indigo-400 text-sm mb-2 flex items-center gap-2">
          <GitCommitHorizontal size={16} />
          Repository Insights
        </p>

        <h2 className="text-2xl font-bold">
          Commit Analytics
        </h2>

        <p className="text-sm text-gray-500 mt-1">
          Explore recent development activity in {repository.fullName}
        </p>
      </div>

      {/* Commit Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500">
              Commits Retrieved
            </p>
            <GitCommitHorizontal
              size={20}
              className="text-indigo-400"
            />
          </div>

          <h3 className="text-3xl font-bold">
            {commits.length}
          </h3>

          <p className="text-xs text-gray-500 mt-2">
            Latest commits returned by GitHub
          </p>
        </div>

        <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500">
              Active Commit Dates
            </p>
            <CalendarDays
              size={20}
              className="text-indigo-400"
            />
          </div>

          <h3 className="text-3xl font-bold">
            {chartData.length}
          </h3>

          <p className="text-xs text-gray-500 mt-2">
            Distinct dates in the retrieved commits
          </p>
        </div>

      </div>

      {/* Commit Activity Chart */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">

        <div className="mb-6">
          <h3 className="font-semibold">
            Recent Commit Activity
          </h3>

          <p className="text-xs text-gray-500 mt-1">
            Number of retrieved commits grouped by date
          </p>
        </div>

        {chartData.length > 0 ? (
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{
                  top: 10,
                  right: 10,
                  left: -20,
                  bottom: 5
                }}
              >
                <CartesianGrid
                  stroke="#ffffff12"
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="date"
                  stroke="#71717a"
                  tick={{ fill: "#9ca3af", fontSize: 12 }}
                />

                <YAxis
                  allowDecimals={false}
                  stroke="#71717a"
                  tick={{ fill: "#9ca3af", fontSize: 12 }}
                />

                <Tooltip
                  contentStyle={{
                    backgroundColor: "#181825",
                    border: "1px solid #33334a",
                    borderRadius: "10px",
                    color: "#fff"
                  }}
                  cursor={{ fill: "#ffffff08" }}
                />

                <Bar
                  dataKey="count"
                  name="Commits"
                  fill="#818cf8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-gray-500 py-10 text-center">
            No commit activity available.
          </p>
        )}

      </div>

      {/* Recent Commits List */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-semibold">
              Recent Commits
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Latest 10 commits from this repository
            </p>
          </div>

          <span className="text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-2 rounded-lg">
            {commits.length} commits
          </span>
        </div>

        {commits.length > 0 ? (
          <div className="space-y-5">
            {commits.map((commit) => (
              <div
                key={commit.sha}
                className="flex gap-3 border-b border-white/5 pb-5 last:border-0 last:pb-0"
              >
                <div className="shrink-0">
                  {commit.avatar ? (
                    <img
                      src={commit.avatar}
                      alt={commit.author || "Contributor"}
                      className="w-10 h-10 rounded-full border border-white/10"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center">
                      <UserRound
                        size={18}
                        className="text-indigo-400"
                      />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium break-words">
                    {commit.message || "No commit message"}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-gray-500">
                    <span>{commit.author || "Unknown author"}</span>

                    <span>{formatDate(commit.date)}</span>

                    <span className="font-mono">
                      {commit.shortSha}
                    </span>
                  </div>
                </div>

                {commit.url && (
                  <a
                    href={commit.url}
                    target="_blank"
                    rel="noreferrer"
                    title="View commit on GitHub"
                    className="text-gray-500 hover:text-indigo-400 shrink-0"
                  >
                    <ExternalLink size={17} />
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">
            No commits found for this repository.
          </p>
        )}

      </div>

    </section>
  );
}

export default CommitAnalytics;

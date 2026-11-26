
import { useEffect, useState } from "react";
import axios from "axios";

import {
  CircleDot,
  CircleCheck,
  Clock,
  ExternalLink,
  Loader2,
  AlertCircle,
  Tag
} from "lucide-react";

function IssueAnalytics({ repository, apiUrl }) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repository?.fullName) return;

    const fetchIssues = async () => {
      try {
        setLoading(true);
        setError("");
        setIssues([]);

        const [owner, repo] = repository.fullName.split("/");

        const response = await axios.get(
          `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues`
        );

        setIssues(response.data.issues || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to fetch issues."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchIssues();
  }, [repository?.fullName, apiUrl]);

  const openIssues = issues.filter(
    (issue) => issue.state === "open"
  );

  const closedIssues = issues.filter(
    (issue) => issue.state === "closed"
  );

  const closureRate = issues.length
    ? Math.round((closedIssues.length / issues.length) * 100)
    : 0;

  const statistics = [
    {
      label: "Total Issues Retrieved",
      value: issues.length,
      icon: CircleDot,
      color: "text-indigo-400"
    },
    {
      label: "Open Issues",
      value: openIssues.length,
      icon: Clock,
      color: "text-yellow-400"
    },
    {
      label: "Closed Issues",
      value: closedIssues.length,
      icon: CircleCheck,
      color: "text-green-400"
    }
  ];

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  if (loading) {
    return (
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-10 text-center mb-8">
        <Loader2
          size={30}
          className="animate-spin text-indigo-400 mx-auto mb-3"
        />
        <p className="text-sm text-gray-400">
          Fetching issue analytics...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6 mb-8">
        <div className="flex items-center gap-2 text-red-400 mb-2">
          <AlertCircle size={20} />
          <h3 className="font-semibold">Issue Analytics</h3>
        </div>
        <p className="text-sm text-gray-400">{error}</p>
      </div>
    );
  }

  return (
    <section className="space-y-5 mb-8">

      {/* Heading */}
      <div>
        <p className="text-indigo-400 text-sm mb-2 flex items-center gap-2">
          <CircleDot size={16} />
          Repository Insights
        </p>

        <h2 className="text-2xl font-bold">
          Issue Analytics
        </h2>

        <p className="text-sm text-gray-500 mt-1">
          Track issue management and resolution in {repository.fullName}
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statistics.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="bg-[#12121c] border border-white/10 rounded-2xl p-5"
            >
              <div className="flex justify-between items-center mb-5">
                <p className="text-sm text-gray-500">
                  {stat.label}
                </p>

                <Icon size={20} className={stat.color} />
              </div>

              <h3 className="text-3xl font-bold">
                {stat.value}
              </h3>
            </div>
          );
        })}
      </div>

      {/* Issue Closure Rate */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="font-semibold">
              Issue Closure Rate
            </h3>

            <p className="text-xs text-gray-500 mt-1">
              Percentage of retrieved issues that are closed
            </p>
          </div>

          <span className="text-2xl font-bold text-green-400">
            {closureRate}%
          </span>
        </div>

        <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all duration-500"
            style={{ width: `${closureRate}%` }}
          />
        </div>

        <p className="text-xs text-gray-500 mt-3">
          {closedIssues.length} closed out of {issues.length} retrieved issues
        </p>
      </div>

      {/* Issue Status Distribution */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
        <h3 className="font-semibold mb-5">
          Issue Status Distribution
        </h3>

        <div className="space-y-5">

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-yellow-400">Open Issues</span>
              <span>{openIssues.length}</span>
            </div>

            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-yellow-500 rounded-full"
                style={{
                  width: `${issues.length ? (openIssues.length / issues.length) * 100 : 0}%`
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-green-400">Closed Issues</span>
              <span>{closedIssues.length}</span>
            </div>

            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full"
                style={{
                  width: `${issues.length ? (closedIssues.length / issues.length) * 100 : 0}%`
                }}
              />
            </div>
          </div>

        </div>
      </div>

      {/* Recent Issues */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-semibold">
              Recent Issues
            </h3>

            <p className="text-xs text-gray-500 mt-1">
              Latest issues from this repository
            </p>
          </div>

          <span className="text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-2 rounded-lg">
            {issues.length} Issues
          </span>
        </div>

        {issues.length > 0 ? (
          <div className="space-y-5">
            {issues.map((issue) => (
              <div
                key={issue.id}
                className="flex gap-3 border-b border-white/5 pb-5 last:border-0 last:pb-0"
              >
                <img
                  src={issue.avatar}
                  alt={issue.author || "Contributor"}
                  className="w-10 h-10 rounded-full border border-white/10 shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium break-words">
                    {issue.title}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-gray-500">
                    <span>{issue.author}</span>
                    <span>·</span>
                    <span>#{issue.number}</span>
                    <span>·</span>
                    <span>{formatDate(issue.createdAt)}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    {issue.labels?.map((label) => (
                      <span
                        key={label.name}
                        className="text-xs bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-1 rounded-md flex items-center gap-1"
                      >
                        <Tag size={11} />
                        {label.name}
                      </span>
                    ))}
                  </div>

                  <div className="mt-2">
                    {issue.state === "open" ? (
                      <span className="text-xs text-yellow-400">
                        Open
                      </span>
                    ) : (
                      <span className="text-xs text-green-400">
                        Closed
                      </span>
                    )}
                  </div>
                </div>

                <a
                  href={issue.url}
                  target="_blank"
                  rel="noreferrer"
                  title="View issue on GitHub"
                  className="text-gray-500 hover:text-indigo-400 shrink-0"
                >
                  <ExternalLink size={17} />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">
            No issues found.
          </p>
        )}
      </div>

    </section>
  );
}

export default IssueAnalytics;

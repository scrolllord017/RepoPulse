
import { useEffect, useState } from "react";
import axios from "axios";

import {
  GitPullRequest,
  GitMerge,
  GitPullRequestClosed,
  Clock,
  ExternalLink,
  Loader2,
  AlertCircle
} from "lucide-react";

function PullRequestAnalytics({ repository, apiUrl }) {
  const [pullRequests, setPullRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repository?.fullName) return;

    const fetchPullRequests = async () => {
      try {
        setLoading(true);
        setError("");
        setPullRequests([]);

        const [owner, repo] = repository.fullName.split("/");

        const response = await axios.get(
          `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`
        );

        setPullRequests(response.data.pullRequests || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to fetch pull requests."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPullRequests();
  }, [repository?.fullName, apiUrl]);

  const openPRs = pullRequests.filter(
    (pr) => pr.state === "open"
  );

  const mergedPRs = pullRequests.filter(
    (pr) => pr.merged
  );

  const closedPRs = pullRequests.filter(
    (pr) => pr.state === "closed" && !pr.merged
  );

  const mergeRate = pullRequests.length
    ? Math.round((mergedPRs.length / pullRequests.length) * 100)
    : 0;

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const statistics = [
    {
      label: "Total PRs Retrieved",
      value: pullRequests.length,
      icon: GitPullRequest,
      color: "text-indigo-400"
    },
    {
      label: "Open PRs",
      value: openPRs.length,
      icon: Clock,
      color: "text-yellow-400"
    },
    {
      label: "Merged PRs",
      value: mergedPRs.length,
      icon: GitMerge,
      color: "text-green-400"
    },
    {
      label: "Closed Without Merge",
      value: closedPRs.length,
      icon: GitPullRequestClosed,
      color: "text-red-400"
    }
  ];

  if (loading) {
    return (
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-10 text-center mb-8">
        <Loader2
          size={30}
          className="animate-spin text-indigo-400 mx-auto mb-3"
        />
        <p className="text-sm text-gray-400">
          Fetching pull request analytics...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6 mb-8">
        <div className="flex items-center gap-2 text-red-400 mb-2">
          <AlertCircle size={20} />
          <h3 className="font-semibold">Pull Request Analytics</h3>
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
          <GitPullRequest size={16} />
          Repository Insights
        </p>

        <h2 className="text-2xl font-bold">
          Pull Request Analytics
        </h2>

        <p className="text-sm text-gray-500 mt-1">
          Understand collaboration and code integration in{" "}
          {repository.fullName}
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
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

      {/* Merge Rate */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="font-semibold">
              Pull Request Merge Rate
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Percentage of retrieved PRs that were merged
            </p>
          </div>

          <span className="text-2xl font-bold text-green-400">
            {mergeRate}%
          </span>
        </div>

        <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all duration-500"
            style={{ width: `${mergeRate}%` }}
          />
        </div>

        <p className="text-xs text-gray-500 mt-3">
          {mergedPRs.length} merged out of {pullRequests.length} retrieved pull requests
        </p>
      </div>

      {/* Recent Pull Requests */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-semibold">
              Recent Pull Requests
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Latest pull requests from this repository
            </p>
          </div>

          <span className="text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-2 rounded-lg">
            {pullRequests.length} PRs
          </span>
        </div>

        {pullRequests.length > 0 ? (
          <div className="space-y-5">
            {pullRequests.map((pr) => (
              <div
                key={pr.id}
                className="flex gap-3 border-b border-white/5 pb-5 last:border-0 last:pb-0"
              >
                <img
                  src={pr.avatar}
                  alt={pr.author || "Contributor"}
                  className="w-10 h-10 rounded-full border border-white/10 shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium break-words">
                    {pr.title}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-gray-500">
                    <span>{pr.author}</span>
                    <span>·</span>
                    <span>#{pr.number}</span>
                    <span>·</span>
                    <span>{formatDate(pr.createdAt)}</span>
                  </div>

                  <div className="mt-2">
                    {pr.merged ? (
                      <span className="text-xs text-purple-400 flex items-center gap-1">
                        <GitMerge size={13} />
                        Merged
                      </span>
                    ) : pr.state === "open" ? (
                      <span className="text-xs text-green-400">
                        Open
                      </span>
                    ) : (
                      <span className="text-xs text-red-400">
                        Closed
                      </span>
                    )}
                  </div>
                </div>

                <a
                  href={pr.url}
                  target="_blank"
                  rel="noreferrer"
                  title="View pull request on GitHub"
                  className="text-gray-500 hover:text-indigo-400 shrink-0"
                >
                  <ExternalLink size={17} />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">
            No pull requests found.
          </p>
        )}
      </div>

    </section>
  );
}

export default PullRequestAnalytics;


import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import {
  Users,
  GitCommitHorizontal,
  Trophy,
  ExternalLink,
  Loader2,
  AlertCircle
} from "lucide-react";

function ContributorAnalytics({ repository, apiUrl }) {
  const [contributors, setContributors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repository?.fullName) return;

    const fetchContributors = async () => {
      try {
        setLoading(true);
        setError("");
        setContributors([]);

        const [owner, repo] = repository.fullName.split("/");

        const response = await axios.get(
          `${apiUrl}/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contributors`
        );

        setContributors(response.data.contributors || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to fetch contributor analytics."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchContributors();
  }, [repository?.fullName, apiUrl]);

  const totalCommits = contributors.reduce(
    (total, contributor) => total + contributor.contributions,
    0
  );

  const topContributor = contributors[0];

  const rankedContributors = useMemo(() => {
    return [...contributors].sort(
      (a, b) => b.contributions - a.contributions
    );
  }, [contributors]);

  if (loading) {
    return (
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-10 text-center mb-8">
        <Loader2
          size={30}
          className="animate-spin text-indigo-400 mx-auto mb-3"
        />
        <p className="text-sm text-gray-400">
          Fetching contributor analytics...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6 mb-8">
        <div className="flex items-center gap-2 text-red-400 mb-2">
          <AlertCircle size={20} />
          <h3 className="font-semibold">Contributor Analytics</h3>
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
          <Users size={16} />
          Repository Insights
        </p>

        <h2 className="text-2xl font-bold">
          Contributor Analytics
        </h2>

        <p className="text-sm text-gray-500 mt-1">
          Understand contribution patterns in {repository.fullName}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500">
              Contributors Retrieved
            </p>
            <Users size={20} className="text-indigo-400" />
          </div>

          <h3 className="text-3xl font-bold">
            {contributors.length}
          </h3>

          <p className="text-xs text-gray-500 mt-2">
            Top contributors returned by GitHub
          </p>
        </div>

        <div className="bg-[#12121c] border border-white/10 rounded-2xl p-5">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500">
              Commits by Retrieved Contributors
            </p>
            <GitCommitHorizontal
              size={20}
              className="text-indigo-400"
            />
          </div>

          <h3 className="text-3xl font-bold">
            {totalCommits.toLocaleString()}
          </h3>

          <p className="text-xs text-gray-500 mt-2">
            Sum of their GitHub contribution counts
          </p>
        </div>

      </div>

      {/* Top Contributor */}
      {topContributor && (
        <div className="bg-gradient-to-r from-indigo-600/20 to-purple-600/10 border border-indigo-500/20 rounded-2xl p-6">

          <div className="flex items-center gap-2 text-indigo-400 mb-5">
            <Trophy size={20} />
            <h3 className="font-semibold">
              Top Contributor
            </h3>
          </div>

          <div className="flex items-center gap-4">
            <img
              src={topContributor.avatar}
              alt={topContributor.username}
              className="w-16 h-16 rounded-full border-2 border-indigo-400/50"
            />

            <div className="flex-1">
              <h3 className="text-lg font-bold">
                {topContributor.username}
              </h3>

              <p className="text-sm text-gray-400 mt-1">
                {topContributor.contributions.toLocaleString()} contributions
              </p>
            </div>

            <a
              href={topContributor.profileUrl}
              target="_blank"
              rel="noreferrer"
              className="text-indigo-400 hover:text-indigo-300"
              title="View GitHub profile"
            >
              <ExternalLink size={19} />
            </a>
          </div>

        </div>
      )}

      {/* Contributor Rankings */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-6">

        <div className="mb-6">
          <h3 className="font-semibold">
            Contributor Rankings
          </h3>

          <p className="text-xs text-gray-500 mt-1">
            Ranked by GitHub contribution count
          </p>
        </div>

        {rankedContributors.length > 0 ? (
          <div className="space-y-6">

            {rankedContributors.map((contributor, index) => {
              const percentage = totalCommits
                ? (contributor.contributions / totalCommits) * 100
                : 0;

              return (
                <div key={contributor.username}>

                  <div className="flex items-center gap-3 mb-3">

                    <span className="text-sm text-gray-500 w-5">
                      #{index + 1}
                    </span>

                    <img
                      src={contributor.avatar}
                      alt={contributor.username}
                      className="w-10 h-10 rounded-full border border-white/10"
                    />

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {contributor.username}
                      </p>

                      <p className="text-xs text-gray-500">
                        {contributor.contributions.toLocaleString()} commits
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold">
                        {percentage.toFixed(1)}%
                      </p>

                      <p className="text-xs text-gray-500">
                        Contribution
                      </p>
                    </div>

                    <a
                      href={contributor.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-gray-500 hover:text-indigo-400"
                      title="View GitHub profile"
                    >
                      <ExternalLink size={16} />
                    </a>

                  </div>

                  <div className="ml-8 h-2 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                </div>
              );
            })}

          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">
            No contributors found.
          </p>
        )}

      </div>

    </section>
  );
}

export default ContributorAnalytics;

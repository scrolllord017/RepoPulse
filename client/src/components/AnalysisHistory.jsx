import { useEffect, useState } from "react";
import axios from "axios";
import {
  Star,
  GitFork,
  CircleDot,
  Trash2,
  ExternalLink,
  RefreshCw,
  FolderGit2,
  AlertCircle,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
function getScoreColor(score) {
  if (score >= 80) return "text-green-400";
  if (score >= 60) return "text-blue-400";
  if (score >= 40) return "text-yellow-400";
  return "text-red-400";
}
export default function AnalysisHistory({ onOpenRepository }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch saved history
  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`${API_URL}/api/history`, {
        withCredentials: true,
      });

      setHistory(response.data.history || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load analysis history.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Delete history
  const deleteHistory = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this analysis?",
    );

    if (!confirmed) return;

    try {
      await axios.delete(`${API_URL}/api/history/${id}`, {
        withCredentials: true,
      });

      setHistory((previous) => previous.filter((item) => item._id !== id));
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete this history entry.",
      );
    }
  };

  // Format date
  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 text-gray-400">
        <RefreshCw className="animate-spin mr-2" size={20} />
        Loading your analysis history...
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
        <div>
          <h2 className="text-2xl font-bold mb-2">Your Analysis History</h2>

          <p className="text-sm text-gray-500">
            Revisit and manage your previously analyzed repositories.
          </p>
        </div>

        <button
          onClick={fetchHistory}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-white/10 text-sm text-gray-300 hover:bg-white/5"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-5 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex gap-2 text-sm">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Total analyses */}
      <div className="mb-6 bg-[#12121c] border border-white/10 rounded-xl p-5">
        <p className="text-sm text-gray-500 mb-1">Total saved analyses</p>

        <h3 className="text-3xl font-bold text-indigo-400">{history.length}</h3>
      </div>

      {/* Empty state */}
      {history.length === 0 ? (
        <div className="bg-[#12121c] border border-white/10 rounded-2xl p-12 text-center">
          <FolderGit2 size={42} className="mx-auto text-indigo-400 mb-4" />

          <h3 className="text-lg font-semibold mb-2">
            No analysis history yet
          </h3>

          <p className="text-sm text-gray-500">
            Analyze a GitHub repository to see your saved history here.
          </p>
        </div>
      ) : (
        /* History cards */
        <div className="space-y-4">
          {history.map((item) => (
            <div
              key={item._id}
              className="bg-[#12121c] border border-white/10 rounded-2xl p-5 hover:border-indigo-500/30 transition"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <FolderGit2
                      size={20}
                      className="text-indigo-400 shrink-0"
                    />

                    <h3 className="font-semibold text-lg truncate">
                      {item.fullName}
                    </h3>
                  </div>

                  <p className="text-xs text-gray-500 mb-4">
                    Analyzed on {formatDate(item.createdAt)}
                  </p>
                  <div className="mb-4 flex items-center gap-2">
                    <span className="text-sm text-gray-400">
                      Repository Health:
                    </span>

                    {item.healthScore !== null &&
                    item.healthScore !== undefined ? (
                      <span
                        className={`text-sm font-bold ${getScoreColor(item.healthScore)}`}
                      >
                        {item.healthScore}/100
                      </span>
                    ) : (
                      <span className="text-sm text-gray-500">
                        Not calculated
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                    <span className="flex items-center gap-1">
                      <Star size={15} className="text-yellow-400" />
                      {item.stars?.toLocaleString() ?? 0}
                    </span>

                    <span className="flex items-center gap-1">
                      <GitFork size={15} />
                      {item.forks?.toLocaleString() ?? 0}
                    </span>

                    <span className="flex items-center gap-1">
                      <CircleDot size={15} />
                      {item.openIssues ?? 0}
                    </span>

                    <span>{item.language || "Unknown"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onOpenRepository(item.fullName)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium"
                  >
                    Reopen
                    <ExternalLink size={15} />
                  </button>

                  <button
                    onClick={() => deleteHistory(item._id)}
                    className="p-2 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10"
                    title="Delete history"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

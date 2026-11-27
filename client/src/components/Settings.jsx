
import { useState } from "react";
import axios from "axios";
import {
  UserRound,
  Palette,
  Database,
  ShieldCheck,
  Info,
  LogOut,
  Trash2,
  Moon,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";

const API_URL = "http://localhost:5000";

export default function SettingsPage({ user, onLogout }) {
  const [clearing, setClearing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const clearHistory = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete all your saved analysis history?"
    );

    if (!confirmed) return;

    try {
      setClearing(true);
      setMessage("");
      setError("");

      const response = await axios.get(`${API_URL}/api/history`, {
        withCredentials: true,
      });

      const history = response.data.history || response.data;

      await Promise.all(
        history.map((item) =>
          axios.delete(`${API_URL}/api/history/${item._id}`, {
            withCredentials: true,
          })
        )
      );

      setMessage("All analysis history has been deleted successfully.");
    } catch (err) {
      console.error("Unable to clear history:", err);
      setError(
        err.response?.data?.message ||
          "Unable to clear history. Please try again."
      );
    } finally {
      setClearing(false);
    }
  };

  const sections = [
    {
      title: "Account",
      description: "Your RepoPulse account information",
      icon: UserRound,
    },
    {
      title: "Appearance",
      description: "Interface appearance preferences",
      icon: Palette,
    },
    {
      title: "Data & Privacy",
      description: "Manage your saved repository analyses",
      icon: Database,
    },
    {
      title: "About RepoPulse",
      description: "Application information",
      icon: Info,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-sm text-gray-500 mt-2">
          Manage your account and application preferences.
        </p>
      </div>

      {/* Account */}
      <section className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <UserRound className="text-indigo-400" size={22} />
          <div>
            <h3 className="font-semibold">Account Information</h3>
            <p className="text-xs text-gray-500">
              Your connected Google account
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {user?.picture ? (
            <img
              src={user.picture}
              alt="Profile"
              className="w-14 h-14 rounded-full border border-indigo-500/40"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-indigo-600 flex items-center justify-center text-xl font-bold">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
          )}

          <div className="min-w-0">
            <p className="font-semibold">{user?.name || "User"}</p>
            <p className="text-sm text-gray-500 break-all">
              {user?.email || "Email unavailable"}
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-green-400 mt-2">
              <CheckCircle2 size={13} />
              Google account connected
            </span>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <Palette className="text-indigo-400" size={22} />
          <div>
            <h3 className="font-semibold">Appearance</h3>
            <p className="text-xs text-gray-500">
              Current dashboard appearance
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 bg-[#09090f] border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <Moon className="text-indigo-400" size={20} />
            <div>
              <p className="text-sm font-medium">Dark Mode</p>
              <p className="text-xs text-gray-500">
                RepoPulse currently uses its dark interface.
              </p>
            </div>
          </div>

          <span className="text-xs text-green-400 border border-green-500/20 bg-green-500/10 px-3 py-1 rounded-full">
            Active
          </span>
        </div>
      </section>

      {/* Data and Privacy */}
      <section className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <ShieldCheck className="text-indigo-400" size={22} />
          <div>
            <h3 className="font-semibold">Data & Privacy</h3>
            <p className="text-xs text-gray-500">
              Control your saved analysis data
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#09090f] border border-white/10 rounded-xl p-4">
          <div>
            <p className="font-medium text-sm">Clear Analysis History</p>
            <p className="text-xs text-gray-500 mt-1">
              Permanently delete all your saved repository analyses.
            </p>
          </div>

          <button
            onClick={clearHistory}
            disabled={clearing}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 disabled:opacity-50 text-sm transition"
          >
            {clearing ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}
            {clearing ? "Deleting..." : "Clear History"}
          </button>
        </div>

        {message && (
          <p className="mt-4 text-sm text-green-400 flex items-center gap-2">
            <CheckCircle2 size={16} />
            {message}
          </p>
        )}

        {error && (
          <p className="mt-4 text-sm text-red-400 flex items-center gap-2">
            <AlertTriangle size={16} />
            {error}
          </p>
        )}
      </section>

      {/* About */}
      <section className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <Info className="text-indigo-400" size={22} />
          <div>
            <h3 className="font-semibold">About RepoPulse</h3>
            <p className="text-xs text-gray-500">
              Repository intelligence platform
            </p>
          </div>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-gray-500">Application</span>
            <span className="font-medium">RepoPulse</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-gray-500">Version</span>
            <span>1.0.0</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-gray-500">Platform</span>
            <span>GitHub Analytics</span>
          </div>
          <div className="border-t border-white/10 pt-4">
            <p className="text-gray-500 text-xs leading-relaxed">
              RepoPulse helps developers understand repository activity,
              collaboration patterns and overall repository health through
              GitHub analytics.
            </p>
          </div>
        </div>
      </section>

      {/* Logout */}
      <section className="bg-[#12121c] border border-white/10 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold">Sign Out</h3>
            <p className="text-xs text-gray-500 mt-1">
              Sign out of your RepoPulse account.
            </p>
          </div>

          <button
            onClick={onLogout}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 text-sm transition"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </section>
    </div>
  );
}

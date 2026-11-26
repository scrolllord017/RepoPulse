
import { GoogleLogin } from "@react-oauth/google";
import { Activity, ShieldCheck, X } from "lucide-react";

export default function Login({
  onGoogleSuccess,
  error,
  onClose,
  mode,
  onModeChange,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-[420px] rounded-2xl border border-violet-500/20 bg-[#11111d] p-8 shadow-2xl shadow-purple-950/40">

        <button
          onClick={onClose}
          className="absolute right-5 top-5 text-gray-500 transition hover:text-white"
          aria-label="Close login"
        >
          <X size={20} />
        </button>

        <div className="mb-6 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10">
            <Activity size={30} className="text-violet-400" />
          </div>
        </div>

        <h2 className="text-center text-2xl font-bold text-white">
          Welcome to <span className="text-violet-400">RepoPulse</span>
        </h2>

        <p className="mt-2 text-center text-sm text-gray-400">
          Sign in to save your repository analytics and reports.
        </p>

        <div className="mt-7 flex rounded-xl border border-white/10 bg-[#090812] p-1">
          <button
            onClick={() => onModeChange("signin")}
            className={`flex-1 rounded-lg py-2 text-sm transition ${
              mode === "signin"
                ? "bg-violet-600 text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Sign In
          </button>

          <button
            onClick={() => onModeChange("signup")}
            className={`flex-1 rounded-lg py-2 text-sm transition ${
              mode === "signup"
                ? "bg-violet-600 text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Sign Up
          </button>
        </div>

        <div className="mt-6 rounded-xl bg-white p-2 transition hover:shadow-[0_0_25px_rgba(139,92,246,0.2)]">
          <GoogleLogin
            onSuccess={onGoogleSuccess}
            onError={() => {}}
            theme="outline"
            shape="rectangular"
            size="large"
            text="continue_with"
            width="100%"
          />
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-500">
          <ShieldCheck size={15} className="text-violet-400" />
          Secure authentication with Google
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full text-sm text-gray-500 transition hover:text-white"
        >
          Maybe later
        </button>
      </div>
    </div>
  );
}

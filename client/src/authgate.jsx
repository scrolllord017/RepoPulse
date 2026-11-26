
import { useEffect, useState } from "react";
import axios from "axios";
import Login from "./Login.jsx";
import App from "./App.jsx";

const API_URL = "http://localhost:5000";

export default function AuthGate() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [error, setError] = useState("");
  const [loginMode, setLoginMode] = useState("signin");

  // Check whether the user already has a valid session
  useEffect(() => {
    axios
      .get(`${API_URL}/api/auth/me`, {
        withCredentials: true,
      })
      .then((response) => {
        setUser(response.data.user || null);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setChecking(false);
      });
  }, []);

  // Show optional login popup after a short delay
  useEffect(() => {
    if (checking || user) return;

    const dismissed = sessionStorage.getItem(
      "repopulse-login-dismissed"
    );

    if (dismissed) return;

    const timeout = setTimeout(() => {
      setShowLogin(true);
    }, 1500);

    return () => clearTimeout(timeout);
  }, [checking, user]);

  // Handle Google login
  const handleGoogleSuccess = async (response) => {
    try {
      setError("");

      const result = await axios.post(
        `${API_URL}/api/auth/google`,
        {
          credential: response.credential,
        },
        {
          withCredentials: true,
        }
      );

      setUser(result.data.user);
      setShowLogin(false);

      sessionStorage.removeItem(
        "repopulse-login-dismissed"
      );
    } catch (err) {
      console.error(
        "Google login error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
          "Unable to sign in. Please try again."
      );
    }
  };

  // Close login popup
  const handleCloseLogin = () => {
    setShowLogin(false);

    sessionStorage.setItem(
      "repopulse-login-dismissed",
      "true"
    );
  };

  // Open login manually
  const openLogin = (mode = "signin") => {
    setLoginMode(mode);
    setError("");
    setShowLogin(true);
  };

  // Logout
  const handleLogout = async () => {
    try {
      await axios.post(
        `${API_URL}/api/auth/logout`,
        {},
        {
          withCredentials: true,
        }
      );

      setUser(null);

      sessionStorage.removeItem(
        "repopulse-login-dismissed"
      );
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  // Loading screen
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090812]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />

          <p className="text-sm text-gray-400">
            Loading RepoPulse...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <App
        user={user}
        onOpenLogin={openLogin}
        onLogout={handleLogout}
      />

      {showLogin && !user && (
        <Login
          onGoogleSuccess={handleGoogleSuccess}
          error={error}
          onClose={handleCloseLogin}
          mode={loginMode}
          onModeChange={setLoginMode}
        />
      )}
    </>
  );
}

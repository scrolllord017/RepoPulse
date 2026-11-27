import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AnimatePresence } from "framer-motion";

import AuthGate from "./AuthGate.jsx";
import SplashScreen from "./components/SplashScreen.jsx";
import "./style.css";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function AppEntry() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 3400);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence mode="wait">
      {showSplash ? (
        <SplashScreen key="splash" />
      ) : (
        <AuthGate key="app" />
      )}
    </AnimatePresence>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <GoogleOAuthProvider clientId={clientId}>
      <AppEntry />
    </GoogleOAuthProvider>
  </React.StrictMode>
);
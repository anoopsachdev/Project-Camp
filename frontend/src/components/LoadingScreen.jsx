import React, { useState, useEffect } from "react";
import { Folder, Loader2 } from "lucide-react";

export const LoadingScreen = ({ message = "Loading Project Camp..." }) => {
  const [showSlowNotice, setShowSlowNotice] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSlowNotice(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-gray-50 p-4">
      <div className="flex flex-col items-center max-w-sm text-center">
        {/* Brand Icon with Pulsing Effect */}
        <div className="relative mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm animate-pulse">
            <Folder className="w-8 h-8" />
          </div>
          <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-1 shadow-sm border border-gray-100">
            <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
          </div>
        </div>

        <h2 className="text-xl font-bold text-gray-900 mb-2">Project Camp</h2>
        <p className="text-sm font-medium text-gray-600 mb-4">{message}</p>

        {showSlowNotice && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-800 animate-fade-in shadow-xs text-left">
            <p className="font-semibold mb-1 flex items-center gap-1.5">
              <span>⚡</span> Waking up backend server
            </p>
            <p className="text-blue-700 leading-relaxed">
              Render free tier instances spin down after inactivity. Cold boots
              take ~30–60 seconds on first visit.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoadingScreen;

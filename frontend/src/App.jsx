import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { Toaster, toast } from "sonner";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";

// Lazy load pages
const LoginPage = React.lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = React.lazy(() => import("./pages/auth/RegisterPage"));
const ForgotPassword = React.lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = React.lazy(() => import("./pages/auth/ResetPassword"));
const EmailVerification = React.lazy(
  () => import("./pages/auth/EmailVerification"),
);
const Dashboard = React.lazy(() => import("./pages/Dashboard"));
const ProjectView = React.lazy(() => import("./pages/ProjectView"));
const UserSettings = React.lazy(() => import("./pages/UserSettings"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
  // queries whose component ignores isError would otherwise fail invisibly
  queryCache: new QueryCache({
    onError: (error) => {
      if (error.response?.status === 401) {
        return;
      }
      toast.error(
        error.response?.data?.message ||
          "Something went wrong while loading data",
      );
    },
  }),
});

const ProtectedRoute = () => {
  const { isAuthenticated, isLoading, isError, error } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center text-blue-600">
        Loading...
      </div>
    );
  }

  // a failing session lookup is not a logout, so don't silently bounce to login
  if (isError) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-2 text-center px-4">
        <p className="text-red-600">
          {error?.response?.data?.message ||
            "Unable to verify your session. Please try again."}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="text-blue-600 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

const PublicRoute = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center text-blue-600">
        Loading...
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster position="top-right" richColors />
      <AuthProvider>
        <Router>
          <React.Suspense fallback={<div className="p-4">Loading...</div>}>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* Auth Routes (accessible without login) */}
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route
                path="/reset-password/:resetToken"
                element={<ResetPassword />}
              />
              <Route
                path="/verify-email/:verificationToken"
                element={<EmailVerification />}
              />

              {/* Protected Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/project/:projectId" element={<ProjectView />} />
                  <Route path="/settings" element={<UserSettings />} />
                  {/* Add more protected routes here */}
                </Route>
              </Route>
            </Routes>
          </React.Suspense>
        </Router>
      </AuthProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;

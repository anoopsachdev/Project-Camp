import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Label } from "../../components/ui/Label";
import AuthLayout from "../../components/auth/AuthLayout";

import { toast } from "sonner";
import { getErrorMessage } from "../../lib/error";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login({ email, password });
      toast.success("Logged in successfully");
      // navigate("/"); unnecessary - PublicRoute will redirect when user state updates
    } catch (error) {
      console.error(error);
      toast.error(getErrorMessage(error, "Login failed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout title="Project Camp" subtitle="Sign in to your account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            data-testid="email-input"
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            data-testid="password-input"
          />
        </div>

        <Button
          type="submit"
          className="w-full"
          isLoading={isLoading}
          data-testid="login-submit"
        >
          Sign In
        </Button>
      </form>

      <div className="mt-4 text-center text-sm">
        <Link to="/forgot-password" className="text-blue-600 hover:underline">
          Forgot password?
        </Link>
      </div>

      <div className="mt-4 text-center text-sm">
        <span className="text-gray-500">Don't have an account? </span>
        <Link
          to="/register"
          className="text-blue-600 hover:underline font-medium"
          data-testid="register-link"
        >
          Sign up
        </Link>
      </div>
    </AuthLayout>
  );
};

export default LoginPage;

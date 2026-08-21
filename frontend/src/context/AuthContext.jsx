import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axios";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();
  const hasSavedSession = localStorage.getItem("isLoggedIn") === "true";

  const {
    data: user,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => {
      try {
        const res = await api.get("/auth/current-user");
        return res.data.data;
      } catch (err) {
        // If current-user check fails (e.g. cookie expired), clear session state
        localStorage.removeItem("isLoggedIn");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
        return null;
      }
    },
    enabled: hasSavedSession,
    retry: false,
    staleTime: Infinity,
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials) => {
      const res = await api.post("/auth/login", credentials);
      localStorage.setItem("isLoggedIn", "true");
      if (res.data?.data?.user) {
        localStorage.setItem("user", JSON.stringify(res.data.data.user));
      }
      return res;
    },
    onSuccess: async (res) => {
      if (res.data?.data?.user) {
        queryClient.setQueryData(["currentUser"], res.data.data.user);
      }
      await queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        await api.post("/auth/logout");
      } catch (_) {
        // Ignore network failure on logout
      } finally {
        localStorage.removeItem("isLoggedIn");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
      }
    },
    onSettled: () => {
      localStorage.removeItem("isLoggedIn");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      queryClient.setQueryData(["currentUser"], null);
      queryClient.removeQueries({ queryKey: ["currentUser"] });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: hasSavedSession && isLoading,
        isAuthenticated: !!user,
        login: loginMutation.mutateAsync,
        logout: logoutMutation.mutateAsync,
        register: (data) => api.post("/auth/register", data),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

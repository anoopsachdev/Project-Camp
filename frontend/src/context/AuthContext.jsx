import React, { createContext, useContext } from "react";
import api from "../api/axios";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();

  const {
    data: user,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => {
      try {
        const res = await api.get("/auth/current-user");
        return res.data.data;
      } catch (err) {
        // only a rejected session means "no user"; anything else (server or
        // network failure) must surface instead of looking like a logout
        if ([401, 403].includes(err.response?.status)) {
          return null;
        }
        throw err;
      }
    },
    retry: false,
    staleTime: Infinity,
  });

  const loginMutation = useMutation({
    mutationFn: (credentials) => api.post("/auth/login", credentials),
    onSuccess: async () => {
      await queryClient.invalidateQueries(["currentUser"]);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => {
      queryClient.setQueryData(["currentUser"], null);
    },
    onError: (err) => {
      toast.error(
        err.response?.data?.message ||
          "Failed to log out. Please check your connection and try again.",
      );
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isError,
        error,
        isAuthenticated: !!user,
        login: loginMutation.mutateAsync,
        logout: logoutMutation.mutateAsync,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

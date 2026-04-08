import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export type SubscriptionPlan = "free" | "trial" | "active" | "blocked";

export interface SubscriptionStatus {
  plan: SubscriptionPlan;
  canGenerate: boolean;
  generationsUsed: number;
  trialEndsAt: string | null;
  trialDaysLeft: number | null;
  subscriptionStatus: string;
  razorpaySubscriptionId: string | null;
}

async function fetchWithAuth(url: string, token: string, options?: RequestInit) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(err.error || "Request failed");
  }
  return res.json();
}

export function useSubscriptionStatus() {
  const { getToken } = useAuth();

  return useQuery<SubscriptionStatus>({
    queryKey: ["subscription-status"],
    queryFn: async () => {
      const token = await getToken();
      return fetchWithAuth(`${BASE}/api/subscription/status`, token!);
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateSubscription() {
  const { getToken } = useAuth();
  return useMutation({
    mutationFn: async () => {
      const token = await getToken();
      return fetchWithAuth(`${BASE}/api/subscription/create`, token!, { method: "POST" });
    },
  });
}

export function useVerifySubscription() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      razorpay_payment_id: string;
      razorpay_subscription_id: string;
      razorpay_signature: string;
    }) => {
      const token = await getToken();
      return fetchWithAuth(`${BASE}/api/subscription/verify`, token!, {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscription-status"] });
    },
  });
}

export function useCancelSubscription() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const token = await getToken();
      return fetchWithAuth(`${BASE}/api/subscription/cancel`, token!, { method: "POST" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscription-status"] });
    },
  });
}

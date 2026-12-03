import { useCallback, useEffect, useState } from "react";
import { fetchUserSasRank, loadDerivedSasSummary } from "@/lib/sasService";
import type { SasRankInfo, SasSummary } from "@/lib/sasTypes";

interface DerivedSasState {
  summary: SasSummary | null;
  rankInfo: SasRankInfo | null;
  loading: boolean;
  error: boolean;
}

const GUEST_STATE: DerivedSasState = { summary: null, rankInfo: null, loading: false, error: false };

export function useDerivedSas(userId: string | null | undefined, referralCode?: string | null) {
  const [state, setState] = useState<DerivedSasState>({
    summary: null,
    rankInfo: null,
    loading: Boolean(userId),
    error: false,
  });

  const reload = useCallback(async () => {
    if (!userId) {
      setState(GUEST_STATE);
      return;
    }
    setState({ summary: null, rankInfo: null, loading: true, error: false });
    try {
      const summary = referralCode
        ? await loadDerivedSasSummary(userId, new Date(), referralCode)
        : await loadDerivedSasSummary(userId);
      const rankInfo = typeof fetchUserSasRank === "function"
        ? await fetchUserSasRank(summary.points, userId).catch(() => null)
        : null;
      setState({ summary, rankInfo, loading: false, error: false });
    } catch {
      console.error("Failed to derive SAS from activity records");
      setState({ summary: null, rankInfo: null, loading: false, error: true });
    }
  }, [userId, referralCode]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}

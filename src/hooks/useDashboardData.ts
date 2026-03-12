import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kategorien, Notizen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [notizen, setNotizen] = useState<Notizen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kategorienData, notizenData] = await Promise.all([
        LivingAppsService.getKategorien(),
        LivingAppsService.getNotizen(),
      ]);
      setKategorien(kategorienData);
      setNotizen(notizenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const kategorienMap = useMemo(() => {
    const m = new Map<string, Kategorien>();
    kategorien.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kategorien]);

  return { kategorien, setKategorien, notizen, setNotizen, loading, error, fetchAll, kategorienMap };
}
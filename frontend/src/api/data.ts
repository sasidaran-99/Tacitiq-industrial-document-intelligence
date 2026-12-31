import { useEffect, useState, useCallback } from 'react';
import { getApiUrl } from './config';
export type Asset = {
  id: string;
  tagNumber: string;
  assetType: string;
  criticality: string;
  healthScore: number;
  plantArea: string;
  oemModel: string;
  installationDate: string;
};
export type Doc = {
  id: string;
  title: string;
  docType: string;
  embeddingStatus: string;
  relatedAssets: string[];
  processedAt: string;
  chunkCount: number;
  version: number;
  extractedTags: string;
  extractedFailureModes: string;
  extractedProcedures: string;
  extractedSafetyReferences: string;
  extractedWorkOrders: string;
  extractedFindings: string;
};
export type Incident = {
  id: string;
  assetId: string;
  incidentType: string;
  severity: string;
  rootCause: string;
  closedAt: string;
  occurredAt: string;
};
export type Risk = {
  engineerId: string;
  email: string;
  monthsToRetirement: number;
  yearsExperience: number;
  expertiseAreas: string[];
  compositeRiskScore: number;
  priorityRating: string;
};
export const pct = (v: unknown) =>
  v == null || v === '' || !Number.isFinite(Number(v))
    ? '—'
    : new Intl.NumberFormat('en', {
        style: 'percent',
        maximumFractionDigits: 1,
      }).format(Number(v));
export const date = (s: string) => (s ? new Date(s).toLocaleString() : '—');
export function target() {
  try {
    return decodeURIComponent(
      location.hash.split('?')[0].split('/').slice(1).join('/'),
    );
  } catch {
    return '';
  }
}
export const link = (page: string, id = '') =>
  '#' + page + (id ? '/' + encodeURIComponent(id) : '');
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(getApiUrl('/api/' + path), {
    ...init,
    headers: {
      Authorization: 'Bearer ' + localStorage.tacitiq_token,
      ...init.headers,
    },
  });
  if (!res.ok) throw Error('Request failed (' + res.status + ')');
  if (res.status === 204 || res.headers.get('content-length') === '0')
    return undefined as T;
  return res.json();
}
export function useData<T>(path: string, interval = 0) {
  const [version, bump] = useState(0);
  const [state, set] = useState<{ path: string; data?: T; error?: string }>({
    path: '',
  });
  useEffect(() => {
    if (!path) return;
    const c = new AbortController();
    let timer: number;
    async function load() {
      try {
        const data = await api<T>(path, {
          signal: AbortSignal.any([c.signal, AbortSignal.timeout(15000)]),
        });
        if (!c.signal.aborted) set({ path, data });
      } catch {
        if (!c.signal.aborted)
          set({ path, error: 'Data unavailable. Check the API and retry.' });
      } finally {
        if (interval && !c.signal.aborted)
          timer = window.setTimeout(load, interval);
      }
    }
    load();
    return () => {
      c.abort();
      clearTimeout(timer);
    };
  }, [path, interval, version]);
  return {
    ...(state.path === path ? state : {}),
    refresh: useCallback(() => bump((v) => v + 1), []),
  };
}

export type Reading = {
  id: string;
  source: string;
  sourceId: string;
  timestamp: string;
  values: Record<string, number>;
  units: Record<string, string>;
};
export type Condition = {
  latest: Reading | null;
  status: string;
  score: number | null;
  reasons: string[];
  thresholds: Record<string, { component?: string }>;
  alerts: {
    id: string;
    metric: string;
    severity: string;
    acknowledged_by?: string;
    description: string;
  }[];
};
export function useCondition(id?: string) {
  const result = useData<Condition>(
    id ? 'assets/' + id + '/condition' : '',
    4000,
  );
  if (
    result.data &&
    (!Array.isArray(result.data.alerts) ||
      !Array.isArray(result.data.reasons) ||
      !result.data.thresholds)
  )
    return {
      ...result,
      data: undefined,
      error: 'Condition response unavailable',
    };
  return result;
}

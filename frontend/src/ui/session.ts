import { createContext, useState } from 'react';
export type Message = { q: string; answer?: string; error?: boolean };
export function useWorkspaceSession() {
  const [messages, set] = useState<Message[]>([]),
    [id, identify] = useState(() => crypto.randomUUID()),
    [equipment, select] = useState(''),
    [stream, report] = useState('Not monitored outside Event Console');
  return { messages, set, id, identify, equipment, select, stream, report };
}
export const Session = createContext<ReturnType<
  typeof useWorkspaceSession
> | null>(null);

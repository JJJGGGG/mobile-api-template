// Stubs the network at its edge, and renders inside the app's data providers.
import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ApiClientProvider } from '@/hooks/api-client';
import { createQueryClient } from '@/hooks/QueryProvider';

type Reply = { status: number; body: unknown };

export function stubApi(replies: Record<string, Reply>) {
  const fetchStub = jest.fn(async (url: string) => {
    const reply = replies[url.replace('http://api.test', '')];
    if (!reply) throw new TypeError('Network request failed');
    return { ok: reply.status < 300, status: reply.status, json: async () => reply.body };
  });
  global.fetch = fetchStub as unknown as typeof fetch;
  return fetchStub;
}

// The app's defaults, without the cache timer that would keep Jest waiting after the last test.
function createTestClient() {
  const client = createQueryClient();
  const { queries } = client.getDefaultOptions();
  client.setDefaultOptions({ queries: { ...queries, gcTime: Infinity } });
  return client;
}

export function WithApi({ children }: { children: ReactNode }) {
  const [client] = useState(createTestClient);
  return (
    <QueryClientProvider client={client}>
      <ApiClientProvider baseUrl="http://api.test">{children}</ApiClientProvider>
    </QueryClientProvider>
  );
}

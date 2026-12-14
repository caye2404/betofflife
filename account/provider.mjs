import { createClient } from '@supabase/supabase-js';

export function provider({ project, publishable, secret, transport = fetch }) {
  if (
    !/^[a-z0-9]{20}$/.test(project) ||
    !publishable?.startsWith('sb_publishable_') ||
    !secret?.startsWith('sb_secret_')
  )
    throw Error('Invalid provider configuration');
  const url = 'https://' + project + '.supabase.co';
  // Each SDK instance owns one isolated, ephemeral session and PKCE verifier.
  function client(key) {
    const memory = new Map();
    return createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: true,
        flowType: 'pkce',
        storage: {
          getItem: (k) => memory.get(k) ?? null,
          setItem: (k, v) => memory.set(k, v),
          removeItem: (k) => memory.delete(k),
        },
      },
      global: {
        fetch: async (input, init) => {
          if (new URL(input).origin !== url) throw Error('Unexpected provider');
          try {
            return await transport(input, {
              ...init,
              redirect: 'error',
              signal: AbortSignal.timeout(10000),
            });
          } catch {
            return Response.json({ message: 'Unavailable' }, { status: 503 });
          }
        },
      },
    });
  }
  return {
    url,
    create: () => client(publishable),
    deleteVerified: (id) => client(secret).auth.admin.deleteUser(id, false),
  };
}

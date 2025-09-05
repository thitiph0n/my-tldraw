import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import { getDb } from './db';

let cachedDb: DrizzleD1Database | undefined;

export function getDbFromContext(): DrizzleD1Database {
  if (cachedDb) return cachedDb;
  const { env } = getCloudflareContext();
  if (!env?.DB) {
    throw new Error('D1 binding DB not available in Cloudflare context.');
  }
  cachedDb = getDb(env.DB);
  return cachedDb;
}

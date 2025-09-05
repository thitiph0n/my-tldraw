import {
  getRequestContext,
  handleRequest,
} from '@cloudflare/next-on-pages';
import { getDb } from '@/lib/db';

export const onRequest: PagesFunction<{ DB: D1Database }> = async (
  context
) => {
  // Augment the request context with the database instance
  const requestContext = getRequestContext();
  requestContext.set('db', getDb(context.env.DB));

  return handleRequest(context);
};

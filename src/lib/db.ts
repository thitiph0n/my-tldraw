import { drizzle, DrizzleD1Database } from 'drizzle-orm/d1'
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'

// Re-export all schema definitions
export * from './db-schema'

// This function now takes the D1 binding as an argument
export function getDb(d1: D1Database): DrizzleD1Database {
  return drizzle(d1);
}

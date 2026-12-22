import { cache } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { connection } from 'next/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';
import { products as previewProducts } from './catalog.mjs';
import { readPublishedProducts } from './catalog-repository.mjs';

let pool;

export function getCatalogDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;

  if (!pool) {
    const url = new URL(connectionString);
    const isSupabase = url.hostname.endsWith('.pooler.supabase.com') || url.hostname.endsWith('.supabase.co');
    let ssl;
    if (isSupabase) {
      // node-postgres prioritizes SSL options in the URI over the explicit TLS config.
      for (const option of ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat']) {
        url.searchParams.delete(option);
      }
      ssl = {
        ca: readFileSync(join(process.cwd(), 'database/certs/supabase-root-2021.crt'), 'utf8'),
        rejectUnauthorized: true,
      };
    }

    pool = new pg.Pool({
      connectionString: url.toString(),
      ssl,
      max: 5,
      // A slow home connection can take several seconds to reach the database, so local development waits longer.
      // The live site keeps a short wait and shows its unavailable page instead of hanging.
      connectionTimeoutMillis: process.env.NODE_ENV === 'development' ? 15000 : 5000,
      statement_timeout: 5000,
    });
    pool.on('error', (error) => {
      console.error('Catalog database connection closed unexpectedly', error.code ?? '');
    });
  }
  return pool;
}

// A short reason for logs. Connection timeouts from pg have no code, only a message.
export function describeDatabaseError(error) {
  if (error?.code) return error.code;
  return /timeout/i.test(error?.message ?? '') ? 'connection timed out' : 'unknown error';
}

export const getCatalog = cache(async () => {
  await connection();
  const database = getCatalogDatabase();
  if (!database) return { products: previewProducts, preview: true };
  return { products: await readPublishedProducts(database), preview: false };
});

// For pages that are still useful without products when the database cannot be reached.
export const getCatalogOrEmpty = cache(async () => {
  try {
    return await getCatalog();
  } catch (error) {
    unstable_rethrow(error);
    console.error('Storefront inventory could not be loaded', describeDatabaseError(error));
    return { products: [], preview: false };
  }
});

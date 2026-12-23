import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';
import { PLANNER_DATABASE_URL } from '$app/env/private';

// Node gives up on an address after 250 ms, and Kenya to Frankfurt takes about that long.
setDefaultAutoSelectFamilyAttemptTimeout(3000);

export const pool = new Pool({ connectionString: PLANNER_DATABASE_URL, max: 5, idleTimeoutMillis: 5000 });

// Without a listener, a connection the database closes while idle would stop the server.
pool.on('error', (error) => console.error('Idle database connection lost:', error.message));

// Closes idle connections before Vercel puts the function to sleep.
attachDatabasePool(pool);

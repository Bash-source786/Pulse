import { Pool } from "pg";
declare global { var pulsePool: Pool | undefined; }
export function getPool(): Pool {
 const connectionString = process.env.PULSE_DATABASE_URL;
 if (!connectionString) throw new Error("PULSE_DATABASE_URL is not configured.");
 if (!global.pulsePool) global.pulsePool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 5000, ssl: process.env.PULSE_DATABASE_SSL === "disable" ? false : { rejectUnauthorized: true } });
 return global.pulsePool;
}

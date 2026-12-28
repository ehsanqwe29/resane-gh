// Applies the SQL migrations in ./drizzle. Safe to run repeatedly and from several replicas.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

async function connect() {
  for (let attempt = 1; ; attempt++) {
    const client = new pg.Client({ connectionString: url });
    try {
      await client.connect();
      return client;
    } catch (err) {
      if (attempt >= 30) throw err;
      console.log(`database not ready (attempt ${attempt})`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

const client = await connect();
try {
  await client.query("select pg_advisory_lock(727000)");
  await migrate(drizzle(client), { migrationsFolder: new URL("../drizzle", import.meta.url).pathname });
  console.log("migrations applied");
} finally {
  await client.end();
}

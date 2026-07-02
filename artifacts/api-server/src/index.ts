import app from "./app";
import { logger } from "./lib/logger";
import { startKickBot } from "./bot/kick-bot";
import { pool } from "@workspace/db";

async function runStartupMigrations() {
  const client = await pool.connect();
  try {
    // Ensure session table exists (connect-pg-simple can't read its .sql file from the esbuild bundle)
    await client.query(`
      CREATE TABLE IF NOT EXISTS "session" (
        "sid" varchar NOT NULL COLLATE "default",
        "sess" json NOT NULL,
        "expire" timestamp(6) NOT NULL,
        CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE
      ) WITH (OIDS=FALSE);
      CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
    `);
    logger.info("Startup migration: session table ensured");

    await client.query(`
      ALTER TABLE shop_items DROP CONSTRAINT IF EXISTS shop_items_type_check;
    `);
    logger.info("Startup migration: shop_items_type_check constraint updated");
  } catch (err) {
    logger.error({ err }, "Startup migration failed");
  } finally {
    client.release();
  }
}

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

runStartupMigrations().then(() => {
  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");
    startKickBot();
  });
});

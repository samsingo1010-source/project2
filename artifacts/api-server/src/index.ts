import app from "./app";
import { logger } from "./lib/logger";
import { startKickBot } from "./bot/kick-bot";
import { pool } from "@workspace/db";

async function runStartupMigrations() {
  const client = await pool.connect();
  try {
    await client.query(`
      ALTER TABLE shop_items DROP CONSTRAINT IF EXISTS shop_items_type_check;
      ALTER TABLE shop_items ADD CONSTRAINT shop_items_type_check
        CHECK (type IN ('money_tip', 'slot_call', 'bj_hand', 'keno_call'));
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

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const MIGRATIONS_DIR = path.join(ROOT_DIR, "supabase", "migrations");
const SEED_FILE = path.join(ROOT_DIR, "supabase", "seed.sql");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function loadEnv() {
  // Match Next.js precedence: process.env > .env.local > .env
  loadEnvFile(path.join(ROOT_DIR, ".env.local"));
  loadEnvFile(path.join(ROOT_DIR, ".env"));
}

function buildClient() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.error(
      [
        "ERROR: DATABASE_URL is not set in .env or .env.local.",
        "",
        "To run migrations from the CLI, copy your Postgres connection URI from:",
        "  Supabase Dashboard -> Connect -> Session pooler (or Direct connection)",
        "and add it to .env / .env.local as:",
        "  DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres",
      ].join("\n"),
    );
    process.exit(1);
  }

  const isLocal =
    databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");

  return new pg.Client({
    connectionString: databaseUrl,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
}

async function runMigrations(client) {
  await client.query(`
    create table if not exists public._storagelead_migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    );
  `);

  const appliedRes = await client.query(
    "select filename from public._storagelead_migrations order by filename asc",
  );
  const applied = new Set(appliedRes.rows.map((row) => row.filename));

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  if (files.length === 0) {
    console.log("No SQL migration files found in supabase/migrations/.");
    return;
  }

  let newlyApplied = 0;
  for (const filename of files) {
    if (applied.has(filename)) {
      console.log(`  [skip] ${filename} (already applied)`);
      continue;
    }

    const fullPath = path.join(MIGRATIONS_DIR, filename);
    const sql = fs.readFileSync(fullPath, "utf8");

    console.log(`  [run]  ${filename}`);
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query(
        "insert into public._storagelead_migrations (filename) values ($1)",
        [filename],
      );
      await client.query("commit");
      newlyApplied += 1;
      console.log(`  [ok]   ${filename}`);
    } catch (error) {
      await client.query("rollback");
      console.error(`  [fail] ${filename}`);
      throw error;
    }
  }

  console.log(
    newlyApplied === 0
      ? "Migrations up to date."
      : `Applied ${newlyApplied} migration(s) successfully.`,
  );
}

async function runSeed(client) {
  if (!fs.existsSync(SEED_FILE)) {
    console.log("No supabase/seed.sql file found.");
    return;
  }
  const sql = fs.readFileSync(SEED_FILE, "utf8");
  console.log("  [run]  supabase/seed.sql");
  await client.query("begin");
  try {
    await client.query(sql);
    await client.query("commit");
    console.log("  [ok]   Synthetic seed data applied (idempotent).");
  } catch (error) {
    await client.query("rollback");
    console.error("  [fail] supabase/seed.sql");
    throw error;
  }
}

async function main() {
  const command = process.argv[2] ?? "setup";
  if (!["migrate", "seed", "setup"].includes(command)) {
    console.error("Usage: node scripts/db.mjs [migrate | seed | setup]");
    process.exit(1);
  }

  loadEnv();
  const client = buildClient();

  try {
    await client.connect();
    if (command === "migrate" || command === "setup") {
      console.log("Running Supabase PostgreSQL migrations in order...");
      await runMigrations(client);
    }
    if (command === "seed" || command === "setup") {
      console.log("Running synthetic seed...");
      await runSeed(client);
    }
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch((error) => {
  console.error(
    "Database command failed:",
    error instanceof Error ? error.message : String(error),
  );
  process.exit(1);
});

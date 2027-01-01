/**
 * Applies every `*.sql` file in `supabase/migrations/` in lexical order with psql, each in its
 * own transaction. The files are written to be safe to run again.
 *
 * Needs DATABASE_URL in .env.local (Supabase Dashboard → Connect). Prefer the Session pooler URI:
 * direct `db.*` hosts are often IPv6 only.
 *
 * Shows the target and asks before changing anything. Pass `--yes` to skip the question.
 */
"use strict";

const path = require("node:path");
const fs = require("node:fs");
const readline = require("node:readline/promises");
const { spawnSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const migrationsDir = path.join(root, "supabase", "migrations");

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

/** Existing environment variables win over .env.local, which wins over .env. */
function loadEnvFiles() {
  for (const name of [".env.local", ".env"]) {
    const file = path.join(root, name);
    if (fs.existsSync(file)) process.loadEnvFile(file);
  }
}

/** Credentials go through the environment: command line arguments are visible in `ps`. */
function toPsqlEnv(databaseUrl) {
  let url;
  try {
    url = new URL(databaseUrl);
  } catch {
    fail("DATABASE_URL is not a valid URI. URL-encode special characters in the password.");
  }
  return {
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: url.pathname.slice(1) || "postgres",
    PGSSLMODE: url.searchParams.get("sslmode") || "prefer",
  };
}

async function confirmTarget(target, files) {
  console.info(`Target: ${target.PGUSER} @ ${target.PGHOST}:${target.PGPORT}/${target.PGDATABASE}`);
  console.info(`Files:\n${files.map((file) => `  ${file}`).join("\n")}`);
  if (process.argv.includes("--yes")) return;
  if (!process.stdin.isTTY) fail("Not a terminal. Pass --yes to apply without the question.");
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question("Apply these files to this database? [y/N] ");
  prompt.close();
  if (answer.trim().toLowerCase() !== "y") fail("Nothing was applied.");
}

async function main() {
  loadEnvFiles();
  const databaseUrl = (process.env.DATABASE_URL || "").trim();
  if (!databaseUrl) {
    fail(
      "Missing DATABASE_URL in .env.local. Copy the Session pooler URI from Supabase → Connect.\n" +
        "The publishable key cannot run DDL.",
    );
  }
  if (spawnSync("psql", ["--version"]).status !== 0) {
    fail(
      "psql was not found on PATH. Install it (macOS: brew install libpq && brew link --force libpq)\n" +
        "or paste each file into the Supabase SQL Editor.",
    );
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  const target = toPsqlEnv(databaseUrl);
  await confirmTarget(target, files);

  for (const file of files) {
    console.info(`Applying ${file}`);
    const args = ["-X", "-v", "ON_ERROR_STOP=1", "--single-transaction"];
    const result = spawnSync("psql", [...args, "-f", path.join(migrationsDir, file)], {
      stdio: "inherit",
      env: { ...process.env, ...target },
    });
    if (result.status !== 0) {
      fail(
        `${file} failed and was rolled back. Files listed before it were applied.\n` +
          'For "no route to host" or DNS errors, use the Session pooler URI.',
      );
    }
  }
  console.info(`Applied ${files.length} files.`);
}

main();

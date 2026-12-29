import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "@/lib/crypto";
import { getPool } from "@/lib/db";

declare global {
  // eslint-disable-next-line no-var
  var __ecePortfolioInitPromise: Promise<void> | undefined;
}

async function runBootstrap(): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    // Advisory lock ensures concurrent Next.js workers don't collide on DDL/seed.
    await client.query("SELECT pg_advisory_lock(88421001)");

    const schemaPath = path.join(process.cwd(), "db", "schema.sql");
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Missing schema file at ${schemaPath}`);
    }
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    await client.query(schemaSql);

    // Idempotent upgrades for existing databases deployed before migration 002.
    const migrationPath = path.join(
      process.cwd(),
      "db",
      "migrations",
      "002_enhancements.sql",
    );
    if (fs.existsSync(migrationPath)) {
      const migrationSql = fs.readFileSync(migrationPath, "utf8");
      await client.query(migrationSql);
    }

    const adminUsername = (process.env.ADMIN_USERNAME || "Mayaandi").trim();
    const adminPassword = process.env.ADMIN_PASSWORD || "Mayaandi@2010";

    const existing = await client.query(
      "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
      [adminUsername],
    );

    if (existing.rowCount === 0) {
      const passwordHash = hashPassword(adminPassword);
      await client.query(
        "INSERT INTO users (username, password_hash, role) VALUES ($1, $2, 'admin')",
        [adminUsername, passwordHash],
      );
    }

    // Seed draft-only site_profile row if absent (strictly unpublished until Admin publishes)
    await client.query(
      `INSERT INTO site_profile (
        id, full_name, headline, department, college, status_label,
        graduation_year, bio, location, email, phone,
        github_username, linkedin_url, linkedin_status, linkedin_headline,
        is_published, has_unpublished_changes, published_snapshot
      ) VALUES (
        1, $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14,
        FALSE, TRUE, NULL
      ) ON CONFLICT (id) DO NOTHING`,
      [
        "S. Mayandi Karthik Rajan",
        "Embedded Systems, Signal Processing & Digital Electronics",
        "Electronics and Communication Engineering",
        "Lakshmi Ammal Polytechnic College, Kovilpatti",
        "Diploma ECE Student",
        "2026",
        "Passionate Diploma ECE student focused on microcontrollers, PCB design, embedded C, communication systems, and practical electronics prototyping. Update this draft and click Publish to go live.",
        "Tamil Nadu, India",
        "",
        "",
        process.env.GITHUB_USERNAME || "",
        process.env.LINKEDIN_PROFILE_URL || "",
        "Open to Internships & Entry-Level ECE Roles",
        "Diploma Student · Electronics & Communication Engineering",
      ],
    );

    // Seed draft-only site_settings row if absent (theme, dual logos, background, 3D controls)
    await client.query(
      `INSERT INTO site_settings (
        id, is_published, has_unpublished_changes, published_snapshot
      ) VALUES (1, FALSE, TRUE, NULL)
      ON CONFLICT (id) DO NOTHING`,
    );
  } finally {
    await client.query("SELECT pg_advisory_unlock(88421001)").catch(() => {});
    client.release();
  }
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!globalThis.__ecePortfolioInitPromise) {
    globalThis.__ecePortfolioInitPromise = runBootstrap().catch((err) => {
      globalThis.__ecePortfolioInitPromise = undefined;
      throw err;
    });
  }
  return globalThis.__ecePortfolioInitPromise;
}

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

async function applySqlFile(client, relPath) {
  const fullPath = path.join(process.cwd(), relPath);
  if (fs.existsSync(fullPath)) {
    const sql = fs.readFileSync(fullPath, "utf8");
    await client.query(sql);
    return true;
  }
  return false;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("ERROR: DATABASE_URL environment variable is required.");
    process.exit(1);
  }

  const useSsl = process.env.DATABASE_SSL === "true";
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  });

  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(88421001)");

    await applySqlFile(client, "db/schema.sql");
    await applySqlFile(client, "db/migrations/002_enhancements.sql");
    console.log("Schema and idempotent migrations applied cleanly.");

    const adminUsername = (process.env.ADMIN_USERNAME || "Mayaandi").trim();
    const adminPassword = process.env.ADMIN_PASSWORD || "Mayaandi@2010";

    const existingUser = await client.query(
      "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
      [adminUsername],
    );

    if (existingUser.rowCount === 0) {
      const passwordHash = hashPassword(adminPassword);
      await client.query(
        "INSERT INTO users (username, password_hash, role) VALUES ($1, $2, 'admin')",
        [adminUsername, passwordHash],
      );
      console.log(`Seeded initial admin user: ${adminUsername}`);
      if (!process.env.ADMIN_PASSWORD) {
        console.warn(
          "SECURITY WARNING: Using default ADMIN_PASSWORD. Change it in Admin -> Settings or set ADMIN_PASSWORD in .env.",
        );
      }
    } else {
      console.log(`Admin user "${adminUsername}" already exists (password left unchanged).`);
    }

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

    await client.query(
      `INSERT INTO site_settings (
        id, is_published, has_unpublished_changes, published_snapshot
      ) VALUES (1, FALSE, TRUE, NULL)
      ON CONFLICT (id) DO NOTHING`,
    );

    console.log("Draft site_profile and site_settings verified (remain private until published).");
  } finally {
    await client.query("SELECT pg_advisory_unlock(88421001)").catch(() => {});
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Database initialization failed:", err);
  process.exit(1);
});

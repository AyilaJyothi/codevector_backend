const { Pool } = require("pg");
require("dotenv").config();

function getDbConfig() {
  if (process.env.DATABASE_URL) {
    if (
      process.env.DATABASE_URL.includes("xxxxx") ||
      process.env.DATABASE_URL.includes("YOUR_PASSWORD")
    ) {
      throw new Error(
        "DATABASE_URL still contains placeholder text. Set the real Supabase URI in Render Environment."
      );
    }

    return {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    };
  }

  const { DB_HOST, DB_USER, DB_PASSWORD } = process.env;

  if (!DB_HOST || !DB_USER || !DB_PASSWORD) {
    throw new Error(
      "Database not configured. Set DATABASE_URL (recommended) or DB_HOST, DB_USER, DB_PASSWORD in Render Environment."
    );
  }

  if (DB_USER.includes("xxxxx") || DB_PASSWORD.includes("your_password")) {
    throw new Error(
      "Database credentials still contain placeholder text. Use real values from Supabase."
    );
  }

  return {
    host: DB_HOST,
    port: parseInt(process.env.DB_PORT || "5432", 10),
    database: process.env.DB_NAME || "postgres",
    user: DB_USER,
    password: DB_PASSWORD,
    ssl:
      process.env.DB_SSL === "false"
        ? false
        : { rejectUnauthorized: false },
  };
}

const pool = new Pool(getDbConfig());

module.exports = pool;

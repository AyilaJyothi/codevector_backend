const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: "aws-1-ap-northeast-1.pooler.supabase.com",
  port: 6543,
  database: "postgres",
  user: "postgres.pgadouwaboenopaywxhu",
  password: "Sarayu%401310%401310",
  ssl: {
    rejectUnauthorized: false,
  },
});

module.exports = pool;
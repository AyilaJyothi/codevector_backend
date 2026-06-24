const pool = require("../db/db");

async function test() {
  const cols = await pool.query(`
    SELECT column_name FROM information_schema.columns
    WHERE table_name = 'products'
  `);
  console.log("columns:", cols.rows.map((r) => r.column_name));

  const count = await pool.query("SELECT COUNT(*)::int AS c FROM products");
  console.log("count:", count.rows[0].c);

  const page1 = await pool.query(
    "SELECT id, updated_at FROM products ORDER BY updated_at DESC, id DESC LIMIT 20"
  );
  console.log("page1 count:", page1.rows.length);
  if (!page1.rows.length) {
    process.exit(0);
  }

  const last = page1.rows[page1.rows.length - 1];
  console.log("page1 last:", last);

  const page2 = await pool.query(
    `SELECT id, updated_at FROM products
     WHERE (updated_at, id) < ($1::timestamptz, $2)
     ORDER BY updated_at DESC, id DESC
     LIMIT 20`,
    [last.updated_at, last.id]
  );
  console.log("page2 count:", page2.rows.length);
  console.log("page2 first:", page2.rows[0]);

  const overlap = page1.rows.filter((a) =>
    page2.rows.some((b) => b.id === a.id)
  );
  console.log("overlap:", overlap.length);
}

test()
  .catch((e) => console.error("ERR", e))
  .finally(() => process.exit(0));

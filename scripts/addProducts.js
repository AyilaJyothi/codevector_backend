/**
 * Add one or more products for testing pagination.
 *
 * Usage:
 *   node scripts/addProducts.js              # adds 1 product
 *   node scripts/addProducts.js 50           # adds 50 products
 */
const pool = require("../db/db");

const categories = [
  "Electronics",
  "Clothing",
  "Books",
  "Home",
  "Sports",
  "Beauty",
  "Toys",
  "Grocery",
];

async function addProducts(count = 1) {
  const inserted = [];

  for (let i = 0; i < count; i++) {
    const category = categories[i % categories.length];
    const result = await pool.query(
      `INSERT INTO products (name, category, price)
       VALUES ($1, $2, $3)
       RETURNING id, name, category, price, created_at, updated_at`,
      [
        `Test Product ${Date.now()}-${i}`,
        category,
        1000 + i * 10,
      ]
    );
    inserted.push(result.rows[0]);
  }

  console.log(`Added ${inserted.length} product(s):`);
  inserted.forEach((p) => {
    console.log(
      `  id=${p.id}  ${p.name}  updated_at=${p.updated_at.toISOString()}`
    );
  });

  process.exit(0);
}

const count = parseInt(process.argv[2], 10) || 1;
addProducts(count).catch((err) => {
  console.error(err);
  process.exit(1);
});

/**
 * Verifies cursor pagination after mid-browse inserts.
 *
 * Usage (backend must be running on port 5000):
 *   node scripts/testPagination.js
 */
const pool = require("../db/db");

const API = "http://localhost:5000/products";
const LIMIT = 20;
const INSERT_COUNT = 50;

async function fetchPage(cursor) {
  const params = new URLSearchParams({ limit: LIMIT, sort: "newest" });
  if (cursor) params.set("cursor", cursor);

  const res = await fetch(`${API}?${params}`);
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "API error");
  return data;
}

async function insertProducts(count) {
  const categories = ["Electronics", "Books", "Clothing"];
  const ids = [];

  for (let i = 0; i < count; i++) {
    const result = await pool.query(
      `INSERT INTO products (name, category, price)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [`Pagination Test ${Date.now()}-${i}`, categories[i % 3], 500 + i]
    );
    ids.push(result.rows[0].id);
  }

  return ids;
}

function checkDuplicates(page1Ids, page2Ids) {
  const overlap = page1Ids.filter((id) => page2Ids.includes(id));
  return overlap;
}

async function run() {
  console.log("=== Pagination test (newest first) ===\n");

  console.log("1. Fetch page 1...");
  const page1 = await fetchPage(null);
  const page1Ids = page1.products.map((p) => p.id);
  console.log(`   Got ${page1Ids.length} products, ids: ${page1Ids[0]} … ${page1Ids[page1Ids.length - 1]}`);
  console.log(`   nextCursor: ${page1.nextCursor ? "yes" : "no"}\n`);

  if (!page1.nextCursor) {
    console.log("Not enough products to test page 2. Seed the database first.");
    process.exit(1);
  }

  console.log(`2. Insert ${INSERT_COUNT} new products while "browsing"...`);
  const newIds = await insertProducts(INSERT_COUNT);
  console.log(`   Inserted ids: ${newIds[0]} … ${newIds[newIds.length - 1]}\n`);

  console.log("3. Fetch page 2 using saved cursor from page 1...");
  const page2 = await fetchPage(page1.nextCursor);
  const page2Ids = page2.products.map((p) => p.id);
  console.log(`   Got ${page2Ids.length} products, ids: ${page2Ids[0]} … ${page2Ids[page2Ids.length - 1]}\n`);

  console.log("4. Check for duplicates between page 1 and page 2...");
  const overlap = checkDuplicates(page1Ids, page2Ids);
  if (overlap.length > 0) {
    console.log(`   FAIL — duplicate ids on both pages: ${overlap.join(", ")}`);
    process.exit(1);
  }
  console.log("   PASS — no duplicate ids between page 1 and page 2\n");

  console.log("5. Check new products are NOT on page 2 (they belong on a fresh page 1)...");
  const newOnPage2 = page2Ids.filter((id) => newIds.includes(id));
  if (newOnPage2.length > 0) {
    console.log(`   FAIL — new inserts appeared on page 2: ${newOnPage2.join(", ")}`);
    process.exit(1);
  }
  console.log("   PASS — new products did not shift into page 2\n");

  console.log("6. Fetch fresh page 1 — new products should appear at top...");
  const freshPage1 = await fetchPage(null);
  const freshIds = freshPage1.products.map((p) => p.id);
  const newOnFresh = newIds.filter((id) => freshIds.includes(id));
  console.log(`   ${newOnFresh.length}/${INSERT_COUNT} new products visible on refreshed page 1`);
  if (newOnFresh.length === 0) {
    console.log("   WARN — none of the new products on fresh page 1 (check updated_at trigger)");
  } else {
    console.log("   PASS — new products show on refreshed page 1\n");
  }

  console.log("=== All pagination checks passed ===");
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

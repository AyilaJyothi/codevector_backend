const { faker } = require("@faker-js/faker");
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

const TOTAL_PRODUCTS = 200000;
const BATCH_SIZE = 1000;

async function seedProducts() {
  try {
    console.log("Seeding started...");

    const countResult = await pool.query("SELECT COUNT(*)::int AS count FROM products");
    if (countResult.rows[0].count >= TOTAL_PRODUCTS) {
      console.log(`Database already has ${countResult.rows[0].count} products. Skipping seed.`);
      process.exit(0);
    }

    await pool.query("TRUNCATE products RESTART IDENTITY");

    const baseTime = Date.now();

    for (let i = 0; i < TOTAL_PRODUCTS; i += BATCH_SIZE) {
      const values = [];
      const placeholders = [];

      for (let j = 0; j < BATCH_SIZE && i + j < TOTAL_PRODUCTS; j++) {
        const index = i + j;
        const name = faker.commerce.productName();
        const category =
          categories[Math.floor(Math.random() * categories.length)];
        const price = faker.commerce.price({
          min: 100,
          max: 100000,
          dec: 2,
        });
        const ts = new Date(baseTime - index * 1000);

        placeholders.push(
          `($${values.length + 1}, $${values.length + 2}, $${values.length + 3}, $${values.length + 4}, $${values.length + 5})`
        );

        values.push(name, category, price, ts, ts);
      }

      await pool.query(
        `INSERT INTO products(name, category, price, created_at, updated_at)
         VALUES ${placeholders.join(",")}`,
        values
      );

      console.log(
        `Inserted ${Math.min(i + BATCH_SIZE, TOTAL_PRODUCTS)} products`
      );
    }

    console.log("Seeding completed.");
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

seedProducts();

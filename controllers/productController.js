const pool = require("../db/db");

const SORT_MAP = {
  newest: {
    order: "updated_at DESC NULLS LAST, id DESC",
    encode(row) {
      return {
        updated_at: toIso(row.updated_at),
        id: toInt(row.id),
      };
    },
    cursorWhere(decoded, values) {
      values.push(decoded.updated_at, decoded.id);
      const u = values.length - 1;
      const i = values.length;
      return `(updated_at < $${u}::timestamptz OR (updated_at = $${u}::timestamptz AND id < $${i}))`;
    },
  },
  oldest: {
    order: "updated_at ASC NULLS LAST, id ASC",
    encode(row) {
      return {
        updated_at: toIso(row.updated_at),
        id: toInt(row.id),
      };
    },
    cursorWhere(decoded, values) {
      values.push(decoded.updated_at, decoded.id);
      const u = values.length - 1;
      const i = values.length;
      return `(updated_at > $${u}::timestamptz OR (updated_at = $${u}::timestamptz AND id > $${i}))`;
    },
  },
  price_asc: {
    order: "price ASC, id DESC",
    encode(row) {
      return { price: toNumber(row.price), id: toInt(row.id) };
    },
    cursorWhere(decoded, values) {
      values.push(decoded.price, decoded.id);
      const p = values.length - 1;
      const i = values.length;
      return `(price > $${p} OR (price = $${p} AND id < $${i}))`;
    },
  },
  price_desc: {
    order: "price DESC, id DESC",
    encode(row) {
      return { price: toNumber(row.price), id: toInt(row.id) };
    },
    cursorWhere(decoded, values) {
      values.push(decoded.price, decoded.id);
      const p = values.length - 1;
      const i = values.length;
      return `(price < $${p} OR (price = $${p} AND id < $${i}))`;
    },
  },
};

function toIso(value) {
  if (!value) return value;
  if (value instanceof Date) return value.toISOString();
  return value;
}

function toInt(value) {
  return parseInt(value, 10);
}

function toNumber(value) {
  return parseFloat(value);
}

function encodeCursor(row, sortKey) {
  const config = SORT_MAP[sortKey] || SORT_MAP.newest;
  return Buffer.from(JSON.stringify(config.encode(row))).toString("base64");
}

function decodeCursor(cursor) {
  const decoded = JSON.parse(Buffer.from(cursor, "base64").toString("utf8"));
  if (decoded.id !== undefined) decoded.id = toInt(decoded.id);
  if (decoded.price !== undefined) decoded.price = toNumber(decoded.price);
  return decoded;
}

function validateCursor(decoded, sortKey) {
  if (!Number.isInteger(decoded.id)) return false;

  if (sortKey === "price_asc" || sortKey === "price_desc") {
    return decoded.price !== undefined && !Number.isNaN(decoded.price);
  }

  return !!decoded.updated_at;
}

async function getProducts(req, res) {
  try {
    let { limit, category, search, cursor, minPrice, maxPrice, sort } =
      req.query;

    limit = parseInt(limit) || 20;
    if (limit > 100) limit = 100;

    const sortKey = SORT_MAP[sort] ? sort : "newest";
    const sortConfig = SORT_MAP[sortKey];

    const values = [];
    const conditions = [];

    if (category) {
      values.push(category);
      conditions.push(`category = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`name ILIKE $${values.length}`);
    }

    if (minPrice) {
      values.push(parseFloat(minPrice));
      conditions.push(`price >= $${values.length}`);
    }

    if (maxPrice) {
      values.push(parseFloat(maxPrice));
      conditions.push(`price <= $${values.length}`);
    }

    if (cursor) {
      const decoded = decodeCursor(cursor);
      if (!validateCursor(decoded, sortKey)) {
        return res.status(400).json({
          success: false,
          message: "Invalid cursor for the current sort order",
        });
      }
      conditions.push(sortConfig.cursorWhere(decoded, values));
    }

    let query = `SELECT * FROM products`;

    if (conditions.length > 0) {
      query += ` WHERE ` + conditions.join(" AND ");
    }

    query += ` ORDER BY ${sortConfig.order}`;

    values.push(limit + 1);
    query += ` LIMIT $${values.length}`;

    const result = await pool.query(query, values);

    const hasMore = result.rows.length > limit;
    const products = hasMore ? result.rows.slice(0, limit) : result.rows;

    const nextCursor =
      hasMore && products.length > 0
        ? encodeCursor(products[products.length - 1], sortKey)
        : null;

    res.json({
      success: true,
      count: products.length,
      nextCursor,
      products,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
}

async function createProduct(req, res) {
  try {
    const { name, category, price } = req.body;

    if (!name || !category || price === undefined) {
      return res.status(400).json({
        success: false,
        message: "name, category, and price are required",
      });
    }

    const result = await pool.query(
      `INSERT INTO products (name, category, price)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, category, parseFloat(price)]
    );

    res.status(201).json({
      success: true,
      product: result.rows[0],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
}

module.exports = { getProducts, createProduct };

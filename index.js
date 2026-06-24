const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./db/db");
const productRoutes = require("./routes/productRoutes");
const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:4173",
  "https://codevector-frontend-dbg9.onrender.com",
  process.env.FRONTEND_URL,
].filter(Boolean);

function corsOrigin(origin, callback) {
  // Allow server-to-server / curl requests with no Origin header
  if (!origin) return callback(null, true);

  const isAllowed =
    allowedOrigins.includes(origin) || origin.endsWith(".onrender.com");

  if (isAllowed) {
    // Must echo the exact request origin (required when credentials: true)
    return callback(null, origin);
  }

  callback(new Error(`CORS blocked for origin: ${origin}`));
}

app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json());
app.use("/products", productRoutes);

app.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      success: true,
      message: "Database Connected",
      time: result.rows[0].now,
    });
  } catch (err) {
    console.error("Database Error:", err);
    res.status(500).json({
      success: false,
      error: err.message,
      code: err.code,
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

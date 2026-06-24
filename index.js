const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./db/db");
const productRoutes = require("./routes/productRoutes");
const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);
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
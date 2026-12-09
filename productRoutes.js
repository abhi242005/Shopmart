// backend/productRoutes.js
const express = require("express");
const getDb = require("./db"); // Import the getDb function
const router = express.Router();

// Fetch products by category
router.get("/:category", async (req, res) => {
  const db = getDb();
  try {
    const [rows] = await db.execute(
      "SELECT * FROM shopmart_products WHERE category = ?",
      [req.params.category]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "No products found" });
    }

    res.json(rows);
  } catch (err) {
    console.error("Error fetching products:", err);
    res.status(500).json({ message: "Database error" });
  }
});

module.exports = router;

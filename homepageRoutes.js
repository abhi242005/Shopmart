const express = require("express");
const db = require("./db"); // reuse db.js
const router = express.Router();

/**
 * 🆕 New Arrivals - latest 14 products
 */
router.get("/new-arrivals", async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM shopmart_products ORDER BY id DESC LIMIT 14"
    );
    res.json(rows);
  } catch (err) {
    console.error("Error fetching new arrivals:", err);
    res.status(500).json({ error: "Failed to fetch new arrivals" });
  }
});

/**
 * 🛍️ Category Highlights - 4 random products per category
 */
router.get("/category-highlights", async (req, res) => {
  try {
    const categories = ["beauty", "womens", "mens", "kids", "watches", "jewelry"];
    const highlights = {};

    for (let category of categories) {
      const [rows] = await db.execute(
        "SELECT * FROM shopmart_products WHERE category = ? ORDER BY RAND() LIMIT 4",
        [category]
      );
      highlights[category] = rows;
    }

    res.json(highlights);
  } catch (err) {
    console.error("Error fetching category highlights:", err);
    res.status(500).json({ error: "Failed to fetch category highlights" });
  }
});

module.exports = router;

const express = require("express");
const db = require("./db");
const verifyAdmin = require("./adminMiddleware");

const router = express.Router();

// CREATE a new product
router.post("/", verifyAdmin, async (req, res) => {
  let { category, name, description, price, image } = req.body;

  if (!category || !name || !price) return res.status(400).json({ error: "Category, name, and price are required" });

  category = category.trim();
  name = name.trim();

  if (isNaN(price)) return res.status(400).json({ error: "Price must be a number" });

  try {
    const [result] = await db.execute(
      "INSERT INTO shopmart_products (category, name, description, price, image) VALUES (?, ?, ?, ?, ?)",
      [category, name, description || "", parseFloat(price), image || ""]
    );
    res.status(201).json({ message: "Product created successfully", productId: result.insertId });
  } catch (err) {
    res.status(500).json({ error: "Failed to create product" });
  }
});

// READ all products
router.get("/", verifyAdmin, async (req, res) => {
  try {
    const [rows] = await db.execute("SELECT * FROM shopmart_products");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// UPDATE a product (extended to trigger price-drop notifications)
router.put("/:id", verifyAdmin, async (req, res) => {
  let { name, description, price, image, category } = req.body;
  if (!name || !category || !price) return res.status(400).json({ error: "Name, category, and price are required" });

  name = name.trim();
  category = category.trim();

  if (isNaN(price)) return res.status(400).json({ error: "Price must be a number" });

  const productId = req.params.id;
  const newPrice = parseFloat(price);

  try {
    // 1) read old product data
    const [existing] = await db.execute(
      "SELECT price, name, category FROM shopmart_products WHERE id = ?",
      [productId]
    );
    if (existing.length === 0) return res.status(404).json({ error: "Product not found" });

    const oldPrice = parseFloat(existing[0].price);
    const productName = existing[0].name;
    const productCategory = existing[0].category || category; // fallback

    // 2) update product (this is the same behaviour as before)
    const [result] = await db.execute(
      "UPDATE shopmart_products SET name=?, description=?, price=?, image=?, category=? WHERE id=?",
      [name, description || "", newPrice, image || "", category, productId]
    );

    if (result.affectedRows === 0) return res.status(404).json({ error: "Product not found" });

    res.json({ message: "Product updated successfully" });

    // 3) If price decreased, trigger notifications (do not block admin update)
    if (newPrice < oldPrice) {
      try {
        // fetch all active alert requests for this product
        const [alerts] = await db.execute(
          "SELECT id, user_id FROM price_alerts WHERE product_id = ? AND active = 1",
          [productId]
        );

        if (alerts.length > 0) {
          // prepare insert for notifications
          const title = `Price dropped: ${productName}`;
          const message = `Good news — price dropped from ₹${oldPrice} to ₹${newPrice} for ${productName}.`;
          const link = `/${productCategory}/${productId}`; // frontend route pattern

          // insert notification for each user
          for (const a of alerts) {
            try {
              await db.execute(
                "INSERT INTO user_notifications (user_id, product_id, title, message, link) VALUES (?, ?, ?, ?, ?)",
                [a.user_id, productId, title, message, link]
              );
            } catch (insErr) {
              console.error("Failed to insert user_notification for user", a.user_id, insErr);
            }
          }

          // mark the alert requests inactive (single-use)
          try {
            await db.execute("UPDATE price_alerts SET active = 0 WHERE product_id = ?", [productId]);
          } catch (updErr) {
            console.error("Failed to deactivate price_alerts for product", productId, updErr);
          }
        }
      } catch (notifyErr) {
        console.error("Error while processing price-drop notifications:", notifyErr);
      }
    }
  } catch (err) {
    console.error("Product update error:", err);
    return res.status(500).json({ error: "Failed to update product" });
  }
});

// DELETE a product
router.delete("/:id", verifyAdmin, async (req, res) => {
  try {
    const [result] = await db.execute("DELETE FROM shopmart_products WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: "Product not found" });

    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete product" });
  }
});

module.exports = router;

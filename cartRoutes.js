const express = require("express");
const db = require("./db");
const verifyToken = require("./authMiddleware");

const router = express.Router();

// GET cart items for logged-in user
router.get("/", verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, product_id, name, price, image, category, quantity 
       FROM shopmart_cart_items WHERE user_id = ?`,
      [req.user.id]
    );
    res.json(rows);
  } catch (error) {
    console.error("Error fetching cart:", error.message);
    res.status(500).json({ message: "Server error while fetching cart" });
  }
});

// ADD item to cart
router.post("/add", verifyToken, async (req, res) => {
  const { product_id, quantity } = req.body;

  if (!product_id || !quantity) {
    return res.status(400).json({ message: "Product ID and quantity are required" });
  }

  try {
    // Check if product exists
    const [productRows] = await db.query(
      "SELECT name, price, image, category FROM shopmart_products WHERE id = ?",
      [product_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = productRows[0];

    // Check if item already in cart for this user with same product and category
    const [existing] = await db.query(
      `SELECT * FROM shopmart_cart_items 
       WHERE user_id = ? AND product_id = ? AND category = ?`,
      [req.user.id, product_id, product.category]
    );

    if (existing.length > 0) {
      // Update quantity
      await db.query(
        `UPDATE shopmart_cart_items 
         SET quantity = quantity + ? 
         WHERE user_id = ? AND product_id = ? AND category = ?`,
        [quantity, req.user.id, product_id, product.category]
      );
    } else {
      // Insert new item
      await db.query(
        `INSERT INTO shopmart_cart_items 
         (user_id, product_id, name, price, image, category, quantity) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id,
          product_id,
          product.name,
          product.price,
          product.image,
          product.category,
          quantity,
        ]
      );
    }

    res.json({ message: "Item added to cart successfully" });
  } catch (error) {
    console.error("Error adding to cart:", error.message);
    res.status(500).json({ message: "Server error while adding to cart" });
  }
});

// UPDATE item quantity
router.put("/update/:id", verifyToken, async (req, res) => {
  const { quantity } = req.body;

  if (quantity === undefined) {
    return res.status(400).json({ message: "Quantity is required" });
  }

  try {
    if (quantity === 0) {
      await db.query(
        "DELETE FROM shopmart_cart_items WHERE id = ? AND user_id = ?",
        [req.params.id, req.user.id]
      );
      return res.json({ message: "Item removed from cart" });
    }

    await db.query(
      "UPDATE shopmart_cart_items SET quantity = ? WHERE id = ? AND user_id = ?",
      [quantity, req.params.id, req.user.id]
    );
    res.json({ message: "Cart updated successfully" });
  } catch (error) {
    console.error("Error updating cart:", error.message);
    res.status(500).json({ message: "Server error while updating cart" });
  }
});

// DELETE item
router.delete("/delete/:id", verifyToken, async (req, res) => {
  try {
    await db.query(
      "DELETE FROM shopmart_cart_items WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    res.json({ message: "Item removed from cart" });
  } catch (error) {
    console.error("Error deleting cart item:", error.message);
    res.status(500).json({ message: "Server error while deleting cart item" });
  }
});

module.exports = router;

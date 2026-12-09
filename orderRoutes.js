// backend/orderRoutes.js
const express = require("express");
const db = require("./db");
const verifyToken = require("./authMiddleware");

const router = express.Router();

/**
 * POST /api/orders
 * Body optional: { items: [...], total_amount }
 * If items not provided, read from shopmart_cart_items
 */
router.post("/", verifyToken, async (req, res) => {
  const user_id = req.user.id;

  try {
    let cartItems = Array.isArray(req.body.items) && req.body.items.length > 0 ? req.body.items : null;

    if (!cartItems) {
      const [rows] = await db.query("SELECT * FROM shopmart_cart_items WHERE user_id = ?", [user_id]);
      cartItems = rows;
    }

    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    // calculate total if not provided
    const total_amount =
      typeof req.body.total_amount !== "undefined"
        ? Number(req.body.total_amount)
        : cartItems.reduce((sum, it) => sum + Number(it.price) * Number(it.quantity), 0);

    // create order
    const [orderResult] = await db.query(
      "INSERT INTO shopmart_orders (user_id, total_amount) VALUES (?, ?)",
      [user_id, total_amount]
    );
    const orderId = orderResult.insertId;

    // prepare order items rows
    const orderItemsData = cartItems.map((item) => [
      orderId,
      item.product_id || item.productId || item.prod_id || null,
      item.name || item.product_name || item.title || "",
      item.price || 0,
      item.image || null,
      item.category || "",
      item.quantity || 1,
    ]);

    // Insert order items (bulk)
    await db.query(
      "INSERT INTO shopmart_order_items (order_id, product_id, name, price, image, category, quantity) VALUES ?",
      [orderItemsData]
    );

    // clear cart from DB only if we used DB-sourced cart (if client passed items, we still clear DB to keep user cart empty)
    await db.query("DELETE FROM shopmart_cart_items WHERE user_id = ?", [user_id]);

    res.json({ message: "Order placed successfully", orderId });
  } catch (err) {
    console.error("Failed to place order:", err);
    res.status(500).json({ message: "Failed to place order" });
  }
});

/**
 * GET /api/orders/user/:userId
 * Only allows a user to fetch their own orders
 */
router.get("/user/:userId", verifyToken, async (req, res) => {
  const userIdParam = Number(req.params.userId);
  const userIdToken = Number(req.user.id);

  if (userIdParam !== userIdToken) {
    return res.status(403).json({ message: "Forbidden: User ID mismatch" });
  }

  try {
    const [orders] = await db.query(
      "SELECT id, user_id, total_amount, created_at FROM shopmart_orders WHERE user_id = ? ORDER BY created_at DESC",
      [userIdParam]
    );

    // attach items to each order
    for (const order of orders) {
      const [items] = await db.query("SELECT id, product_id, name, price, image, category, quantity FROM shopmart_order_items WHERE order_id = ?", [order.id]);
      order.items = items;
    }

    res.json(orders);
  } catch (err) {
    console.error("Failed to fetch orders:", err);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

/**
 * GET /api/orders/details/:orderId
 * Returns items for a particular order. Access control: ensure user owns the order.
 */
router.get("/details/:orderId", verifyToken, async (req, res) => {
  try {
    const orderId = Number(req.params.orderId);
    // verify ownership
    const [orderRows] = await db.query("SELECT user_id FROM shopmart_orders WHERE id = ?", [orderId]);
    if (orderRows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    if (Number(orderRows[0].user_id) !== Number(req.user.id)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const [items] = await db.query("SELECT id, product_id, name, price, image, category, quantity FROM shopmart_order_items WHERE order_id = ?", [orderId]);
    res.json(items);
  } catch (err) {
    console.error("Failed to fetch order details:", err);
    res.status(500).json({ message: "Failed to fetch order details" });
  }
});

module.exports = router;

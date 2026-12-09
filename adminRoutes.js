const express = require("express");
const db = require("./db");
const verifyAdmin = require("./adminMiddleware");

const router = express.Router();

// --- GET all users (exclude passwords) ---
router.get("/users", verifyAdmin, async (req, res) => {
  try {
    const [rows] = await db.execute("SELECT id, name, email, role FROM shopmart_users");
    res.json(rows);
  } catch (err) {
    console.error("❌ Failed to fetch users:", err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// --- GET all orders with customer name ---
router.get("/orders", verifyAdmin, async (req, res) => {
  try {
    const [orders] = await db.execute(`
      SELECT o.id, o.user_id, u.name AS customer_name, o.total_amount, o.created_at, o.status
      FROM shopmart_orders o
      JOIN shopmart_users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
    `);
    res.json(orders);
  } catch (err) {
    console.error("❌ Failed to fetch orders:", err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// --- UPDATE order status ---
router.put("/orders/:orderId/status", verifyAdmin, async (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body;

  console.log(`📝 Received status update request: Order ID = ${orderId}, New Status = ${status}`);

  const validStatuses = ["Pending", "Shipped", "Delivered", "Cancelled"];
  if (!validStatuses.includes(status)) {
    console.warn(`⚠ Invalid status value received: ${status}`);
    return res.status(400).json({ message: "Invalid status value" });
  }

  try {
    const [result] = await db.execute(
      "UPDATE shopmart_orders SET status = ? WHERE id = ?",
      [status, orderId]
    );

    console.log("🔍 MySQL update result:", result);

    if (result.affectedRows === 0) {
      console.warn(`⚠ No rows updated. Order not found: ID ${orderId}`);
      return res.status(404).json({ message: "Order not found" });
    }

    // Fetch updated order to confirm change
    const [updatedOrder] = await db.execute(
      "SELECT id, status FROM shopmart_orders WHERE id = ?",
      [orderId]
    );

    console.log("✅ Updated order:", updatedOrder[0]);

    res.json({
      message: "Order status updated successfully",
      updatedOrder: updatedOrder[0],
    });
  } catch (err) {
    console.error("❌ Failed to update order status:", err);
    res.status(500).json({ message: "Failed to update order status" });
  }
});

// --- GET sales stats ---
router.get("/stats", verifyAdmin, async (req, res) => {
  try {
    const [[{ totalSales, totalOrders, totalUsers }]] = await db.execute(`
      SELECT 
        (SELECT SUM(total_amount) FROM shopmart_orders) AS totalSales,
        (SELECT COUNT(*) FROM shopmart_orders) AS totalOrders,
        (SELECT COUNT(*) FROM shopmart_users) AS totalUsers
    `);
    res.json({ totalSales, totalOrders, totalUsers });
  } catch (err) {
    console.error("❌ Failed to fetch stats:", err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

module.exports = router;

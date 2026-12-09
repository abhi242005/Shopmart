// backend/alertsRoutes.js
const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("./db");
const { JWT_SECRET } = require("./config"); // ensure this exists (same as authRoutes)

const router = express.Router();

// auth middleware (re-usable)
async function requireAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ message: "No token provided" });
  const token = auth.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    console.error("Auth error:", err);
    return res.status(401).json({ message: "Invalid token" });
  }
}

/**
 * POST /api/alerts/request
 * body: { product_id }
 * Saves a single active alert request for (user, product).
 */
router.post("/request", requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { product_id } = req.body;
  if (!product_id) return res.status(400).json({ message: "product_id required" });

  try {
    await db.execute(
      `INSERT INTO price_alerts (user_id, product_id, active)
       VALUES (?, ?, 1)
       ON DUPLICATE KEY UPDATE active = 1, created_at = CURRENT_TIMESTAMP`,
      [userId, product_id]
    );
    return res.json({ message: "Alert request saved" });
  } catch (err) {
    console.error("Error saving alert request:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * GET /api/alerts/requests
 * returns active alert requests for the logged-in user
 */
router.get("/requests", requireAuth, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT a.*, p.name AS product_name, p.price AS current_price, p.category
       FROM price_alerts a
       LEFT JOIN shopmart_products p ON p.id = a.product_id
       WHERE a.user_id = ? AND a.active = 1
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error("Fetch alert requests error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * GET /api/alerts
 * returns user_notifications for logged-in user (latest first)
 */
router.get("/", requireAuth, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT n.*, p.name AS product_name, p.image AS product_image, p.category
       FROM user_notifications n
       LEFT JOIN shopmart_products p ON p.id = n.product_id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 500`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error("Fetch notifications error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * PUT /api/alerts/:id/read
 * marks a notification as read for the current user
 */
router.put("/:id/read", requireAuth, async (req, res) => {
  const id = req.params.id;
  try {
    const [result] = await db.execute(
      "UPDATE user_notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "Not found" });
    res.json({ message: "Marked read" });
  } catch (err) {
    console.error("Mark read error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * DELETE /api/alerts/request/:productId
 * Cancel user's alert request for product
 */
router.delete("/request/:productId", requireAuth, async (req, res) => {
  try {
    await db.execute(
      "DELETE FROM price_alerts WHERE user_id = ? AND product_id = ?",
      [req.user.id, req.params.productId]
    );
    res.json({ message: "Alert request canceled" });
  } catch (err) {
    console.error("Cancel alert error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;

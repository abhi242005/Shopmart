// backend/bannerRoutes.js
const express = require("express");
const router = express.Router();
const db = require("./db"); // MySQL connection
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext);
  },
});
const upload = multer({ storage });

// --- GET all banners ---
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM shopmart_banners WHERE active = 1 ORDER BY created_at DESC"
    );

    const banners = rows.map((b) => ({
      ...b,
      image: b.image.startsWith("http") ? b.image : `/uploads/${b.image}`,
    }));

    res.json(banners);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch banners" });
  }
});

// --- POST new banner (file upload) ---
router.post("/", upload.single("image"), async (req, res) => {
  const { title, link } = req.body;
  if (!title || !req.file)
    return res.status(400).json({ error: "Title and Image required" });

  const image = req.file.filename;

  try {
    const [result] = await db.execute(
      "INSERT INTO shopmart_banners (title, image, link) VALUES (?, ?, ?)",
      [title, image, link]
    );

    const [newBanner] = await db.execute(
      "SELECT * FROM shopmart_banners WHERE id = ?",
      [result.insertId]
    );
    res.status(201).json(newBanner[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to add banner" });
  }
});

// --- DELETE banner ---
router.delete("/:id", async (req, res) => {
  const id = req.params.id;
  try {
    await db.execute("DELETE FROM shopmart_banners WHERE id = ?", [id]);
    res.json({ message: "Banner deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete banner" });
  }
});

// --- UPDATE banner ---
router.put("/:id", upload.single("image"), async (req, res) => {
  const id = req.params.id;
  const { title, link } = req.body;
  const image = req.file ? req.file.filename : null;

  try {
    if (image) {
      await db.execute(
        "UPDATE shopmart_banners SET title = ?, image = ?, link = ? WHERE id = ?",
        [title, image, link, id]
      );
    } else {
      await db.execute(
        "UPDATE shopmart_banners SET title = ?, link = ? WHERE id = ?",
        [title, link, id]
      );
    }

    const [updatedBanner] = await db.execute(
      "SELECT * FROM shopmart_banners WHERE id = ?",
      [id]
    );
    res.json(updatedBanner[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update banner" });
  }
});

module.exports = router;

const express = require("express");
const cors = require("cors");
const path = require("path");
const multer = require("multer");

const authRoutes = require("./authRoutes");
const cartRoutes = require("./cartRoutes");
const orderRoutes = require("./orderRoutes");
const adminProductRoutes = require("./adminProductRoutes");
const adminRoutes = require("./adminRoutes");
const bannerRoutes = require("./bannerRoutes");
const homepageRoutes = require("./homepageRoutes"); 
const alertsRoutes = require("./alertsRoutes"); 

const beautyProducts = require("./data/beautyProducts");
const womenProducts = require("./data/womenProducts");
const menProducts = require("./data/menProducts");
const kidsProducts = require("./data/kidsProducts");
const watchesProducts = require("./data/watchesProducts");
const jewelryProducts = require("./data/jewelryProducts");

const db = require("./db");

const app = express();
const PORT = 5000;

// CORS setup
app.use(cors({ origin: true, credentials: true }));

// Headers
app.use((req, res, next) => {
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  next();
});

app.use(express.json());

// 🔥 Serve static uploads folder
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ Multer setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "uploads")); // uploads folder
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});
const upload = multer({ storage });

// Example route for single file upload (e.g., banner image)
app.post("/api/admin/upload-banner", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  res.json({ message: "File uploaded successfully", filename: req.file.filename });
});

// Insert initial products without duplicates
async function insertProducts(products, category) {
  for (const product of products) {
    try {
      const [rows] = await db.execute(
        "SELECT id FROM shopmart_products WHERE name = ? AND category = ?",
        [product.name, category]
      );

      if (rows.length === 0) {
        await db.execute(
          "INSERT INTO shopmart_products (category, name, description, price, image) VALUES (?, ?, ?, ?, ?)",
          [
            category,
            product.name,
            product.description || "",
            parseFloat(product.price),
            product.image || "",
          ]
        );
        console.log(`✅ Inserted: ${product.name} (${category})`);
      } else {
        console.log(`⚠ Skipped duplicate: ${product.name} (${category})`);
      }
    } catch (err) {
      console.error(`❌ Error inserting ${product.name}:`, err.message);
    }
  }
}

async function initializeProducts() {
  try {
    await insertProducts(beautyProducts, "beauty");
    await insertProducts(womenProducts, "womens");
    await insertProducts(menProducts, "mens");
    await insertProducts(kidsProducts, "kids");
    await insertProducts(watchesProducts, "watches");
    await insertProducts(jewelryProducts, "jewelry");
    console.log("✅ Product initialization completed");
  } catch (err) {
    console.error("❌ Product initialization failed:", err.message);
  }
}

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/banners", bannerRoutes);

// ✅ Homepage routes
app.use("/api/homepage", homepageRoutes);
app.use("/api/alerts", alertsRoutes);

// ✅ Public banner fetch
app.get("/api/banners", async (req, res) => {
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
    res.status(500).json({ error: "Failed to fetch banners" });
  }
});

// ✅ NEW Search route (Real-time product search)
app.get("/api/search", async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.json([]);

    const [rows] = await db.execute(
      `SELECT * FROM shopmart_products WHERE name LIKE ? OR description LIKE ? ORDER BY id DESC LIMIT 20`,
      [`%${query}%`, `%${query}%`]
    );

    res.json(rows);
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/", (req, res) => res.send("Welcome to the Shopmart API!"));

// Public category endpoints
app.get("/api/:category", async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM shopmart_products WHERE category = ?",
      [req.params.category]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

app.get("/api/:category/:id", async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM shopmart_products WHERE category = ? AND id = ?",
      [req.params.category, req.params.id]
    );
    if (rows.length === 0)
      return res.status(404).json({ error: "Product not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch product" });
  }
});

(async () => {
  await initializeProducts();
  app.listen(PORT, () =>
    console.log(`🚀 Server running at http://localhost:${PORT}`)
  );
})();

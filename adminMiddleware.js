const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("./config");

const verifyAdmin = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  if (!authHeader) return res.status(401).json({ message: "Authorization header missing" });

  const tokenParts = authHeader.split(" ");
  if (tokenParts.length !== 2) return res.status(401).json({ message: "Authorization header format must be 'Bearer <token>'" });

  const token = tokenParts[1];
  if (!token) return res.status(401).json({ message: "Token missing" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    req.user = {
      id: decoded.id,
      name: decoded.name,
      role: decoded.role,
    };

    if (!req.user.id || !req.user.role) return res.status(403).json({ message: "Invalid token payload" });

    if (req.user.role !== "admin") return res.status(403).json({ message: "Access denied. Admins only." });

    next();
  } catch (error) {
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

module.exports = verifyAdmin;

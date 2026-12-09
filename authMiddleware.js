const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("./config");

const verifyToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  console.log("Auth header:", authHeader);

  if (!authHeader) {
    console.log("Authorization header missing");
    return res.status(401).json({ message: "Authorization header missing" });
  }

  const tokenParts = authHeader.split(" ");
  if (tokenParts.length !== 2) {
    console.log("Authorization header format invalid");
    return res.status(401).json({ message: "Authorization header format must be 'Bearer <token>'" });
  }

  const token = tokenParts[1];
  console.log("Token extracted:", token);

  if (!token) {
    console.log("Token missing");
    return res.status(401).json({ message: "Token missing" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log("Decoded JWT payload:", decoded);

    req.user = {
      id: decoded.id || decoded.userId || decoded.user_id || decoded._id,
      name: decoded.name,
      email: decoded.email,
    };

    if (!req.user.id) {
      console.log("Invalid token payload, missing user ID");
      return res.status(403).json({ message: "Invalid token payload" });
    }

    next();
  } catch (error) {
    console.error("JWT verification failed:", error.message);
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

module.exports = verifyToken;

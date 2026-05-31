const jwt = require("jsonwebtoken");
const authRepo = require("../repository/auth.repo");
require("dotenv").config();

const authMiddleware = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  const token = header.split(" ")[1];

  try {
    let isRevoked = false;
    try {
      isRevoked = await authRepo.isTokenRevoked(token.trim());
    } catch (revokedErr) {
      console.error("Auth Middleware revoked-check error:", revokedErr.message);
    }

    if (isRevoked) {
      return res.status(401).json({ message: "Token revoked" });
    }

    const decoded = jwt.verify(token.trim(), process.env.JWT_SECRET);

    // Attach decoded info (id, role) to request
    // Ensure your generateToken function uses 'id' or '_id' in the payload
    req.user = decoded;
    next();
  } catch (err) {
    console.error("Auth Middleware Error:", err.message);
    return res.status(401).json({ message: "Token failed" });
  }
};

module.exports = authMiddleware;

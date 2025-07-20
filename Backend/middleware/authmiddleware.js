

// const jwt = require("jsonwebtoken");

// const authenticateUser = (req, res, next) => {
//   const authHeader = req.header("Authorization");

//   if (!authHeader) {
//     return res.status(401).json({ message: "Access Denied! No token provided." });
//   }

//   const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : authHeader;

//   try {
//     const decoded = jwt.verify(token, "your_secret_key");
//     req.user = decoded;
//     next();
//   } catch (err) {
//     return res.status(401).json({ message: "Invalid or expired token." });
//   }
// };

// const authorizeSuperAdmin = (req, res, next) => {
//   if (!req.user || req.user.role !== "super_admin") {
//     return res.status(403).json({ message: "Access Denied! Only Super Admins allowed." });
//   }
//   next();
// };

// const authorizeAdmin = (req, res, next) => {
//   if (!req.user || (req.user.role !== "admin" && req.user.role !== "super_admin")) {
//     return res.status(403).json({ message: "Access Denied! Only Admins and Super Admins allowed." });
//   }
//   next();
// };

// module.exports = { authenticateUser, authorizeSuperAdmin, authorizeAdmin };




const jwt = require("jsonwebtoken");

const authenticateUser = (req, res, next) => {
  const authHeader = req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Access Denied! No token provided." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, "your_secret_key"); // Verify token
    req.user = decoded; // Attach decoded data (user) to the request object
    next(); // Proceed to next middleware or route handler
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
};

const authorizeSuperAdmin = (req, res, next) => {
  if (req.user.role !== "super_admin") {
    return res.status(403).json({ message: "Access Denied! Only Super Admins allowed." });
  }
  next();
};


const authorizeAdmin = (req, res, next) => {
  if (req.user.role !== "admin" && req.user.role !== "super_admin") {
    return res.status(403).json({ message: "Access Denied! Only Admins and Super Admins allowed." });
  }
  next();
};






module.exports = { authenticateUser, authorizeSuperAdmin, authorizeAdmin };






// const jwt = require("jsonwebtoken");

// const authenticateUser = (req, res, next) => {
//   const authHeader = req.header("Authorization");

//   if (!authHeader || !authHeader.startsWith("Bearer ")) {
//     return res.status(401).json({ message: "Access Denied! No token provided." });
//   }

//   const token = authHeader.split(" ")[1];

//   try {
//     const decoded = jwt.verify(token, "your_secret_key"); // Verify token
//     req.user = decoded; // Attach decoded data (user) to the request object
//     next(); // Proceed to next middleware or route handler
//   } catch (err) {
//     return res.status(401).json({ message: "Invalid or expired token." });
//   }
// };

// const authorizeSuperAdmin = (req, res, next) => {
//   console.log("User role (authorizeSuperAdmin):", req.user.role);
//   if (req.user.role !== "superadmin") {
//     return res.status(403).json({ message: "Access Denied! Only Super Admins allowed." });
//   }
//   next();
// };

// const authorizeAdmin = (req, res, next) => {
//   console.log("User role (authorizeAdmin):", req.user.role);
//   if (req.user.role !== "admin" && req.user.role !== "superadmin") {
//     return res.status(403).json({ message: "Access Denied! Only Admins and Super Admins allowed." });
//   }
//   next();
// };

// module.exports = { authenticateUser, authorizeSuperAdmin, authorizeAdmin };


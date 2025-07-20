// const db = require("./db");
// const bcrypt = require("bcrypt");

// const superAdmin = {
//   name: "Super",
//   email: "superadmin@example.com",
//   password: "Super123", // Change this to a secure password
//   role: "super_admin",
//   approved: 1, // Super Admin is always approved
// };

// // Hash the password before saving
// bcrypt.hash(superAdmin.password, 10, (err, hash) => {
//   if (err) {
//     console.error("Error hashing password:", err);
//     return;
//   }

//   // Insert Super Admin into database
//   db.run(
//     `INSERT INTO users (name, email, password, role, approved) VALUES (?, ?, ?, ?, ?)`,
//     [superAdmin.name, superAdmin.email, hash, superAdmin.role, superAdmin.approved],
//     (err) => {
//       if (err) {
//         console.error("Super Admin already exists or error inserting:", err);
//       } else {
//         console.log("✅ Super Admin inserted successfully.");
//       }
//       db.close();
//     }
//   );
// });


// Import the database connection from db.js
const db = require("./db");
const bcrypt = require("bcrypt");

// Define the super admin user details
const superAdmin = {
  name: "Super",
  email: "superadmin@example.com",
  password: "Super123", // IMPORTANT: Change this to a secure password for production
  role: "super_admin",
  cnic: 32304,
  approved: 1, // Super Admin is always approved
};

// Hash the password before attempting to insert it into the database
bcrypt.hash(superAdmin.password, 10, (err, hash) => {
  if (err) {
    console.error("Error hashing password:", err);
    // It's important to end the database connection if a critical error occurs
    // to prevent the script from hanging.
    db.end();
    return;
  }

  // SQL query to insert the super admin user.
  // We use `db.query` for mysql2 package.
  // The '?' are placeholders for prepared statements, which help prevent SQL injection.
  db.query(
    `INSERT INTO users (name, email, password, role, approved) VALUES (?, ?, ?, ?, ?)`,
    [superAdmin.name, superAdmin.email, hash, superAdmin.role, superAdmin.approved],
    (err, results) => { // 'results' parameter is available for query callbacks
      if (err) {
        // Check for duplicate entry error (e.g., if super admin already exists)
        if (err.code === 'ER_DUP_ENTRY') {
          console.warn("⚠️ Super Admin already exists. Skipping insertion.");
        } else {
          console.error("❌ Error inserting Super Admin:", err.message);
        }
      } else {
        console.log("✅ Super Admin inserted successfully.");
      }
      // It's crucial to close the database connection after the operation is complete
      // to ensure the script exits cleanly. Use db.end() for mysql2.
      db.end();
    }
  ); 
});

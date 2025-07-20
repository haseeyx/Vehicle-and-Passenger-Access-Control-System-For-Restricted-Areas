// Import mysql2 package
const mysql = require("mysql2");

// Create MySQL connection
const db = mysql.createConnection({
  host: "localhost",  // MySQL host (usually localhost)
  user: "root",       // MySQL username (replace with your username)
  password: "1234",   // MySQL password (replace with your password)
  database: "vpacs"   // Name of your MySQL database
});

// Connect to MySQL
db.connect((err) => {
  if (err) {
    console.error("Error connecting to MySQL:", err.message);
  } else {
    console.log("✅ Connected to MySQL database...");
  }
});

// Create tables for user authentication, vehicles, and drivers
db.query(
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    cnic VARCHAR(20),
    password VARCHAR(255) NOT NULL,
    role ENUM('super_admin', 'admin') NOT NULL,
    approved INT DEFAULT 0
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating users table:", err.message);
    } else {
      console.log("✅ Users table created successfully.");
    }
  }
);

db.query(
  `CREATE TABLE IF NOT EXISTS vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_type VARCHAR(100) NOT NULL,
    plate_number VARCHAR(50) UNIQUE NOT NULL,
    company VARCHAR(255),
    category VARCHAR(100),
    vehicle_color VARCHAR(50),
    vehicle_model VARCHAR(50),
    region VARCHAR(100),
    
    user_id INT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating vehicles table:", err.message);
    } else {
      console.log("✅ Vehicles table created successfully.");
    }
  }
);
 
db.query(
  `CREATE TABLE IF NOT EXISTS drivers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nationality VARCHAR(100) NOT NULL,
    person_name VARCHAR(255) NOT NULL,
    person_id VARCHAR(255) NOT NULL,
    licence_type VARCHAR(50),
    address TEXT,
    contact_no VARCHAR(50),
    purpose VARCHAR(255),
   
    image VARCHAR(255)
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating drivers table:", err.message);
    } else {
      console.log("✅ Drivers table created successfully.");
    }
  }
);

// Close MySQL connection
db.end((err) => {
  if (err) {
    console.error("❌ Error closing database:", err.message);
  } else {
    console.log("✅ Database connection closed.");
  }
});

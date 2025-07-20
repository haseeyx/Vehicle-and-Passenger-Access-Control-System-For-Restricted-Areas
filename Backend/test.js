const mysql = require("mysql2");

// ✅ Online DB Connection
const onlineDB = mysql.createConnection({
  host: 'sql12.freesqldatabase.com',
  user: 'sql12785013',
  password: 'dqydZ4b8y7',
  database: 'sql12785013',
  port: 3306,
  multipleStatements: true // Required if you use multiple statements in one query
});

onlineDB.connect((err) => {
  if (err) {
    console.error("❌ Connection failed:", err);
    return;
  }
  console.log("✅ Connected to Online DB");

  // ✅ List of individual queries
  const queries = [
    `DROP TABLE IF EXISTS data_entry`,
    `DROP TABLE IF EXISTS driver`,
    `DROP TABLE IF EXISTS person`,
    `DROP TABLE IF EXISTS vehicles`,
    `DROP TABLE IF EXISTS users`,

    `CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      cnic VARCHAR(20),
      password VARCHAR(255) NOT NULL,
      role ENUM('super_admin', 'admin') NOT NULL,
      approved INT DEFAULT 0
    )`,

    `CREATE TABLE IF NOT EXISTS vehicles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_type VARCHAR(100),
  plate_number VARCHAR(50) UNIQUE NOT NULL,
  ChassisNumber VARCHAR(255),
  EngineNumber VARCHAR(255),
  RegistrationYear INT,
  company VARCHAR(255),
  category VARCHAR(100),
  vehicle_color VARCHAR(50),
  vehicle_model VARCHAR(50),
  region VARCHAR(100),
  Admin_email VARCHAR(255),
  user_id INT,
  WantedType ENUM('None', 'Grey', 'Black') DEFAULT 'None',
  registration_datetime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  synced TINYINT DEFAULT 0
)`,

    `CREATE TABLE IF NOT EXISTS person (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nationality VARCHAR(100) NOT NULL,
  person_name VARCHAR(255) NOT NULL,
  person_id VARCHAR(255) NOT NULL UNIQUE,
  address TEXT,
  contact_no VARCHAR(50),
  purpose VARCHAR(255),
  image VARCHAR(255),
  FatherName VARCHAR(255),
  District VARCHAR(255),
  pata TEXT,
  age INT,
  Admin_email VARCHAR(255),
  WantedType ENUM('None', 'Grey', 'Black') DEFAULT 'None',
  Gender VARCHAR(10) DEFAULT 'Male',
  registration_datetime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  user_id INT,
  synced TINYINT DEFAULT 0
)`,
  `CREATE TABLE IF NOT EXISTS driver (
  id INT AUTO_INCREMENT PRIMARY KEY,
  person_id VARCHAR(255) NOT NULL UNIQUE,
  license_type VARCHAR(50) NOT NULL,
  registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  admin_email VARCHAR(255) NOT NULL,
  synced TINYINT DEFAULT 0
)`,
`CREATE TABLE IF NOT EXISTS wantedperson (
  id INT AUTO_INCREMENT PRIMARY KEY,
  PersonId VARCHAR(50) UNIQUE,
  WantedType ENUM('None', 'Grey', 'Black'),
  DateTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  Comment TEXT,
  Admin_email VARCHAR(255),
  synced TINYINT DEFAULT 0
)`,
`CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  cnic VARCHAR(20),
  password VARCHAR(255) NOT NULL,
  role ENUM('super_admin','admin') NOT NULL,
  approved INT DEFAULT 0,
  synced TINYINT DEFAULT 0
)`,
`CREATE TABLE IF NOT EXISTS unwantedvehicle (
  id INT AUTO_INCREMENT PRIMARY KEY,
  VehicleId VARCHAR(50),
  WantedType ENUM('None','Grey','Black'),
  DateTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  Comment TEXT,
  Reason TEXT,
  RemovedBy VARCHAR(100),
  ApprovedBy VARCHAR(100),
  Approved TINYINT(1) DEFAULT 0,
  synced TINYINT DEFAULT 0
)`,
`CREATE TABLE IF NOT EXISTS unwantedperson (
  id INT AUTO_INCREMENT PRIMARY KEY,
  PersonId VARCHAR(50),
  WantedType ENUM('None','Grey','Black'),
  DateTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  Comment TEXT,
  Reason TEXT,
  RemovedBy VARCHAR(100),
  ApprovedBy VARCHAR(100),
  Approved TINYINT(1) DEFAULT 0,
  synced TINYINT DEFAULT 0
)`,
 `CREATE TABLE IF NOT EXISTS wantedvehicle (
  id INT AUTO_INCREMENT PRIMARY KEY,
  VehicleId VARCHAR(50),
  WantedType ENUM('None', 'Grey', 'Black'),
  DateTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  Comment TEXT,
  Admin_email VARCHAR(255),
  synced TINYINT DEFAULT 0
);
`



  
  
  ];

  // ✅ Execute queries sequentially
  const runQueries = async () => {
    for (let i = 0; i < queries.length; i++) {
      await new Promise((resolve, reject) => {
        onlineDB.query(queries[i], (err, result) => {
          if (err) {
            console.error(`❌ Query ${i + 1} failed:\n${queries[i]}\n`, err.message);
            reject(err);
          } else {
            console.log(`✅ Query ${i + 1} executed successfully`);
            resolve();
          }
        });
      });
    }

    console.log("🎉 All tables created successfully in Online DB!");
    onlineDB.end();
  };

  runQueries();
});

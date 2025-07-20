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
    ChassisNumber VARCHAR(255) UNIQUE,  -- New field
    EngineNumber VARCHAR(255) UNIQUE,   -- New field
    RegistrationYear INT,               -- New field
    company VARCHAR(255),
    category VARCHAR(100),
    vehicle_color VARCHAR(50),
    vehicle_model VARCHAR(50),
    region VARCHAR(100),
    Admin_email VARCHAR(255),           -- New field
    WantedType ENUM('None', 'Grey', 'Black') DEFAULT 'None', -- New field with ENUM and default
    
    user_id INT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    -- Foreign Key for WantedType
    CONSTRAINT fk_vehicles_wantedtype FOREIGN KEY (WantedType) REFERENCES wanted(WantedType)
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating vehicles table:", err.message);
    } else {
      console.log("✅ Vehicles table created successfully with new fields.");
    }
  }
);


db.query(
  `CREATE TABLE IF NOT EXISTS person (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nationality VARCHAR(100) NOT NULL,
    person_name VARCHAR(255) NOT NULL,
    person_id VARCHAR(255) NOT NULL UNIQUE,  -- Updated to VARCHAR(255) as requested earlier
    address TEXT,
    contact_no VARCHAR(50),
    purpose VARCHAR(255),
    image VARCHAR(255),
    user_id INT,
    
    -- ✅ New Fields
    FatherName VARCHAR(255),
    District VARCHAR(255),
    pata TEXT,               -- Complete address
    age INT,
    Admin_email VARCHAR(255),
    WantedType ENUM('None', 'Grey', 'Black') DEFAULT 'None',

    -- ✅ Foreign Keys
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_person_wantedtype FOREIGN KEY (WantedType) REFERENCES wanted(WantedType)
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating person table:", err.message);
    } else {
      console.log("✅ Person table created successfully with new fields.");
    }
  }
);




db.query(
  `CREATE TABLE IF NOT EXISTS driver (
    id INT AUTO_INCREMENT PRIMARY KEY,
    person_id VARCHAR(255) NOT NULL UNIQUE,  -- References person_id (ID from the person table)
    license_type VARCHAR(50) NOT NULL,
  registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    admin_email VARCHAR(255) NOT NULL,
    FOREIGN KEY (person_id) REFERENCES person(person_id) ON DELETE CASCADE
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating driver table:", err.message);
    } else {
      console.log("✅ Driver table created successfully.");
    }
  } 
); 






// db.query(
//   `CREATE TABLE IF NOT EXISTS data_entry (
//   id INT AUTO_INCREMENT PRIMARY KEY,
//   vehicle_id VARCHAR(20) NOT NULL,
//   driver_id VARCHAR(20) NOT NULL,
//   passenger_id VARCHAR(20),
//   passenger_strength INT NOT NULL,
//   entry_for VARCHAR(50) NOT NULL,
//   entry_datetime DATETIME NOT NULL,
//       FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE

// )`,
//   (err) => {
//     if (err) {
//       console.error("❌ Error creating data_entry table:", err.message);
//     } else {
//       console.log("✅ Data entry table created successfully.");
//     }
//   }
// );


// db.query(
//   `CREATE TABLE IF NOT EXISTS data_entry (
//     id INT AUTO_INCREMENT PRIMARY KEY,
//     vehicle_id VARCHAR(50) NOT NULL,
//     driver_id VARCHAR(250) NOT NULL,

//     passenger_strength INT NOT NULL,
//     menCount INT NOT NULL DEFAULT 0,
//     womanCount INT NOT NULL DEFAULT 0, 
//     ChildrenCount INT NOT NULL DEFAULT 0,
//     entry_for VARCHAR(50) NOT NULL,
//     entry_datetime DATETIME NOT NULL,
//     admin_email VARCHAR(100) NOT NULL,
//     CONSTRAINT fk_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(plate_number) ON DELETE CASCADE ON UPDATE CASCADE,
//     CONSTRAINT fk_driver FOREIGN KEY (driver_id) REFERENCES driver(person_id) ON DELETE CASCADE ON UPDATE CASCADE
//   )`,
//   (err) => {
//     if (err) {
//       console.error("❌ Error creating data_entry table:", err.message);
//     } else {
//       console.log("✅ Data entry table with FOREIGN KEYS created successfully.");
//     }
//   }
// ); 


db.query(
  `CREATE TABLE IF NOT EXISTS data_entry (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id VARCHAR(50) NOT NULL,
    driver_id VARCHAR(250) NOT NULL,

    passenger_strength INT NOT NULL,
    menCount INT NOT NULL DEFAULT 0,
    womenCount INT NOT NULL DEFAULT 0,
    childrenCount INT NOT NULL DEFAULT 0,

    entry_for VARCHAR(50) NOT NULL,
    entry_datetime DATETIME NOT NULL,
    admin_email VARCHAR(100) NOT NULL,

    CONSTRAINT fk_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(plate_number) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_driver FOREIGN KEY (driver_id) REFERENCES driver(person_id) ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating data_entry table:", err.message);
    } else {
      console.log("✅ Data entry table with FOREIGN KEYS created successfully.");
    }
  }
);


db.query(
  `CREATE TABLE IF NOT EXISTS wanted (
    WantedType ENUM('None', 'Grey', 'Black') PRIMARY KEY,
    Details TEXT
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating wanted table:", err.message);
    } else {
      console.log("✅ Wanted table created successfully.");
    }
  }
);
 

db.query(
  `CREATE TABLE IF NOT EXISTS wantedvehicle (
    id INT AUTO_INCREMENT PRIMARY KEY,
    VehicleId VARCHAR(50),
    WantedType ENUM('None', 'Grey', 'Black'),
    DateTime DATETIME DEFAULT CURRENT_TIMESTAMP,
    Comment TEXT,
    FOREIGN KEY (VehicleId) REFERENCES vehicles(plate_number),
    FOREIGN KEY (WantedType) REFERENCES wanted(WantedType)
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating wantedvehicle table:", err.message);
    } else {
      console.log("✅ wantedvehicle table created successfully.");
    }
  }
);




db.query(
  `CREATE TABLE IF NOT EXISTS wantedperson (
    id INT AUTO_INCREMENT PRIMARY KEY,
    PersonId VARCHAR(50),
    WantedType ENUM('None', 'Grey', 'Black'),
    DateTime DATETIME DEFAULT CURRENT_TIMESTAMP,
    Comment TEXT,
    FOREIGN KEY (PersonId) REFERENCES person(person_id),
    FOREIGN KEY (WantedType) REFERENCES wanted(WantedType)
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating wantedperson table:", err.message);
    } else {
      console.log("✅ wantedperson table created successfully.");
    }
  }
);


// For unwantedvehicle
db.query(
  `CREATE TABLE IF NOT EXISTS unwantedvehicle (
    id INT AUTO_INCREMENT PRIMARY KEY,
    VehicleId VARCHAR(50),
    WantedType ENUM('None', 'Grey', 'Black'),
    DateTime DATETIME DEFAULT CURRENT_TIMESTAMP,
    Comment TEXT,
    Reason TEXT, -- new field for removal reason
    RemovedBy VARCHAR(100),
    ApprovedBy VARCHAR(100),
    Approved BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (VehicleId) REFERENCES vehicles(plate_number),
    FOREIGN KEY (WantedType) REFERENCES wanted(WantedType)
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating unwantedvehicle table:", err.message);
    } else {
      console.log("✅ unwantedvehicle table created successfully.");
    }
  }
);

// For unwantedperson
db.query(
  `CREATE TABLE IF NOT EXISTS unwantedperson (
    id INT AUTO_INCREMENT PRIMARY KEY,
    PersonId VARCHAR(50),
    WantedType ENUM('None', 'Grey', 'Black'),
    DateTime DATETIME DEFAULT CURRENT_TIMESTAMP,
    Comment TEXT,
    Reason TEXT, -- new field for removal reason
    RemovedBy VARCHAR(100),
    ApprovedBy VARCHAR(100),
    Approved BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (PersonId) REFERENCES person(person_id),
    FOREIGN KEY (WantedType) REFERENCES wanted(WantedType)
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating unwantedperson table:", err.message);
    } else {
      console.log("✅ unwantedperson table created successfully.");
    }
  }
);












db.query(
  `CREATE TABLE IF NOT EXISTS vehicledriver (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id VARCHAR(50),
    driver_id VARCHAR(50),
    status VARCHAR(50),
    DateTime DATETIME DEFAULT CURRENT_TIMESTAMP,
    admin_email VARCHAR(100),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(plate_number),
    FOREIGN KEY (driver_id) REFERENCES driver(person_id)
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating vehicledriver table:", err.message);
    } else {
      console.log("✅ vehicledriver table created successfully.");
    }
  }
);




db.query(
  `CREATE TABLE IF NOT EXISTS wantedImage (
    id INT AUTO_INCREMENT PRIMARY KEY,
    image TEXT NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  (err) => {
    if (err) {
      console.error("❌ Error creating wantedImage table:", err.message);
    } else {
      console.log("✅ wantedImage table created successfully.");
    }
  }
);


// Close MySQL connection

module.exports = db;

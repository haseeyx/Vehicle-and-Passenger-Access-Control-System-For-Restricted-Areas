// const express = require("express");
// const bcrypt = require("bcrypt");
// const jwt = require("jsonwebtoken");
// const db = require("../db");
// const { authenticateUser, authorizeSuperAdmin } = require("../middleware/authmiddleware");

// const router = express.Router();

// // ✅ Admin Signup Route (Approval Required from Super Admin)
// router.post("/signup", async (req, res) => {
//   const { name, email, cnic, password, confirmPassword, role } = req.body;

//   if (!name || !email || !cnic || !password || !confirmPassword || !role) {
//     return res.status(400).json({ message: "All fields are required." });
//   }
  

//   if (password !== confirmPassword) {
//     return res.status(400).json({ message: "Passwords do not match." });
//   }

//   try {
//     db.query(`SELECT * FROM users WHERE email = ?`, [email], async (err, existingUser) => {
//       if (err) {
//         return res.status(500).json({ message: "Database error while checking user." });
//       }
//       if (existingUser) {
//         return res.status(400).json({ message: "Email already registered." });
//       }

//       try {
//         const hashedPassword = await bcrypt.hash(password, 10);

//         db.query(
//           `INSERT INTO users (name, email, cnic, password, role, approved) VALUES (?, ?, ?, ?, ?, ?)`,
//           [name, email, cnic || null, hashedPassword, role, role === "super_admin" ? 1 : 0],
//           function (err) {
//             if (err) {
//               console.error("DB Insert Error:", err.message);
//               return res.status(500).json({ message: "Error inserting admin.", error: err.message });
//             }
//             res.status(201).json({ message: "Request is forwarded for approval." });
//           }
//         );
//       } catch (hashError) {
//         return res.status(500).json({ message: "Error hashing password." });
//       }
//     });
//   } catch (error) {
//     res.status(500).json({ message: "Server error." });
//   }
// });

// // ✅ Login Route (JWT Token Generation)
// router.post("/login", (req, res) => {
//   const { email, password } = req.body;

//   db.query(`SELECT * FROM users WHERE email = ?`, [email], (err, user) => {
//     if (err) {
//       return res.status(500).json({ message: "Database error." });
//     }
//     if (!user) {
//       return res.status(401).json({ message: "Invalid email or password." });
//     }
//     if (user.role === "admin" && user.approved === 0) {
//       return res.status(403).json({ message: "Admin not approved yet." });
//     }

//     bcrypt.compare(password, user.password, (err, isMatch) => {
//       if (err || !isMatch) {
//         return res.status(401).json({ message: "Invalid email or password." });
//       }

//       const token = jwt.sign(
//         { id: user.id, email: user.email, role: user.role },
//         "your_secret_key",
//         { expiresIn: "1h" }
//       );

//       res.json({ message: "Login successful", token, role: user.role });
//     });
//   });
// });

// // ✅ Super Admin - Get Pending Admin Requests
// // ✅ Super Admin - Get Pending Admin Requests (TEMPORARY TEST WITHOUT AUTH)
// router.get("/pending-requests", (req, res) => {
//   db.query("SELECT * FROM users WHERE role = 'admin' AND approved = 0", (err, rows) => {
//     if (err) {
//       return res.status(500).json({ message: "Error fetching pending admins" });
//     }
//     res.json(rows); // ✅ Send pending admins
//   });
// });



// // ✅ Approve Admin (Super Admin)
// // ✅ Approve Admin (Super Admin)
// router.put("/approve-admin/:id", authenticateUser, authorizeSuperAdmin, (req, res) => {
//   const { id } = req.params;
//   console.log("Approving Admin ID:", id); // Debugging

//   db.query(
//     `UPDATE users SET approved = 1 WHERE id = ? AND role = 'admin'`,
//     [id],
//     function (err) {
//       if (err) {
//         console.error("DB Error:", err);
//         return res.status(500).json({ message: "Error approving admin." });
//       }
//       if (this.changes === 0) {
//         return res.status(404).json({ message: "Admin not found or already approved." });
//       }
//       res.json({ message: "Admin approved successfully!", id });
//     }
//   );
// });

// // ✅ Reject Admin (Super Admin)
// router.delete("/reject-admin/:id", authenticateUser, authorizeSuperAdmin, (req, res) => {
//   const { id } = req.params;
//   console.log("Rejecting Admin ID:", id); // Debugging

//   db.query(`DELETE FROM users WHERE id = ? AND role = 'admin' AND approved = 0`, [id], function (err) {
//     if (err) {
//       console.error("DB Error:", err);
//       return res.status(500).json({ message: "Error rejecting admin." });
//     }
//     if (this.changes === 0) {
//       return res.status(404).json({ message: "Admin not found or already approved." });
//     }
//     res.json({ message: "Admin request rejected successfully!", id });
//   });
// });


// module.exports = router;







const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const resemble = require("resemblejs");
const { fromBuffer } = require("file-type");

const db = require("../db");
const { authenticateUser, authorizeSuperAdmin } = require("../middleware/authmiddleware");

const router = express.Router();

// ✅ Admin Signup Route (Approval Required from Super Admin)
router.post("/signup", async (req, res) => {
  const { name, email, cnic, password, confirmPassword, role } = req.body;

  if (!name || !email || !cnic || !password || !confirmPassword || !role) {
    return res.status(400).json({ message: "All fields are required." });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ message: "Passwords do not match." });
  }

  try {
    // Check if the user already exists by email
    db.query(`SELECT * FROM users WHERE email = ?`, [email], async (err, existingUser) => {
      if (err) return res.status(500).json({ message: "Database error while checking user." });

      if (existingUser.length > 0) {
        return res.status(400).json({ message: "User with this email already exists." });
      }

      try {
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Insert user into the database with pending approval
        db.query(
          `INSERT INTO users (name, email, cnic, password, role, approved) VALUES (?, ?, ?, ?, ?, ?)`,
          [name, email, cnic || null, hashedPassword, role, 0], // approved = 0 means awaiting approval
          function (err) {
            if (err) return res.status(500).json({ message: "Error inserting user." });
            res.status(201).json({ message: "Signup successful. Please wait for super admin approval." });
          }
        );
      } catch (hashError) {
        return res.status(500).json({ message: "Error hashing password." });
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Server error." });
  }
});

// ✅ Login Route (Now Includes Name & Email in Response)
// router.post("/login", (req, res) => {
//   const { email, password } = req.body;
//   console.log(' we are there shit '+req.body.email+req.body.password);

//   db.query(`SELECT * FROM users WHERE email = ?`, [email], (err, users) => {
//     if (err) return res.status(500).json({ message: "Database error." });

//     if (!users || users.length === 0) {
//       return res.status(401).json({ message: "Invalid email or password." });
//     }

//     const user = users[0];

//     // Check if user is approved
//     if (user.approved === 0) {
//       return res.status(403).json({ message: "Your account is pending approval." });
//     }

//     bcrypt.compare(password, user.password, (err, isMatch) => {
//       if (err || !isMatch) {
//       }

//       const token = jwt.sign(
//         { id: user.id, email: user.email, role: user.role },
//         "your_secret_key",
//         { expiresIn: "1h" }
//       );

//       res.json({
//         message: "Login successful",
//         token,
//         role: user.role,
//         name: user.name,  // Include Name
//         email: user.email // Include Email
//       });
//     });
//   });
// });

// ✅ Get Pending Admin Requests (Super Admin Only)
// ✅ Get Pending Admin Requests (Super Admin Only)
// ✅ Fetch Pending Admin Requests (Super Admin Only)
router.get("/pending-requests", authenticateUser, authorizeSuperAdmin, (req, res) => {
  console.log("Fetching pending admin requests...");
  db.query("SELECT * FROM users WHERE role = 'admin' AND approved = 0", (err, rows) => {
    if (err) {
      console.error("Error fetching pending admins:", err);
      return res.status(500).json({ message: "Error fetching pending admin requests." });
    }
    
    if (rows.length === 0) {
      return res.status(404).json({ message: "No pending admin requests." });
    }
    
    res.json({
      message: "Pending admin requests fetched successfully.",
      pendingRequests: rows
    });
  });
});



// Update User Route (Admin & SuperAdmin only)
// router.put("/update-password/:id", authenticateUser, async (req, res) => {
//   const { id } = req.params;
//   const { currentPassword, newPassword, confirmNewPassword } = req.body;

//   const loggedInUserId = parseInt(req.user.id, 10);
//   const requestedUserId = parseInt(id, 10);

//   console.log("Logged in user id:", loggedInUserId);
//   console.log("Requested id:", requestedUserId);

//   // Check if logged-in user has permission to update the password
//   if (loggedInUserId !== requestedUserId && req.user.role !== "super_admin") {
//     return res.status(403).json({ message: "Access Denied! Only Super Admin can update other users' passwords." });
//   }

//   // Validate fields
//   if (!currentPassword || !newPassword || !confirmNewPassword) {
//     return res.status(400).json({ message: "All password fields are required." });
//   }

//   if (newPassword !== confirmNewPassword) {
//     return res.status(400).json({ message: "New passwords do not match." });
//   }

//   try {
//     // Find the user in the database
//     const [users] = await db.query("SELECT * FROM users WHERE id = ?", [requestedUserId]);

//     if (users.length === 0) {
//       return res.status(404).json({ message: "User not found." });
//     }

//     const user = users[0];

//     // Check if the current password matches the one in the database
//     const isMatch = await bcrypt.compare(currentPassword, user.password);

//     if (!isMatch) {
//       return res.status(400).json({ message: "Current password is incorrect." });
//     }

//     // Hash the new password
//     const hashedNewPassword = await bcrypt.hash(newPassword, 10);

//     // Update the password in the database
//     await db.query("UPDATE users SET password = ? WHERE id = ?", [hashedNewPassword, requestedUserId]);

//     // Respond with success message
//     res.status(200).json({ message: "Password updated successfully." });
//   } catch (err) {
//     console.error("Error updating password:", err);
//     return res.status(500).json({ message: "Error updating password." });
//   }
// });








// ✅ Approve Admin (Super Admin Only)
router.put("/approve-admin/:id", authenticateUser, authorizeSuperAdmin, (req, res) => {
  const { id } = req.params;

  db.query(
    `UPDATE users SET approved = 1 WHERE id = ? AND role = 'admin' AND approved = 0`,
    [id],
    function (err) {
      if (err) return res.status(500).json({ message: "Error approving admin." });
      if (this.changes === 0) return res.status(404).json({ message: "Admin not found or already approved." });
      res.json({ message: "Admin approved successfully!", id });
    }
  );
});

// ✅ Reject Admin (Super Admin Only)
router.delete("/reject-admin/:id", authenticateUser, authorizeSuperAdmin, (req, res) => {
  const { id } = req.params;

  db.query(
    `DELETE FROM users WHERE id = ? AND role = 'admin' AND approved = 0`,
    [id],
    function (err) {
      if (err) return res.status(500).json({ message: "Error rejecting admin." });
      if (this.changes === 0) return res.status(404).json({ message: "Admin request not found or already approved." });
      res.json({ message: "Admin request rejected successfully!", id });
    }
  );
});

router.delete("/approved-admins/:id", authenticateUser, authorizeSuperAdmin, (req, res) => {
  const adminId = req.params.id;

  const deleteQuery = "DELETE FROM users WHERE id = ? AND role = 'admin' AND approved = 1";

  db.query(deleteQuery, [adminId], (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Error deleting approved admin" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Admin not found or already deleted" });
    }

    res.json({ message: "Approved admin deleted successfully" });
  });
});

// ✅ Get Approved Admins (New Route)
// ✅ Get Approved Admins (New Route)
router.get("/approved-admins", authenticateUser, authorizeSuperAdmin, (req, res) => {
  db.query("SELECT id, name, email, cnic FROM users WHERE role = 'admin' AND approved = 1", (err, rows) => {
    if (err) return res.status(500).json({ message: "Error fetching approved admins" });
    res.json(rows); // Returning array of approved admins
  });
});




// ✅ Fetch Logged-in User Details
router.get("/profile", authenticateUser, (req, res) => {
  const userId = req.user.id;

  db.query(`SELECT name, email, role FROM users WHERE id = ?`, [userId], (err, user) => {
      if (err) return res.status(500).json({ message: "Database error." });
      if (!user) return res.status(404).json({ message: "User not found." });

      res.json(user);
  });
});


// router.post("/add-vehicle", authenticateUser, (req, res) => {
//   console.log("📥 Received Vehicle Data:", req.body); // Debugging step

//   const {
//     vehicle_type,
//     plate_number,
//     company,
//     category,
//     vehicle_color,
//     vehicle_model,
//     region,
//     ChassisNumber,
//     EngineNumber,
//     RegistrationYear,
//     WantedType // 🆕 New field
//   } = req.body;

//   const user_id = req.user.id;         // ✅ Get user ID from authenticated token
//   const Admin_email = req.user.email;  // ✅ Get admin email from authenticated user

//   if (!vehicle_type) {
//     console.error("❌ Vehicle Type is missing!");
//     return res.status(400).json({ message: "Vehicle Type is required!" });
//   }

//   const query = `
//     INSERT INTO vehicles
//     (vehicle_type, plate_number, company, category, vehicle_color, vehicle_model, region, user_id, ChassisNumber, EngineNumber, RegistrationYear, Admin_email, WantedType)
//     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
//   `;

//   const values = [
//     vehicle_type || null,
//     plate_number || null,
//     company || null,
//     category || null,
//     vehicle_color || null,
//     vehicle_model || null,
//     region || null,
//     user_id,
//     ChassisNumber || null,
//     EngineNumber || null,
//     RegistrationYear || null,
//     Admin_email,
//     WantedType || 'None' // 🆕 Ensure default is 'None' if not sent
//   ];

//   db.query(query, values, function (err) {
//     if (err) {
//       console.error("❌ Error inserting vehicle data:", err.message);
//       return res.status(500).json({
//         message: "Error inserting vehicle data",
//         error: err.message,
//       });
//     }
//     res.status(201).json({
//       message: "✅ Vehicle data stored successfully",
//       vehicle_id: this.lastID,
//     });
//   });
// });
router.post("/add-vehicle", authenticateUser, (req, res) => {
  console.log("📥 Received Vehicle Data:", req.body);

  const {
    vehicle_type,
    plate_number,
    company,
    category,
    vehicle_color,
    vehicle_model,
    region,
    ChassisNumber,
    EngineNumber,
    RegistrationYear,
    WantedType,
    registration_datetime // ✅ New field from frontend
  } = req.body;

  const user_id = req.user.id;
  const Admin_email = req.user.email;

  if (!vehicle_type) {
    console.error("❌ Vehicle Type is missing!");
    return res.status(400).json({ message: "Vehicle Type is required!" });
  }

  const query = `
    INSERT INTO vehicles
    (vehicle_type, plate_number, company, category, vehicle_color, vehicle_model, region, user_id, ChassisNumber, EngineNumber, RegistrationYear, Admin_email, WantedType, registration_datetime)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const values = [
    vehicle_type || null,
    plate_number || null,
    company || null,
    category || null,
    vehicle_color || null,
    vehicle_model || null,
    region || null,
    user_id,
    ChassisNumber || null,
    EngineNumber || null,
    RegistrationYear || null,
    Admin_email,
    WantedType || "None",
    registration_datetime || new Date() // ✅ fallback to current datetime
  ];

  db.query(query, values, function (err) {
    if (err) {
      console.error("❌ Error inserting vehicle data:", err.message);
      return res.status(500).json({
        message: "Error inserting vehicle data",
        error: err.message,
      });
    }
    res.status(201).json({
      message: "✅ Vehicle data stored successfully",
      vehicle_id: this.lastID,
    });
  });
});




// API for storing data entry
;





// router.post("/data-entry", authenticateUser, (req, res) => {
//   console.log("📥 Received Data Entry:", req.body);

//   const {
//     vehicleId,
//     driverId,
//     passengerStrength,
//     menCount,
//     womenCount,      // ✅ Correct spelling
//     childrenCount,
//     entryFor,
//     entryDateTime,
//     adminEmail
//   } = req.body;

//   // Validation
//   if ( !entryFor || !passengerStrength) {
//     return res.status(400).json({
//       message: "Missing required fields",
//       requiredFields: ["entryFor", "passengerStrength"]
//     });
//   }

//   const formattedDateTime = entryDateTime
//     ? new Date(entryDateTime).toISOString().slice(0, 19).replace('T', ' ')
//     : new Date().toISOString().slice(0, 19).replace('T', ' ');

//   const sql = `
//     INSERT INTO data_entry 
//     (vehicle_id, driver_id, passenger_strength, menCount, womenCount,    
//       childrenCount, entry_for, entry_datetime, admin_email)
//     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
//   `;

//   const values = [
//     vehicleId,
//     driverId,
//     passengerStrength,
//     menCount || 0,
//     womenCount || 0,
//     childrenCount || 0,
//     entryFor,
//     formattedDateTime,
//     adminEmail || req.user.email
//   ];

//   db.query(sql, values, (err, result) => {
//     if (err) {
//       console.error("❌ Insert Error:", err.message);
//       return res.status(500).json({
//         message: "Failed to save data entry",
//         error: err.message
//       });
//     }

//     res.status(201).json({
//       message: "Data entry created successfully",
//       entryId: result.insertId
//     });
//   });
// });

router.post("/data-entry", authenticateUser, (req, res) => {
  console.log("📥 Received Data Entry:", req.body);

  const {
    vehicleId,
    driverId,
    passengerStrength,
    passenger_ids,
    menCount,
    womenCount,
    childrenCount,
    entryFor,
    entryDateTime,
    adminEmail,
    noVehicle // ✅ This should come from the frontend as a boolean (true if 'No Vehicle' is checked)
  } = req.body;

  // Basic validation (for both cases)
  if (!passengerStrength || !entryFor) {
    return res.status(400).json({
      message: "Missing required fields",
      requiredFields: ["entryFor", "passengerStrength"]
    });
  }

  // Case: Vehicle is involved (noVehicle is false or not set)
  if (!noVehicle && (!vehicleId || !driverId)) {
    return res.status(400).json({
      message: "Missing required fields when vehicle is involved",
      requiredFields: ["vehicleId", "driverId", "passengerStrength", "entryFor"]
    });
  }

  // Validate passenger_ids
  if (passenger_ids && !Array.isArray(passenger_ids) && typeof passenger_ids !== 'string') {
    return res.status(400).json({
      message: "Invalid passenger_ids format. It should be an array or a comma-separated string."
    });
  }

  // If passenger_ids is a string, convert it to an array
  if (typeof passenger_ids === 'string') {
    passenger_ids = passenger_ids.split(',').map(id => id.trim());
  }

  // const formattedDateTime = entryDateTime
  //   ? new Date(entryDateTime).toISOString().slice(0, 19).replace('T', ' ')
  //   : new Date().toISOString().slice(0, 19).replace('T', ' ');
  let formattedDateTime;
try {
  const offsetInMs = 5 * 60 * 60 * 1000; // Pakistan Time UTC+5
const parsedDate = new Date(entryDateTime);
const localDate = new Date(parsedDate.getTime() + offsetInMs);
formattedDateTime = localDate.toISOString().slice(0, 19).replace('T', ' ');

} catch (err) {
  console.warn("⚠️ Invalid or missing entryDateTime. Using current time instead.");
  const now = new Date();
  formattedDateTime = now.toISOString().slice(0, 19).replace('T', ' ');
}


  // If noVehicle is selected, insert without vehicleId and driverId
  if (noVehicle) {
    const sql = `
      INSERT INTO data_entry 
      (passenger_strength, passenger_ids, menCount, womenCount, childrenCount, entry_for, entry_datetime, admin_email)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      passengerStrength,
      passenger_ids ? JSON.stringify(passenger_ids) : null,  // Store as JSON string
      menCount || 0,
      womenCount || 0,
      childrenCount || 0,
      entryFor,
      formattedDateTime,
      adminEmail || req.user.email
    ];

    db.query(sql, values, (err, result) => {
      if (err) {
        console.error("❌ Insert Error:", err.message);
        return res.status(500).json({
          message: "Failed to save data entry",
          error: err.message
        });
      }

      return res.status(201).json({
        message: "Data entry (without vehicle) created successfully",
        entryId: result.insertId
      });
    });
  } else {
    // Case: Vehicle is involved — verify vehicleId exists
    const checkSql = "SELECT plate_number FROM vehicles WHERE plate_number = ?";
    db.query(checkSql, [vehicleId], (checkErr, rows) => {
      if (checkErr) {
        console.error("❌ Vehicle Check Error:", checkErr.message);
        return res.status(500).json({
          message: "Server error during vehicle verification",
          error: checkErr.message
        });
      }

      if (rows.length === 0) {
        return res.status(400).json({ message: "Vehicle not found in system" });
      }

      // ✅ Proceed to insert with vehicleId and driverId
      const sql = `
        INSERT INTO data_entry 
        (vehicle_id, driver_id, passenger_strength, passenger_ids, menCount, womenCount, childrenCount, entry_for, entry_datetime, admin_email)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const values = [
        vehicleId,
        driverId,
        passengerStrength,
        passenger_ids ? JSON.stringify(passenger_ids) : null,  // Store as JSON string
        menCount || 0,
        womenCount || 0,
        childrenCount || 0,
        entryFor,
        formattedDateTime,
        adminEmail || req.user.email
      ];

      db.query(sql, values, (err, result) => {
        if (err) {
          console.error("❌ Insert Error:", err.message);
          return res.status(500).json({
            message: "Failed to save data entry with vehicle",
            error: err.message
          });
        }

        return res.status(201).json({
          message: "Data entry (with vehicle) created successfully",
          entryId: result.insertId
        });
      });
    });
  }
});




router.get("/get-all-entries", authenticateUser, (req, res) => {
  const sql = `
    SELECT 
      id, vehicle_id, driver_id, passenger_strength, menCount, womenCount, 
      childrenCount, entry_for, entry_datetime, admin_email , passenger_ids
    FROM data_entry
    ORDER BY entry_datetime DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Fetch Error:", err);
      return res.status(500).json({
        message: "Failed to fetch data entries",
        error: err.message
      });
    }

    res.status(200).json({
      message: "Data entries retrieved successfully",
      entries: results
    });
  });
});

 
// DELETE a data entry by ID
router.delete("/data-entry/:id", authenticateUser, (req, res) => {
  const entryId = req.params.id;

  const sql = "DELETE FROM data_entry WHERE id = ?";
  
  db.query(sql, [entryId], (err, result) => {
    if (err) {
      console.error("❌ Database Error:", err);
      return res.status(500).json({
        message: "Failed to delete entry",
        error: err.message,
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Entry not found" });
    }

    res.status(200).json({ message: "✅ Entry deleted successfully" });
  });
});



 
router.get("/passenger/verify/:personId", authenticateUser, (req, res) => {
  const personId = req.params.personId;

  const query = `
    SELECT person_id FROM person
    WHERE person_id = ?
    LIMIT 1
  `;

  db.query(query, [personId], (err, results) => {
    if (err) {
      console.error("🔴 Error verifying passenger:", err.message);
      return res.status(500).json({
        success: false,
        message: "Database error while verifying passenger",
        error: err.message,
      });
    }

    if (results.length > 0) {
      return res.status(200).json({
        success: true,
        message: "Passenger verified",
        verified: true,
      });
    } else {
      return res.status(404).json({
        success: false,
        message: "Passenger not found. Please register the passenger first.",
        verified: false,
        redirect: "/passenger", // frontend can use this route
      });
    }
  });
});












  // Rest of your API code...

router.get("/vehicles", authenticateUser, async (req, res) => {
  const { role, email } = req.user;

  let query;
  let params = [];

  if (role === "super_admin" || role === "admin") {
    // ✅ Super Admin sees all vehicles and their admin email
    query = `
      SELECT vehicles.*, users.email AS admin_email 
      FROM vehicles 
      LEFT JOIN users ON vehicles.user_id = users.id
    `;
  } else {
    // ✅ Normal Admin sees only their own vehicles
  
    params.push(email, email);
  }

  db.query(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ message: "Database error", error: err.message });
    }
    console.log("🚀 Vehicles Fetched:", rows); // ✅ Debugging
    res.json(rows);
  });
});
// router.get("/vehicles", authenticateUser, async (req, res) => {
//   const { role, email } = req.user;

//   let query;
//   let params = [];

//   if (role === "super_admin" || role === "admin") {
//     // ✅ Super Admin and Admin see all vehicles and their admin email
//     query = `
//       SELECT vehicles.*, users.email AS admin_email
//       FROM vehicles
//       LEFT JOIN users ON vehicles.user_id = users.id
//     `;
//     if (role === "admin") {
//       query += ` WHERE vehicles.user_id = (SELECT id FROM users WHERE email = ?)`;
//       params.push(email);
//     }
//   } else {
//     return res.status(403).json({ message: "Unauthorized to view vehicles." });
//   }

//   db.query(query, params, (err, rows) => {
//     if (err) {
//       return res.status(500).json({ message: "Database error", error: err.message });
//     }
//     console.log("🚀 Vehicles Fetched:", rows); // ✅ Debugging
//     res.json(rows);
//   });
// });



router.get("/generate-report", authenticateUser, async (req, res) => {
  try {
    const { role, id } = req.user; // Get role & user ID from token

    let query;
    let params = [];

    if (role === "super_admin") {
      // ✅ Super Admin gets all vehicle records with admin emails
      query = `
        SELECT vehicles.*, users.email AS admin_email
        FROM vehicles
        LEFT JOIN users ON vehicles.user_id = users.id
      `;
    } else {
      // ✅ Admin gets only their own vehicle records
      query = `SELECT * FROM vehicles WHERE user_id = ?`;
      params = [id];
    }

    db.query(query, params, (err, rows) => {
      if (err) {
        return res.status(500).json({ message: "Database error", error: err.message });
      }
      res.json({ report: rows, message: "✅ Vehicle report generated successfully!" });
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});




// ✅ Get Single Vehicle for Editing
// ✅ Get Single Vehicle for Editing (Fixed)
router.get("/vehicle/:id", authenticateUser, (req, res) => {
  const { id } = req.params;
  const query = `SELECT * FROM vehicles WHERE id = ?`;

  db.query(query, [id], (err, rows) => {
    if (err) {
      return res.status(500).json({ message: "Database error", error: err.message });
    }
    if (rows.length === 0) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    res.json(rows[0]);
  });
});


// ✅ Update Vehicle
router.put("/update-vehicle/:id", authenticateUser, (req, res) => {
  const { id } = req.params;
  const {
    vehicle_type,
    plate_number,
    company,
    category,
    vehicle_color,
    vehicle_model,
    region,
    ChassisNumber,
    EngineNumber,
    RegistrationYear,
    WantedType // 🆕 New field
  } = req.body;

  const query = `
    UPDATE vehicles 
    SET vehicle_type=?, plate_number=?, company=?, category=?, vehicle_color=?, vehicle_model=?, region=?, ChassisNumber=?, EngineNumber=?, RegistrationYear=?, WantedType=?
    WHERE id=?
  `;

  db.query(
    query,
    [
      vehicle_type,
      plate_number,
      company,
      category,
      vehicle_color,
      vehicle_model,
      region,
      ChassisNumber,
      EngineNumber,
      RegistrationYear,
      WantedType || 'None', // 🆕 Default to 'None' if not provided
      id
    ],
    function (err) {
      if (err) {
        return res.status(500).json({ message: "Database error", error: err.message });
      }
      res.json({ message: "✅ Vehicle updated successfully!" });
    }
  );
});






router.delete("/delete-vehicle/:id", authenticateUser, async (req, res) => {
  const { id } = req.params;
  const { role, id: userId } = req.user; // Get role & user ID from token

  try {
    // Check if the vehicle exists
    db.query(`SELECT * FROM vehicles WHERE id = ?`, [id], (err, vehicle) => {
      if (err) return res.status(500).json({ message: "Database error", error: err.message });
      if (!vehicle) return res.status(404).json({ message: "Vehicle not found!" });

      // ✅ Super Admin can delete any vehicle, Admins can delete only their own
      if (role !== "super_admin" && vehicle.user_id !== userId) {
        return res.status(403).json({ message: "Access Denied! You can only delete your own records." });
      }

      // Delete Query
      db.query(`DELETE FROM vehicles WHERE id = ?`, [id], function (deleteErr) {
        if (deleteErr) return res.status(500).json({ message: "Error deleting vehicle data", error: deleteErr.message });

        res.json({ message: "✅ Vehicle deleted successfully!" });
      });
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});



// Assuming you already have your authentication middleware (authenticateUser) set up
router.post("/add-driver", authenticateUser, (req, res) => {
  const { person_id, license_type } = req.body;
  const admin_email = req.user.email; // From authentication

  const query = `
    INSERT INTO driver 
    (person_id, license_type, admin_email)
    VALUES (?, ?, ?)
  `;

  const values = [person_id, license_type, admin_email];

  db.query(query, values, (err, results) => {
    if (err) {
      console.error("Database Error:", err);
      
      let message = "Registration failed";
      if (err.code === 'ER_DUP_ENTRY') {
        message = "This person is already registered as a driver";
      } else if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        message = "Person ID not found in system";
      }
      
      return res.status(400).json({ success: false, message });
    }
    
    res.status(201).json({
      success: true,
      message: "Driver registered successfully",
      driver_id: results.insertId,
      registration_date: new Date() // Optional: Send back timestamp
    });
  });
});



router.get("/get-drivers", authenticateUser, (req, res) => {
  const query = `
  SELECT 
    d.id,
    d.person_id,
    d.license_type,
    d.admin_email,
    d.registration_date,
    p.person_name AS person_name,
    p.contact_no AS contact_number,
    p.address
  FROM driver d
  INNER JOIN person p ON d.person_id = p.person_id
  ORDER BY d.registration_date DESC
`;


  db.query(query, (err, results) => {
    if (err) {
      console.error("Database Error:", err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch drivers",
        error: err.message
      });
    }

    res.status(200).json({
      success: true,
      message: "All drivers retrieved successfully",
      count: results.length,
      drivers: results
    });
  });
});

router.delete("/delete-driver/:id", authenticateUser, (req, res) => {
  const driverId = req.params.id;
  const adminEmail = req.user.email; // From authentication

  // First check if driver exists
  const checkQuery = `
    SELECT d.id, p.person_name 
    FROM driver d
    INNER JOIN person p ON d.person_id = p.person_id
    WHERE d.id = ?
  `;

  db.query(checkQuery, [driverId], (checkErr, checkResults) => {
    if (checkErr) {
      console.error("Database Error:", checkErr);
      return res.status(500).json({ 
        success: false, 
        message: "Database operation failed",
        error: checkErr.code
      });
    }

    if (checkResults.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Driver not found"
      });
    }

    // Proceed with deletion
    const deleteQuery = `
      DELETE FROM driver 
      WHERE id = ? 
      AND admin_email = ? 
    `;

    db.query(deleteQuery, [driverId, adminEmail], (deleteErr, deleteResults) => {
      if (deleteErr) {
        console.error("Deletion Error:", deleteErr);
        return res.status(500).json({
          success: false,
          message: "Failed to delete driver",
          error: deleteErr.code
        });
      }

      if (deleteResults.affectedRows === 0) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized: You can only delete drivers you registered"
        });
      }

      res.status(200).json({
        success: true,
        message: "Driver deleted successfully",
        deletedDriver: {
          id: driverId,
          name: checkResults[0].person_name
        }
      });
    });
  });
});



router.get("/driver/by-person-id/:person_id", authenticateUser, (req, res) => {
  const { person_id } = req.params;

  const query = `
    SELECT * FROM driver 
    WHERE person_id = ?
  `;

  db.query(query, [person_id], (err, results) => {
    if (err) {
      console.error("Database Error:", err);
      return res.status(500).json({ success: false, message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }

    res.status(200).json(results[0]);
  });
});


router.put("/update-driver/:id", authenticateUser, async (req, res) => {
  try {
    const driverId = req.params.id;
    const updatedData = req.body;

    const {
      name, // frontend name
      nationality,
      cnic, // assuming this goes to person_id
      passport_id, // if using instead of CNIC
      license_type,
      address,
      entry_for,
      contact_number,
      date,
      time,
      stored_by,
      purpose,
      image,
    } = updatedData;

    const [result] = await db.promise().query(
      `UPDATE drivers SET 
        nationality = ?, 
        person_name = ?, 
        person_id = ?, 
        licence_type = ?, 
        address = ?, 
        contact_no = ?, 
        purpose = ?, 
        date = ?, 
        time = ?, 
        entry_for = ?, 
        image = ?, 
        user_id = ?
      WHERE id = ?`,
      [
        nationality,
        name,            // mapped to person_name
        cnic || passport_id, // mapped to person_id
        license_type,    // mapped to licence_type
        address,
        contact_number,  // mapped to contact_no
        purpose,
        date,
        time,
        entry_for,
        image,
        stored_by,       // mapped to user_id
        driverId,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Driver not found or not updated" });
    }

    res.status(200).json({ message: "✅ Driver updated successfully" });
    console.log("🛠 Updated Data:", updatedData);

  } catch (error) {
    console.error("❌ Error updating driver:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});
// Changed route to match frontend and check person table
// router.get("/person/verify/:personId", authenticateUser, (req, res) => {
//   const cleanPersonId = req.params.personId.replace(/\D/g, '');

//   // Query person table instead of drivers
//   const query = `
//     SELECT id FROM person
//     WHERE REPLACE(person_id, '-', '') = ?
//     LIMIT 1
//   `;

//   db.query(query, [cleanPersonId], (err, results) => {
//     if (err) {
//       console.error("Error checking person:", err.message);
//       return res.status(500).json({
//         success: false,
//         message: "Error checking person",
//         error: err.message,
//       });
//     }

//     // Return JSON object instead of raw boolean
//     res.status(200).json({ exists: !!results[0] });
//   });
// });
router.get("/person/verify/:personId", authenticateUser, (req, res) => {
  const cleanPersonId = req.params.personId.replace(/\D/g, '');

  // Step 1: Check in wantedperson table
  const wantedQuery = `
    SELECT WantedType, Comment 
    FROM wantedperson 
    WHERE REPLACE(PersonId, '-', '') = ?
    LIMIT 1
  `;

  db.query(wantedQuery, [cleanPersonId], (wantedErr, wantedResults) => {
    if (wantedErr) {
      console.error("Error checking wanted person:", wantedErr.message);
      return res.status(500).json({
        success: false,
        message: "Error checking wanted person",
        error: wantedErr.message,
      });
    }

    if (wantedResults.length > 0) {
      // Found in wantedperson, stop process and send details
      const { WantedType, Comment } = wantedResults[0];
      return res.status(403).json({
        success: false,
        wanted: true,
        message: "Person is wanted. Cannot proceed.",
        details: {
          WantedType,
          Comment
        }
      });
    }

    // Step 2: Check in person table
    const personQuery = `
      SELECT id FROM person
      WHERE REPLACE(person_id, '-', '') = ?
      LIMIT 1
    `;

    db.query(personQuery, [cleanPersonId], (personErr, personResults) => {
      if (personErr) {
        console.error("Error checking person:", personErr.message);
        return res.status(500).json({
          success: false,
          message: "Error checking person",
          error: personErr.message,
        });
      }

      return res.status(200).json({ exists: !!personResults[0] });
    });
  });
});


// router.delete("/delete-driver/:id", authenticateUser, (req, res) => {
//   const driverId = req.params.id;

//   const query = `DELETE FROM drivers WHERE id = ?`;

//   db.query(query, [driverId], (err, result) => {
//     if (err) {
//       console.error("❌ Error deleting driver:", err.message);
//       return res.status(500).json({
//         message: "Error deleting driver",
//         error: err.message,
//       });
//     }

//     if (result.affectedRows === 0) {
//       return res.status(404).json({
//         message: "Driver not found or already deleted",
//       });
//     }

//     res.status(200).json({
//       message: "✅ Driver deleted successfully",
//     });
//   });
// });
// Get a single driver by ID
// routes/driverRoutes.js or similar

router.get("/get-driver/:id", authenticateUser, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    let query = "";
    let queryParams = [];

    if (userRole === "super_admin") {
      // Super Admin can access any driver by ID
      query = "SELECT * FROM drivers WHERE id = ?";
      queryParams = [id];
    } else if (userRole === "admin") {
      // Admin can only access their own stored drivers
      query = "SELECT * FROM drivers WHERE id = ? AND user_id = ?";
      queryParams = [id, userId];
    } else {
      return res.status(403).json({ message: "❌ Unauthorized access!" });
    }

    const [rows] = await db.promise().query(query, queryParams);

    if (rows.length === 0) {
      return res.status(404).json({ message: "❌ Driver not found" });
    }

    res.status(200).json({
      message: "✅ Driver fetched successfully",
      data: rows[0],
    });
  } catch (err) {
    console.error("❌ Error fetching driver:", err.message);
    res.status(500).json({ message: "Error fetching driver", error: err.message });
  }
});



// Update driver
router.put("/update-driver/:id", authenticateUser, async (req, res) => {
  try {
    const driverId = req.params.id;
    const updatedData = req.body;

    const {
      name, // frontend name
      nationality,
      cnic, // assuming this goes to person_id
      passport_id, // if using instead of CNIC
      license_type,
      address,
   
      contact_number,
    
      stored_by,
      purpose,
      image,
    } = updatedData;

    const [result] = await db.promise().query(
      `UPDATE drivers SET 
        nationality = ?, 
        person_name = ?, 
        person_id = ?, 
        licence_type = ?, 
        address = ?, 
        contact_no = ?, 
        purpose = ?, 
       
        image = ?, 
        user_id = ?
      WHERE id = ?`,
      [
        nationality,
        name,            // mapped to person_name
        cnic || passport_id, // mapped to person_id
        license_type,    // mapped to licence_type
        address,
        contact_number,  // mapped to contact_no
        purpose,
       
        image,
        stored_by,       // mapped to user_id
        driverId,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Driver not found or not updated" });
    }

    res.status(200).json({ message: "✅ Driver updated successfully" });
  } catch (error) {
    console.error("❌ Error updating driver:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});


// router.post("/addpass", authenticateUser, (req, res) => {
//   console.log("📥 Received Person Data:", req.body); // Debugging line

//   const {
//     nationality,
//     person_name,
//     person_id,
//     address,
//     contact_no,
//     purpose,
//     image,
//     FatherName, // New field
//     District,   // New field
//     pata,
//     age,       // New field
//     WantedType  // Added field for WantedType
//   } = req.body;

//   const user_id = req.user.id; // Get user ID from authenticated token

//   // Fetch the admin's email based on the user_id
//   const getAdminEmailQuery = `SELECT email FROM users WHERE id = ?`;

//   db.query(getAdminEmailQuery, [user_id], (err, result) => {
//     if (err) {
//       console.error("❌ Error fetching admin email:", err.message);
//       return res.status(500).json({
//         message: "Error fetching admin email",
//         error: err.message,
//       });
//     }

//     if (result.length === 0) {
//       return res.status(400).json({ message: "❌ Admin not found!" });
//     }

//     const admin_email = result[0].email; // Get the admin email

//     // Now insert the person data including the new fields and admin email
//     const insertQuery = `
//       INSERT INTO person (
//         nationality, person_name, person_id, address, contact_no,
//         purpose, image, user_id, admin_email, FatherName, District, pata, WantedType , age
//       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)
//     `;

//     db.query(
//       insertQuery,
//       [
//         nationality,
//         person_name,
//         person_id,
//         address,
//         contact_no,
//         purpose,
//         image,
//         user_id,
//         admin_email, // Insert the admin email
//         FatherName,  // Insert FatherName
//         District,    // Insert District
//         pata,        // Insert pata
//     WantedType || 'None' ,// 🆕 Ensure default is 'None' if not sent
//         age  // Insert WantedType
//       ],
//       function (err, result) {
//         if (err) {
//           console.error("❌ Error inserting person data:", err.message);
//           return res.status(500).json({
//             message: "Error inserting person data",
//             error: err.message,
//           });
//         }

//         res.status(201).json({
//           message: "✅ Person data stored successfully",
//           person_id: result.insertId,
//         });
//       }
//     );
//   });
// });

router.post("/addpass", authenticateUser, (req, res) => {
  console.log("📥 Received Person Data:", req.body);

  const {
    nationality,
    person_name,
    person_id,
    address,
    contact_no,
    purpose,
    image,
    FatherName,
    District,
    pata,
    age,
    WantedType,
    Gender,
    registration_datetime // ✅ New datetime field
  } = req.body;

  const user_id = req.user.id;

  const getAdminEmailQuery = `SELECT email FROM users WHERE id = ?`;

  db.query(getAdminEmailQuery, [user_id], (err, result) => {
    if (err) {
      console.error("❌ Error fetching admin email:", err.message);
      return res.status(500).json({
        message: "Error fetching admin email",
        error: err.message,
      });
    }

    if (result.length === 0) {
      return res.status(400).json({ message: "❌ Admin not found!" });
    }

    const admin_email = result[0].email;

    const insertQuery = `
      INSERT INTO person (
        nationality, person_name, person_id, address, contact_no,
        purpose, image, user_id, admin_email,
        FatherName, District, pata, WantedType, age, Gender, registration_datetime
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
      insertQuery,
      [
        nationality,
        person_name,
        person_id,
        address,
        contact_no,
        purpose,
        image,
        user_id,
        admin_email,
        FatherName,
        District,
        pata,
        WantedType || 'None',
        age,
        Gender || 'Male',
        registration_datetime || new Date().toISOString().slice(0, 19).replace("T", " ") // ✅ Fallback to now
      ],
      function (err, result) {
        if (err) {
          console.error("❌ Error inserting person data:", err.message);
          return res.status(500).json({
            message: "Error inserting person data",
            error: err.message,
          });
        }

        res.status(201).json({
          message: "✅ Person data stored successfully",
          person_id: result.insertId,
        });
      }
    );
  });
});





router.get("/passengers", authenticateUser, (req, res) => {
  const userId = req.user.id; // Get user ID from the authenticated token
  const userRole = req.user.role; // Get user role from the authenticated token

  let query = '';
  let queryParams = [];

  if (userRole === 'super_admin' || userRole === 'admin') {
    // Super Admin: Get all passengers with their admin's email
    query = `
      SELECT person.*, users.email as admin_email
      FROM person
      LEFT JOIN users ON person.user_id = users.id
    `;
  }

  db.query(query, queryParams, (err, results) => {
    if (err) {
      console.error("❌ Error fetching person data:", err.message);
      return res.status(500).json({
        message: "Error fetching person data",
        error: err.message,
      });
    }

    res.status(200).json({
      message: "✅ Person data fetched successfully",
      data: results, // Contains passengers data, including admin_email if super_admin
    });
  });
});

// Check if person exists
// Check if person exists with authorization
router.get("/person/verify/:person_id", authenticateUser, (req, res) => {
  const personId = req.params.person_id;
  const { role, id: userId } = req.user;

  if (role === 'super_admin' || role === 'admin') {
    const query = `
      SELECT * FROM person 
      WHERE person_id = ? ${role === 'admin' ? 'AND user_id = ?' : ''}
    `;
    const queryParams = role === 'admin' ? [personId, userId] : [personId];

    db.query(query, queryParams, (err, results) => {
      if (err) {
        console.error("❌ Error verifying person:", err.message);
        return res.status(500).json({
          message: "Error verifying person",
          error: err.message,
        });
      }

      if (results.length > 0) {
        return res.status(200).json({
          message: "✅ Person verified",
          exists: true,
          person: results[0],
        });
      } else {
        return res.status(404).json({
          message: "❌ Person not found",
          exists: false,
        });
      }
    });
  } else {
    return res.status(403).json({ message: "❌ Unauthorized access!" });
  }
});

router.put("/update-passenger/:id", authenticateUser, async (req, res) => {
  const { id } = req.params;
  const {
    nationality,
    person_name,
    person_id,
    address,
    contact_no,
    purpose,
    image,
    FatherName,
    District,
    age,
    pata,
    WantedType // ← This comment is OK (it's in JS, not SQL)
  } = req.body;

  try {
    const [result] = await db
      .promise()
      .query(
        `UPDATE person SET
          nationality = ?,
          person_name = ?,
          person_id = ?,
          address = ?,
          contact_no = ?,
          purpose = ?,
          image = ?,
          FatherName = ?,
          age = ?,
          District = ?,
          pata = ?,
          WantedType = ?
        WHERE id = ?`,
        [
          nationality,
          person_name,
          person_id,
          address,
          contact_no,
          purpose,
          image,
          FatherName,
          age,
          District,
          pata,
          WantedType,  // ← This comment is fine (outside SQL string)
          id
        ]
      );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Passenger not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Passenger updated successfully",
      data: result
    });
  } catch (err) {
    console.error("Error updating passenger:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message
    });
  }
});


router.delete("/deletepass/:id", authenticateUser, async (req, res) => {
  const personId = req.params.id; // Changed variable name to match parameter
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    // First check if record exists
    const [checkResult] = await db.promise().query(
      `SELECT id FROM person WHERE id = ?`,
      [personId]
    );

    if (checkResult.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Person not found"
      });
    }

    // Delete operation with permission check
    const [deleteResult] = await db.promise().query(
      `DELETE FROM person 
       WHERE id = ? 
       AND (user_id = ? OR ? = 'super_admin')`, // Allow owner or super admin
      [personId, userId, userRole]
    );

    if (deleteResult.affectedRows === 0) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized deletion attempt"
      });
    }

    res.status(200).json({
      success: true,
      message: "Person deleted successfully"
    });

  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message
    });
  }
}); 




// this api for all list 

// GET API to verify a vehicle and check if it's already marked as wanted
// VERIFY vehicle
router.get("/wantedvehicle/verify/:vehicleId", authenticateUser, async (req, res) => {
  const vehicleId = req.params.vehicleId;

  try {
    // Check if already in wantedvehicle table
    const [wantedRows] = await db.promise().query(
      `SELECT WantedType,  Comment FROM wantedvehicle WHERE VehicleId = ? LIMIT 1`,
      [vehicleId]
    );

    if (wantedRows.length > 0) {
      return res.status(200).json({
        success: true,
        isAlreadyWanted: true,
        data: wantedRows[0],
      });
    }

    // Fallback: check in vehicles table
    const [vehicleRows] = await db.promise().query(
      `SELECT WantedType FROM vehicles WHERE plate_number = ? LIMIT 1`,
      [vehicleId]
    );

    if (vehicleRows.length > 0) {
      return res.status(200).json({
        success: true,
        isAlreadyWanted: false,
        data: {
          WantedType: vehicleRows[0].WantedType,
        },
      });
    } else {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

  } catch (err) {
    console.error("❌ Error verifying vehicle:", err.message);
    return res.status(500).json({
      success: false,
      message: "Database error",
      error: err.message,
    });
  }
});
//after time >





// // POST API to store wanted vehicle record
// POST wantedvehicle
// router.post("/wantedvehicle", authenticateUser, async (req, res) => {
//   const { vehicleId, wantedType, dateTime, comment } = req.body;
//   const user_id = req.user.id;

//   if (!vehicleId || !wantedType || !dateTime || !comment) {
//     return res.status(400).json({ error: "All fields are required." });
//   }

//   try {
//     const [userRows] = await db.promise().query(`SELECT email FROM users WHERE id = ?`, [user_id]);
//     if (userRows.length === 0) {
//       return res.status(404).json({ error: "Admin not found." });
//     }

//     const Admin_email = userRows[0].email;

//     // Check if already exists
//     const [existingRows] = await db.promise().query(
//       `SELECT id FROM wantedvehicle WHERE VehicleId = ?`,
//       [vehicleId]
//     );

//     if (existingRows.length > 0) {
//       // Update
//       await db.promise().query(
//         `UPDATE wantedvehicle
//          SET WantedType = ?, DateTime = ?, Comment = ?, Admin_email = ?
//          WHERE VehicleId = ?`,
//         [wantedType, new Date(dateTime), comment, Admin_email, vehicleId]
//       );

//       return res.status(200).json({
//         message: "✅ Existing wanted vehicle record updated.",
//         updated: true,
//         vehicleId
//       });
//     } else {
//       // Insert
//       const [insertResult] = await db.promise().query(
//         `INSERT INTO wantedvehicle (VehicleId, WantedType, DateTime, Comment, Admin_email)
//          VALUES (?, ?, ?, ?, ?)`,
//         [vehicleId, wantedType, new Date(dateTime), comment, Admin_email]
//       );

//       return res.status(201).json({
//         message: "✅ New wanted vehicle data stored.",
//         inserted: true,
//         id: insertResult.insertId,
//         vehicleId
//       });
//     }

//   } catch (err) {
//     console.error("❌ Error handling wantedvehicle:", err.message);
//     return res.status(500).json({ error: "Database error." });
//   }
// });
router.post("/wantedvehicle", authenticateUser, async (req, res) => {
  const { vehicleId, wantedType, dateTime, comment } = req.body;
  const user_id = req.user.id;

  if (!vehicleId || !wantedType || !dateTime || !comment) {
    return res.status(400).json({ error: "All fields are required." });
  }

  try {
    const [userRows] = await db.promise().query(`SELECT email FROM users WHERE id = ?`, [user_id]);
    if (userRows.length === 0) {
      return res.status(404).json({ error: "Admin not found." });
    }

    const Admin_email = userRows[0].email;

    // Check if already exists
    const [existingRows] = await db.promise().query(
      `SELECT id FROM wantedvehicle WHERE VehicleId = ?`,
      [vehicleId]
    );

    if (existingRows.length > 0) {
      // Update (🚫 Removed new Date())
      await db.promise().query(
        `UPDATE wantedvehicle
         SET WantedType = ?, DateTime = ?, Comment = ?, Admin_email = ?
         WHERE VehicleId = ?`,
        [wantedType, dateTime, comment, Admin_email, vehicleId]
      );

      return res.status(200).json({
        message: "✅ Existing wanted vehicle record updated.",
        updated: true,
        vehicleId
      });
    } else {
      // Insert (🚫 Removed new Date())
      const [insertResult] = await db.promise().query(
        `INSERT INTO wantedvehicle (VehicleId, WantedType, DateTime, Comment, Admin_email)
         VALUES (?, ?, ?, ?, ?)`,
        [vehicleId, wantedType, dateTime, comment, Admin_email]
      );

      return res.status(201).json({
        message: "✅ New wanted vehicle data stored.",
        inserted: true,
        id: insertResult.insertId,
        vehicleId
      });
    }

  } catch (err) {
    console.error("❌ Error handling wantedvehicle:", err.message);
    return res.status(500).json({ error: "Database error." });
  }
});





router.get("/wantedvehicle/all", (req, res) => {
  const query = `
    SELECT 
      w.*, 
      v.plate_number, 
      v.vehicle_type, 
      v.company, 
      v.category, 
      v.region,
      wt.Details AS WantedTypeDetails
    FROM wantedvehicle w
    JOIN vehicles v ON w.VehicleId = v.plate_number
    JOIN wanted wt ON w.WantedType = wt.WantedType
    ORDER BY w.DateTime DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error("❌ Error fetching wanted vehicles:", err.message);
      return res.status(500).json({
        success: false,
        message: "Error fetching wanted vehicles",
      });
    }

    res.status(200).json({
      success: true,
      data: results,
    });
  });
});







// GET /api/person/:id
router.get("/person/verify/:personId", authenticateUser, (req, res) => {
  const personId = req.params.personId;

  if (!personId || personId.trim() === "") {
    return res.status(400).json({
      success: false,
      message: "Person ID is required"
    });
  }

  const query = `
    SELECT p.person_id, w.WantedType 
    FROM person p
    LEFT JOIN wanted w ON p.person_id = w.person_id
    WHERE p.person_id = ?
    LIMIT 1
  `;

  db.query(query, [personId], (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({
        success: false,
        message: "Error accessing person database",
        error: err.message
      });
    }

    if (results.length === 0) {
      return res.status(200).json({
        success: false,
        message: "Person not found in system"
      });
    }

    const wantedType = results[0].WantedType || 'None';
    return res.status(200).json({
      success: true,
      message: "Person verification successful",
      personId: results[0].person_id,
      wantedType: wantedType
    });
  });
});

// router.get("/person/verify/:personId", authenticateUser, (req, res) => {
//   const personId = req.params.personId;

//   // Validate input
//   if (!personId || personId.trim() === "") {
//     return res.status(400).json({
//       success: false,
//       message: "Person ID is required",
//     });
//   }

//   // SQL query (case-sensitive column names)
//   const query = `
//     SELECT 
//       person_id, 
//       WantedType  -- Ensure this matches your database column name exactly
//     FROM person
//     WHERE person_id = ?
//     LIMIT 1
//   `;

//   // Execute query
//   db.query(query, [personId], (err, results) => {
//     if (err) {
//       console.error("Database error:", err.message);
//       return res.status(500).json({
//         success: false,
//         message: "Internal server error",
//         error: err.message
//       });
//     }

//     // Handle no results
//     if (results.length === 0) {
//       return res.status(404).json({
//         exists: false,
//         success: false,
//         message: "Person not found in the system"
//       });
//     }

//     // Extract wanted type (with fallback to 'None')
//     const personData = results[0];
//     const wantedType = personData.WantedType || 'None';

//     // Successful response
//     res.status(200).json({
//       exists: true,
//       success: true,
//       message: "Person verification successful",
//       personId: personData.person_id,
//       WantedType: wantedType  // Case-sensitive key name
//     });
//   });
// });



router.get("/wantedperson/verify/:personId", authenticateUser, async (req, res) => {
  const personId = req.params.personId;

  try {
    // Step 1: Check in wantedperson table
    const [wantedRows] = await db.promise().query(
      `SELECT WantedType, Comment FROM wantedperson WHERE PersonId = ? LIMIT 1`,
      [personId]
    );

    if (wantedRows.length > 0) {
      return res.status(200).json({
        success: true,
        isAlreadyWanted: true,
        message: "Person already exists in wanted list",
        data: wantedRows[0], // includes WantedType, DateTime, Comment
      });
    }

    // Step 2: If not in wantedperson, fallback to person table
    const [personRows] = await db.promise().query(
      `SELECT WantedType FROM person WHERE person_id = ? LIMIT 1`,
      [personId]
    );

    if (personRows.length > 0) {
      return res.status(200).json({
        success: true,
        isAlreadyWanted: false,
        message: "Person verified (not yet added to wanted list)",
        data: {
          WantedType: personRows[0].WantedType,
        },
      });
    } else {
      return res.status(404).json({
        success: false,
        message: "Person not found",
      });
    }

  } catch (err) {
    console.error("❌ Error verifying person:", err.message);
    return res.status(500).json({
      success: false,
      message: "Database error",
      error: err.message,
    });
  }
});


router.post('/wantedperson', authenticateUser, async (req, res) => {
  const { personId, wantedType, dateTime, comment } = req.body;
  const user_id = req.user.id;

  if (!personId || !wantedType || !dateTime || !comment) {
    return res.status(400).json({ error: 'PersonId, WantedType, DateTime, and Comment are required.' });
  }

  try {
    // Get admin email
    const [userRows] = await db.promise().query(`SELECT email FROM users WHERE id = ?`, [user_id]);

    if (userRows.length === 0) {
      return res.status(404).json({ error: 'Admin not found.' });
    }

    const Admin_email = userRows[0].email;

    // Check if person already exists in wantedperson
    const [existingRows] = await db.promise().query(
      `SELECT id FROM wantedperson WHERE PersonId = ?`,
      [personId]
    );

    if (existingRows.length > 0) {
      // Person already exists - update the record
      const [updateResult] = await db.promise().query(
        `UPDATE wantedperson
         SET WantedType = ?, DateTime = ?, Comment = ?, Admin_email = ?
         WHERE PersonId = ?`,
        [wantedType, new Date(dateTime), comment, Admin_email, personId]
      );

      return res.status(200).json({
        message: '✅ Existing wanted person record updated.',
        updated: true,
        personId
      });
    } else {
      // Person does not exist - insert new
      const [insertResult] = await db.promise().query(
        `INSERT INTO wantedperson (PersonId, WantedType, DateTime, Comment, Admin_email)
         VALUES (?, ?, ?, ?, ?)`,
        [personId, wantedType, new Date(dateTime), comment, Admin_email]
      );

      return res.status(201).json({
        message: '✅ New wanted person data stored.',
        inserted: true,
        id: insertResult.insertId,
        personId
      });
    }

  } catch (err) {
    console.error('❌ Error handling wantedperson:', err.message);
    res.status(500).json({ error: 'Database error.' });
  }
});



// router.post('/wantedperson', authenticateUser, async (req, res) => {
//   const { personId, wantedType, dateTime, comment } = req.body;
//   const user_id = req.user.id; // From token

//   // Step 1: Validate required fields
//   if (!personId || !wantedType || !dateTime || !comment) {
//     return res.status(400).json({ error: 'PersonId, WantedType, DateTime, and Comment are required.' });
//   }

//   try {
//     // Step 2: Get admin_email from users table
//     const [userRows] = await db.promise().query(`SELECT email FROM users WHERE id = ?`, [user_id]);

//     if (userRows.length === 0) {
//       return res.status(404).json({ error: 'Admin not found.' });
//     }

//     const Admin_email = userRows[0].email;

//     // Step 3: Insert into wantedperson table
//     const sql = `
//       INSERT INTO wantedperson (PersonId, WantedType, DateTime, Comment, Admin_email)
//       VALUES (?, ?, ?, ?, ?)
//     `;

//     const [result] = await db.promise().query(sql, [
//       personId,
//       wantedType,
//       new Date(dateTime), // ensure valid MySQL format
//       comment,
//       Admin_email
//     ]);

//     res.status(201).json({
//       message: '✅ Wanted person data stored successfully.',
//       data: {
//         id: result.insertId,
//         personId,
//         wantedType,
//         dateTime,
//         comment,
//         Admin_email
//       }
//     });
//   } catch (err) {
//     console.error('❌ Error inserting wantedperson record:', err.message);
//     res.status(500).json({ error: 'Database error.' });
//   }
// });

// router.get('/wantedperson', (req, res) => {
//   const sql = `SELECT * FROM wantedperson`;

//   db.query(sql, (err, result) => {
//     if (err) {
//       console.error('❌ Error fetching wantedperson records:', err.message);
//       return res.status(500).json({ error: 'Database error.' });
//     }
//     res.status(200).json({
//       message: '✅ Wanted person data retrieved successfully.',
//       data: result
//     });
//   });
// });

router.get('/wantedperson', (req, res) => {
  const sql = `
    SELECT 
      wp.*, 
      p.person_name, 
      p.image, 
      w.Details AS WantedTypeDetails
    FROM wantedperson wp
    JOIN person p ON wp.PersonId = p.person_id
    JOIN wanted w ON wp.WantedType = w.WantedType
    ORDER BY wp.DateTime DESC
  `;

  db.query(sql, (err, result) => {
    if (err) {
      console.error('❌ Error fetching wantedperson records:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
    res.status(200).json({
      message: '✅ Wanted person data retrieved successfully.',
      data: result
    });
  });
});




//alerts : 
// In routes/auth.js or similar

// In your routes file (e.g., routes/auth.js)



// Wanted Vehicle Check API

router.get("/vehicle/check-wanted/:plateNumber", authenticateUser, (req, res) => {
  const plateNumber = req.params.plateNumber;
  const normalizedPlate = plateNumber.replace(/[\s-]/g, '').toUpperCase();

  // First check in wantedvehicle table
  const wantedQuery = `
    SELECT VehicleId, WantedType, Comment, DateTime 
    FROM wantedvehicle 
    WHERE VehicleId = ? OR REPLACE(REPLACE(VehicleId, ' ', ''), '-', '') = ?
    LIMIT 1
  `;

  db.query(wantedQuery, [normalizedPlate, normalizedPlate], (wantedErr, wantedResults) => {
    if (wantedErr) {
      console.error("Wanted vehicle check error:", wantedErr);
      return res.status(500).json({
        success: false,
        message: "Error checking wanted vehicle database"
      });
    }

    if (wantedResults.length > 0) {
      return res.status(200).json({
        success: true,
        isWanted: true,
        wantedType: wantedResults[0].WantedType,
        comment: wantedResults[0].Comment,
        details: wantedResults[0]
      });
    }

    // If not in wanted list, check regular vehicles table
    const vehicleQuery = `
      SELECT * FROM vehicles 
      WHERE plate_number = ? OR REPLACE(REPLACE(plate_number, ' ', ''), '-', '') = ?
      LIMIT 1
    `;

    db.query(vehicleQuery, [normalizedPlate, normalizedPlate], (vehicleErr, vehicleResults) => {
      if (vehicleErr) {
        console.error("Vehicle check error:", vehicleErr);
        return res.status(500).json({
          success: false,
          message: "Error checking vehicle database"
        });
      }

      if (vehicleResults.length > 0) {
        return res.status(200).json({
          success: true,
          isWanted: false,
          details: vehicleResults[0]
        });
      }

      return res.status(200).json({
        success: false,
        message: "Vehicle not found in system"
      });
    });
  });
});

router.get("/person/check-wanted/:personId", authenticateUser, (req, res) => {
  const personId = req.params.personId;
  const cleanPersonId = personId.replace(/\D/g, '');

  // First check in wantedperson table
  const wantedQuery = `
    SELECT PersonId, WantedType, Comment, DateTime 
    FROM wantedperson 
    WHERE PersonId = ? OR REPLACE(PersonId, '-', '') = ?
    LIMIT 1
  `;

  db.query(wantedQuery, [cleanPersonId, cleanPersonId], (wantedErr, wantedResults) => {
    if (wantedErr) {
      console.error("Wanted person check error:", wantedErr);
      return res.status(500).json({
        success: false,
        message: "Error checking wanted person database"
      });
    }

    if (wantedResults.length > 0) {
      return res.status(200).json({
        success: true,
        isWanted: true,
        wantedType: wantedResults[0].WantedType,
        comment: wantedResults[0].Comment,
        details: wantedResults[0]
      });
    }

    // If not in wanted list, check regular person table
    const personQuery = `
      SELECT * FROM person 
      WHERE person_id = ? OR REPLACE(person_id, '-', '') = ?
      LIMIT 1
    `;

    db.query(personQuery, [cleanPersonId, cleanPersonId], (personErr, personResults) => {
      if (personErr) {
        console.error("Person check error:", personErr);
        return res.status(500).json({
          success: false,
          message: "Error checking person database"
        });
      }

      if (personResults.length > 0) {
        return res.status(200).json({
          success: true,
          isWanted: false,
          details: personResults[0]
        });
      }

      return res.status(200).json({
        success: false,
        message: "Person not found in system"
      });
    });
  });
});
router.get("/person/check-wanteded/:personId", authenticateUser, (req, res) => {
  const personId = req.params.personId;
  const cleanPersonId = personId.replace(/\D/g, '');

  // Step 1: Check in wantedperson table
  const wantedQuery = `
    SELECT PersonId, WantedType, Comment, DateTime 
    FROM wantedperson 
    WHERE PersonId = ? OR REPLACE(PersonId, '-', '') = ?
    LIMIT 1
  `;

  db.query(wantedQuery, [cleanPersonId, cleanPersonId], (wantedErr, wantedResults) => {
    if (wantedErr) {
      console.error("Wanted person check error:", wantedErr);
      return res.status(500).json({
        success: false,
        message: "Error checking wanted person database"
      });
    }

    // If person is found in wantedperson table
    if (wantedResults.length > 0) {
      return res.status(200).json({
        success: true,
        isWanted: true,
        wantedType: wantedResults[0].WantedType,
        comment: wantedResults[0].Comment,
        details: wantedResults[0]
      });
    }

    // Step 2: Not wanted, check in driver table
    const driverQuery = `
      SELECT * FROM driver 
      WHERE person_id = ? OR REPLACE(person_id, '-', '') = ?
      LIMIT 1
    `;

    db.query(driverQuery, [cleanPersonId, cleanPersonId], (driverErr, driverResults) => {
      if (driverErr) {
        console.error("Driver check error:", driverErr);
        return res.status(500).json({
          success: false,
          message: "Error checking driver database"
        });
      }

      if (driverResults.length > 0) {
        return res.status(200).json({
          success: true,
          isWanted: false,
          isDriver: true,
          message: "Driver verified",
          details: driverResults[0]
        });
      }

      return res.status(200).json({
        success: false,
        isWanted: false,
        isDriver: false,
        message: "Driver not found in system"
      });
    });
  });
});



// wanted to unwanted 

// Route: GET /api/wantedvehicle/:vehicleId

// API route: /api/auth/unwantedvehicle/:vehicleId
router.get("/unwantedvehicle/:vehicleId", (req, res) => {
  const vehicleId = req.params.vehicleId;
  const normalizedPlate = vehicleId.replace(/[\s-]/g, '').toUpperCase();

  const wantedQuery = `
    SELECT VehicleId, WantedType, Comment, DateTime 
    FROM wantedvehicle 
    WHERE VehicleId = ? OR REPLACE(REPLACE(VehicleId, ' ', ''), '-', '') = ?
    LIMIT 1
  `;

  db.query(wantedQuery, [normalizedPlate, normalizedPlate], (err, results) => {
    if (err) {
      console.error("Error checking wanted vehicle:", err);
      return res.status(500).json({
        success: false,
        message: "Internal server error while checking wantedvehicle table."
      });
    }

    if (results.length > 0) {
      const data = {
        vehicleId: results[0].VehicleId,
        WantedType: results[0].WantedType,
        Comment: results[0].Comment,
        DateTime: results[0].DateTime
      };

      return res.status(200).json({
        success: true,
        data
      });
    } else {
      return res.status(404).json({
        success: false,
        message: "No wanted vehicle found with this Vehicle ID."
      });
    }
  });
});


router.post("/unwantedvehicle", authenticateUser, (req, res) => {
  const user = req.user; // from JWT middleware: { id, email, role, approved }

  const {
    VehicleId,
    WantedType,
    Comment,
    RemovalReason, // ✅ renamed from removeReason
  } = req.body;

  // Validation
  if (!VehicleId || !WantedType) {
    return res
      .status(400)
      .json({ message: "VehicleId and WantedType are required." });
  }

  const isSuperAdmin = user.role === "SuperAdmin" && user.approved === 1;
  const approved = isSuperAdmin ? 1 : 0;
  const approvedBy = isSuperAdmin ? user.email : null;
  const removedBy = user.email;

  const sql = `
    INSERT INTO unwantedvehicle 
      (VehicleId, WantedType, Comment, Reason, RemovedBy, ApprovedBy, Approved, DateTime)
    VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
  `;

  db.query(
    sql,
    [
      VehicleId,
      WantedType,
      Comment || "",
      RemovalReason || "", // ✅ store into Reason column in DB
      removedBy,
      approvedBy,
      approved,
    ],
    (err, result) => {
      if (err) {
        console.error("DB Insert Error:", err);
        return res.status(500).json({ message: "Database insert error." });
      }

      if (isSuperAdmin) {
        return res
          .status(201)
          .json({ message: "Vehicle removal updated successfully and approved." });
      } else {
        return res
          .status(201)
          .json({ message: "Request submitted for SuperAdmin approval." });
      }
    }
  );
}); 

router.get("/pending-unwanted-vehicles", authenticateUser, authorizeSuperAdmin, (req, res) => {
  db.query(
    "SELECT * FROM unwantedvehicle WHERE Approved = FALSE",
    (err, rows) => {
      if (err) {
        console.error("❌ Error fetching unwanted vehicle records:", err);
        return res.status(500).json({ message: "Error fetching records." });
      }

      if (rows.length === 0) {
        return res.status(404).json({ message: "No pending records found." });
      }

      res.json({
        message: "✅ Pending unwanted vehicle records fetched successfully.",
        pendingRecords: rows,
      });
    }
  );
});

router.put("/approve-unwanted-vehicle/:id", authenticateUser, authorizeSuperAdmin, (req, res) => {
  const id = req.params.id;
  const approvedBy = req.user.email;

  db.query("SELECT VehicleId FROM unwantedvehicle WHERE id = ?", [id], (err, rows) => {
    if (err) return res.status(500).json({ message: "Error fetching record." });
    if (rows.length === 0) return res.status(404).json({ message: "Record not found." });

    const vehicleId = rows[0].VehicleId;

    db.query(
      "UPDATE unwantedvehicle SET Approved = 1, ApprovedBy = ? WHERE id = ?",
      [approvedBy, id],
      (err, result) => {
        if (err) return res.status(500).json({ message: "Error approving record." });
        if (result.affectedRows === 0) return res.status(404).json({ message: "Record not found." });

        db.query("DELETE FROM wantedvehicle WHERE VehicleId = ?", [vehicleId], (err) => {
          if (err) return res.status(500).json({ message: "Error deleting from wantedvehicle." });
          res.json({ message: "Record approved and removed from wantedvehicle successfully." });
        });
      }
    );
  });
});

router.delete("/delete-unwanted-vehicle/:id", authenticateUser, authorizeSuperAdmin, (req, res) => {
  const id = req.params.id;

  db.query(
    `DELETE FROM unwantedvehicle WHERE id = ?`,
    [id],
    (err, result) => {
      if (err) {
        console.error("Error deleting record:", err);
        return res.status(500).json({ message: "Error deleting record." });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Record not found." });
      }
      res.json({ message: "Record deleted successfully." });
    }
  );
});
 

// /unwantedperson 

router.get("/unwantedperson/verify/:personId", authenticateUser, (req, res) => {
  const personId = req.params.personId;
  const cleanPersonId = personId.replace(/\D/g, '');

  const query = `
    SELECT PersonId, WantedType, Comment, DateTime 
    FROM wantedperson 
    WHERE PersonId = ? OR REPLACE(PersonId, '-', '') = ?
    LIMIT 1
  `;

  db.query(query, [cleanPersonId, cleanPersonId], (err, results) => {
    if (err) {
      console.error("❌ Error checking wantedperson:", err.message);
      return res.status(500).json({
        success: false,
        message: "Database error during wanted check",
      });
    }

    if (results.length > 0) {
      return res.status(200).json({
        success: true,
        isUnwanted: true,
        wantedType: results[0].WantedType,
                DateTime: results[0].DateTime,

        comment: results[0].Comment,

        details: results[0],
      });
    }

    // ❌ Do not check person table — only report error if not found in wantedperson
    return res.status(404).json({
      success: false,
      message: "Person not found in wanted list",
    });
  });
});
router.post("/unwantedperson", authenticateUser, (req, res) => {
  const { PersonId, WantedType, Comment, Reason } = req.body;
  const RemovedBy = req.user.email || req.user.username; // from token

  if (!PersonId || !Reason) {
    return res.status(400).json({
      success: false,
      message: "PersonId and Reason are required",
    });
  }

  const insertQuery = `
    INSERT INTO unwantedperson 
    (PersonId, WantedType, Comment, Reason, RemovedBy, Approved) 
    VALUES (?, ?, ?, ?, ?, false)
  `;

  db.query(
    insertQuery,
    [PersonId, WantedType || "None", Comment || "", Reason, RemovedBy],
    (err, result) => {
      if (err) {
        console.error("❌ Error inserting into unwantedperson:", err.message);
        return res.status(500).json({
          success: false,
          message: "Database error during insert",
        });
      }

      return res.status(201).json({
        success: true,
        message:
          "Request submitted successfully. Pending approval by super admin.",
        insertedId: result.insertId,
      });
    }
  );
});
// Get all pending unwanted persons for superadmin approval
router.get(
  "/pending-unwanted-persons",
  authenticateUser,
  authorizeSuperAdmin,
  (req, res) => {
    db.query(
      "SELECT * FROM unwantedperson WHERE Approved = FALSE",
      (err, rows) => {
        if (err) {
          console.error("❌ Error fetching unwanted person records:", err);
          return res.status(500).json({ message: "Error fetching records." });
        }

        if (rows.length === 0) {
          return res.status(404).json({ message: "No pending records found." });
        }

        res.json({
          message: "✅ Pending unwanted person records fetched successfully.",
          pendingRecords: rows,
        });
      }
    );
  }
);

// Approve unwanted person request, remove from wantedperson table as well
router.put(
  "/approve-unwanted-person/:id",
  authenticateUser,
  authorizeSuperAdmin,
  (req, res) => {
    const id = req.params.id;
    const approvedBy = req.user.email;

    // Find the PersonId from unwantedperson by id
    db.query("SELECT PersonId FROM unwantedperson WHERE id = ?", [id], (err, rows) => {
      if (err) {
        console.error("❌ Error fetching record:", err);
        return res.status(500).json({ message: "Error fetching record." });
      }
      if (rows.length === 0) {
        return res.status(404).json({ message: "Record not found." });
      }

      const personId = rows[0].PersonId;

      // Update unwantedperson record as approved
      db.query(
        "UPDATE unwantedperson SET Approved = 1, ApprovedBy = ? WHERE id = ?",
        [approvedBy, id],
        (err, result) => {
          if (err) {
            console.error("❌ Error approving record:", err);
            return res.status(500).json({ message: "Error approving record." });
          }
          if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Record not found." });
          }

          // Delete from wantedperson table
          db.query("DELETE FROM wantedperson WHERE PersonId = ?", [personId], (err) => {
            if (err) {
              console.error("❌ Error deleting from wantedperson:", err);
              return res.status(500).json({ message: "Error deleting from wantedperson." });
            }
            res.json({
              message: "Record approved and removed from wantedperson successfully.",
            });
          });
        }
      );
    });
  }
);

// Reject unwanted person request (delete from unwantedperson table)
router.delete(
  "/reject-unwanted-person/:id",
  authenticateUser,
  authorizeSuperAdmin,
  (req, res) => {
    const id = req.params.id;

    db.query("DELETE FROM unwantedperson WHERE id = ?", [id], (err, result) => {
      if (err) {
        console.error("❌ Error deleting record:", err);
        return res.status(500).json({ message: "Error deleting record." });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Record not found." });
      }
      res.json({ message: "Record rejected and deleted successfully." });
    });
  }
);



// password change option > 
// In your auth routes file
router.put("/change-password", (req, res) => {
  const { email, oldPassword, newPassword } = req.body;

  if (!email || !oldPassword || !newPassword) {
    return res.status(400).json({ message: "Email, old password, and new password are required." });
  }

  db.query(`SELECT * FROM users WHERE email = ?`, [email], async (err, results) => {
    if (err) {
      console.error("❌ Database error:", err.message);
      return res.status(500).json({ message: "Database error." });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    const user = results[0];

    if (user.role === "super_admin") {
      return res.status(403).json({ message: "SuperAdmin password cannot be changed." });
    }

    try {
      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        return res.status(401).json({ message: "Old password is incorrect." });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);

      db.query(
        `UPDATE users SET password = ? WHERE email = ?`,
        [hashedPassword, email],
        (updateErr, updateResult) => {
          if (updateErr) {
            console.error("❌ Update error:", updateErr.message);
            return res.status(500).json({ message: "Failed to update password." });
          }

          return res.status(200).json({ message: "Password updated successfully." });
        }
      );
    } catch (error) {
      console.error("❌ Error:", error.message);
      return res.status(500).json({ message: "Internal server error." });
    }
  });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  console.log("Login attempt:", email);

  db.query(`SELECT * FROM users WHERE email = ?`, [email], (err, users) => {
    if (err) return res.status(500).json({ message: "Database error." });

    if (!users || users.length === 0) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = users[0];

    // Check if user is approved
    if (user.approved === 0) {
      return res.status(403).json({ message: "Your account is pending approval." });
    }

    // Compare password using bcrypt
    bcrypt.compare(password, user.password, (err, isMatch) => {
      if (err || !isMatch) {
        return res.status(401).json({ message: "Invalid email or password." });
      }

      // If password matched, generate JWT
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        "your_secret_key",
        { expiresIn: "1h" }
      );

      res.json({
        message: "Login successful",
        token,
        role: user.role,
        name: user.name,
        email: user.email
      });
    });
  });
});

// getting unwanted vehicles 
// GET unwanted vehicle data
router.get("/unwanted-vehicles", authenticateUser, (req, res) => {
  const userId = req.user.id;         // Authenticated user ID
  const userRole = req.user.role;     // Authenticated user role

  let query = "";
  let queryParams = [];

  if (userRole === "super_admin" || userRole === "admin") {
    // Get all unwanted vehicles and admin who inserted it
    query = `
      SELECT unwantedvehicle.*, users.email AS admin_email
      FROM unwantedvehicle
      LEFT JOIN users ON unwantedvehicle.RemovedBy = users.id
    `;
  } else {
    // Regular users: Fetch only their own entries if applicable
    query = `
      SELECT unwantedvehicle.*, users.email AS admin_email
      FROM unwantedvehicle
      LEFT JOIN users ON unwantedvehicle.RemovedBy = users.id
      WHERE unwantedvehicle.RemovedBy = ?
    `;
    queryParams = [userId];
  }

  db.query(query, queryParams, (err, results) => {
    if (err) {
      console.error("❌ Error fetching unwanted vehicle data:", err.message);
      return res.status(500).json({
        message: "Error fetching unwanted vehicle data",
        error: err.message,
      });
    }

    res.status(200).json({
      message: "✅ Unwanted vehicle data fetched successfully",
      data: results,
    });
  });
});

// GET unwanted person 
router.get("/unwanted-persons", authenticateUser, (req, res) => {
  const query = `
    SELECT * FROM unwantedperson
    ORDER BY DateTime DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error("❌ Error fetching unwanted persons:", err.message);
      return res.status(500).json({ message: "Failed to fetch data", error: err.message });
    }

    res.status(200).json({
      message: "✅ Unwanted persons fetched successfully",
      data: results,
    });
  });
});

// image saved 
router.post("/wantedimage", authenticateUser, (req, res) => {
  const { image } = req.body;

  if (!image) {
    return res.status(400).json({ message: "❌ Image is required." });
  }

  const user_id = req.user.id;

  const getAdminEmailQuery = `SELECT email FROM users WHERE id = ?`;

  db.query(getAdminEmailQuery, [user_id], (err, result) => {
    if (err) {
      console.error("❌ Error fetching admin email:", err.message);
      return res.status(500).json({ message: "Database error", error: err.message });
    }

    if (result.length === 0) {
      return res.status(400).json({ message: "❌ Admin not found!" });
    }

    const admin_email = result[0].email;

   const insertQuery = `
  INSERT INTO wantedimage (image, createdAt,  admin_email)
  VALUES (?, NOW(),  ?)
`;

    db.query(insertQuery, [image,  admin_email], (err, result) => {
      if (err) {
        console.error("❌ Error inserting wanted image:", err.message);
        return res.status(500).json({ message: "Insert error", error: err.message });
      }

      res.status(201).json({
        message: "✅ Wanted image saved successfully",
        record_id: result.insertId,
      });
    });
  });
});










module.exports = router;
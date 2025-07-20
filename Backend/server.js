// const express = require("express");
// const mysql = require("mysql2");
// const cors = require("cors");

// const app = express();
// app.use(express.json({ limit: "100mb" }));
// app.use(express.urlencoded({ extended: true, limit: "100mb" }));
// const port = 5000;

// // Middleware
// app.use(cors());

// // Local MySQL Database Connection
// const localDb = mysql.createConnection({
//   host: "localhost",
//   user: "root",
//   password: "1234",
//   database: "vpacs"
// });

// // Online MySQL Database Connection
// const onlineDb = mysql.createConnection({
// host: 'sql12.freesqldatabase.com',
//   user: 'sql12785013',
//   password: 'dqydZ4b8y7',
//   database: 'sql12785013',
//   port:3306 
// // host: 'database-1.cx4aa60cyyzb.ap-south-1.rds.amazonaws.com',
// //   user: 'admin',
// //   password: 'Password123.',
// //   database: 'your_db',
// //   port: 3306 
// });

// /// Connect to Local DB
// localDb.connect((err) => {
//   if (err) {
//     console.error("❌ Local DB Connection Error:", err.message);
//   } else {
//     console.log("✅ Connected to Local MySQL");
//   }
// });

// // Connect to Online DB
// onlineDb.connect((err) => {
//   if (err) {
//     console.error("❌ Online DB Connection Error:", err.message);
//   } else {
//     console.log("✅ Connected to Online MySQL");
//   }
// });

// // 🛠 Sync Function
// // async function syncData() {
// //   try {
// //     console.log("🔁 Starting Data Sync...");

// //     // 1. Get unsynced data from local
// //     localDb.query("SELECT * FROM data_entry WHERE synced = 0", (err, results) => {
// //       if (err) {
// //         console.error("❌ Error reading from local DB:", err);
// //         return;
// //       }

// //       if (results.length === 0) {
// //         console.log("✅ No new data to sync.");
// //         return;
// //       }

// //       console.log(`📦 Found ${results.length} unsynced records.`);

// //       results.forEach((record) => {
// //         onlineDb.query("INSERT INTO data_entry SET ?", record, (insertErr) => {
// //           if (insertErr) {
// //             console.error("❌ Failed to insert into online DB:", insertErr);
// //           } else {
// //             localDb.query("UPDATE data_entry SET synced = 1 WHERE id = ?", [record.id], (updateErr) => {
// //               if (updateErr) {
// //                 console.error("⚠️ Failed to mark record as synced:", updateErr);
// //               } else {
// //                 console.log(`✅ Synced record ID: ${record.id}`);
// //               }
// //             });
// //           }
// //         });
// //       });
// //     });
// //   } catch (err) {
// //     console.error("❌ SyncData Function Error:", err);
// //   }
// // }

// // 🧪 Manual Sync Route
// app.get("/sync", async (req, res) => {
//   try {
//     await syncData();
//     res.status(200).json({ message: "✅ Sync triggered manually." });
//   } catch (error) {
//     res.status(500).json({ message: "❌ Error during manual sync." });
//   }
// });

// // ⏰ Auto Sync Every 6 Hours
// // cron.schedule("0 */6 * * *", async () => {
// //   console.log("🕒 Cron Job: Checking internet...");

// //   const online = await isOnline();
// //   if (online) {
// //     console.log("🌐 Internet available. Starting sync...");
// //     await syncData();
// //   } else {
// //     console.log("⚠️ Internet not available. Skipping sync.");
// //   }
// // });







// // 🔐 Routes
// const authRoutes = require("./routes/auth");
// app.use("/api/auth", authRoutes);

// // 🚀 Start Server
// app.listen(port, () => {
//   console.log(`🚀 Server running at http://localhost:${port}`);
// });

// // 📦 Export DBs
// module.exports = { localDb, onlineDb };

const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

// Middleware
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "100mb" }));
app.use(cors());

const port = process.env.PORT || 5000;

// Database Connections
const localDb = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "1234",
  database: "vpacs"
});

const onlineDb = mysql.createConnection({
  host: 'sql12.freesqldatabase.com',
  user: 'sql12785013',
  password: 'dqydZ4b8y7',
  database: 'sql12785013',
  port: 3306
});

// Connect to Databases
localDb.connect((err) => {
  if (err) {
    console.error("❌ Local DB Connection Error:", err.message);
  } else {
    console.log("✅ Connected to Local MySQL");
  }
});

onlineDb.connect((err) => {
  if (err) {
    console.error("❌ Online DB Connection Error:", err.message);
  } else {
    console.log("✅ Connected to Online MySQL");
  }
});

// 🔁 Sync Function with Data Display
async function syncData() {
  return new Promise((resolve, reject) => {
    console.log("🔁 Starting Sync...");

    localDb.query("SELECT * FROM data_entry WHERE synced = 0", (err, results) => {
      if (err) {
        console.error("❌ Local Select Error:", err.message);
        return reject(err);
      }

      if (results.length === 0) {
        console.log("✅ No Unsynced Data Found.");
        return resolve();
      }

      console.log(`📦 Found ${results.length} Unsynced Records.`);

      const syncPromises = results.map(record => {
        return new Promise((recordResolve, recordReject) => {
          onlineDb.query("INSERT INTO data_entry SET ?", record, (insertErr) => {
            if (insertErr) {
              console.error("❌ Failed to Insert Online:", insertErr.message);
              return recordReject(insertErr);
            }

            localDb.query("UPDATE data_entry SET synced = 1 WHERE id = ?", [record.id], (updateErr) => {
              if (updateErr) {
                console.error("⚠️ Failed to Update Local Synced:", updateErr.message);
                return recordReject(updateErr);
              }
              
              console.log(`✅ Synced ID ${record.id} Successfully`);
              recordResolve();
            });
          });
        });
      });

      Promise.all(syncPromises)
        .then(() => {
          console.log("🔄 Sync Completed Successfully");
          
          // Display all tables data after sync
          displayAllTables()
            .then(() => resolve())
            .catch(displayErr => {
              console.error("❌ Error displaying tables:", displayErr);
              resolve(); // Still resolve the main promise even if display fails
            });
        })
        .catch(syncErr => {
          console.error("❌ Sync Failed:", syncErr);
          reject(syncErr);
        });
    });
  });
}
async function syncVehicles() {
  return new Promise((resolve, reject) => {
    console.log("🚗🔁 Starting Vehicle Sync...");

    localDb.query("SELECT * FROM vehicles WHERE synced = 0", (err, results) => {
      if (err) {
        console.error("❌ Local Vehicle Select Error:", err.message);
        return reject(err);
      }

      if (results.length === 0) {
        console.log("✅ No Unsynced Vehicles Found.");
        return resolve();
      }

      console.log(`📦 Found ${results.length} Unsynced Vehicle Records.`);

      const syncPromises = results.map(vehicle => {
        return new Promise((recordResolve, recordReject) => {
          const {
            id,
            plate_number,
            vehicle_type,
            company,
            category,
            region,
            vehicle_color,
            vehicle_model,
            WantedType,
            RegistrationYear,
            EngineNumber,
            ChassisNumber,
            registration_datetime,
            user_id,
            Admin_email
          } = vehicle;

          const regDateTime = registration_datetime || new Date();

          onlineDb.query(
            `INSERT INTO vehicles (
              plate_number, vehicle_type, company, category, region, vehicle_color,
              vehicle_model, WantedType, RegistrationYear, EngineNumber, ChassisNumber,
              registration_datetime, user_id, Admin_email, synced
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [
              plate_number, vehicle_type, company, category, region, vehicle_color,
              vehicle_model, WantedType, RegistrationYear, EngineNumber, ChassisNumber,
              regDateTime, user_id, Admin_email
            ],
            (insertErr) => {
              if (insertErr) {
                if (insertErr.code === 'ER_DUP_ENTRY') {
                  console.warn(`⚠️ Duplicate plate '${plate_number}' — Skipping insert but marking as synced.`);

                  // ✅ Still update local record to avoid re-sync
                  localDb.query("UPDATE vehicles SET synced = 1 WHERE id = ?", [id], (updateErr) => {
                    if (updateErr) {
                      console.error("⚠️ Failed to Mark Duplicate as Synced:", updateErr.message);
                      return recordReject(updateErr);
                    }
                    return recordResolve(); // resolve anyway
                  });

                } else {
                  console.error("❌ Failed to Insert Vehicle Online:", insertErr.message);
                  return recordReject(insertErr);
                }
              } else {
                // ✅ If successfully inserted
                localDb.query("UPDATE vehicles SET synced = 1 WHERE id = ?", [id], (updateErr) => {
                  if (updateErr) {
                    console.error("⚠️ Failed to Update Local Vehicle Synced:", updateErr.message);
                    return recordReject(updateErr);
                  }

                  console.log(`✅ Vehicle ID ${id} Synced Successfully`);
                  recordResolve();
                });
              }
            }
          );
        });
      });

      Promise.allSettled(syncPromises)
        .then(() => {
          console.log("🔄 Vehicle Sync Completed (with or without duplicates).");

          displayAllTables()
            .then(() => resolve())
            .catch(displayErr => {
              console.error("❌ Error displaying tables after vehicle sync:", displayErr);
              resolve();
            });
        })
        .catch(syncErr => {
          console.error("❌ Vehicle Sync Failed:", syncErr);
          reject(syncErr);
        });
    });
  });
}
async function syncPersons() {
  return new Promise((resolve, reject) => {
    console.log("🧍🔁 Starting Person Sync...");

    localDb.query("SELECT * FROM person WHERE synced = 0", (err, results) => {
      if (err) {
        console.error("❌ Local Person Select Error:", err.message);
        return reject(err);
      }

      if (results.length === 0) {
        console.log("✅ No Unsynced Persons Found.");
        return resolve();
      }

      console.log(`📦 Found ${results.length} Unsynced Person Records.`);

      const syncPromises = results.map(person => {
        return new Promise((recordResolve, recordReject) => {
          const {
            id,
            person_id,
            nationality,
            person_name,
            FatherName,
            Gender,
            age,
            contact_no,
            WantedType,
            purpose,
            address,
            District,
            pata,
            image,
            registration_datetime,
            user_id,
            Admin_email
          } = person;

          const regDateTime = registration_datetime || new Date();

          onlineDb.query(
            `INSERT INTO person (
              person_id, nationality, person_name, FatherName, Gender, age, contact_no,
              WantedType, purpose, address, District, pata, image,
              registration_datetime, user_id, Admin_email, synced
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [
              person_id, nationality, person_name, FatherName, Gender, age, contact_no,
              WantedType, purpose, address, District, pata, image,
              regDateTime, user_id, Admin_email
            ],
            (insertErr) => {
              if (insertErr) {
                if (insertErr.code === 'ER_DUP_ENTRY') {
                  console.warn(`⚠️ Duplicate person '${person_id}' — Skipping insert but marking as synced.`);

                  localDb.query("UPDATE person SET synced = 1 WHERE id = ?", [id], (updateErr) => {
                    if (updateErr) {
                      console.error("⚠️ Failed to Mark Duplicate Person as Synced:", updateErr.message);
                      return recordReject(updateErr);
                    }
                    return recordResolve();
                  });
                } else {
                  console.error("❌ Failed to Insert Person Online:", insertErr.message);
                  return recordReject(insertErr);
                }
              } else {
                localDb.query("UPDATE person SET synced = 1 WHERE id = ?", [id], (updateErr) => {
                  if (updateErr) {
                    console.error("⚠️ Failed to Update Local Person Synced:", updateErr.message);
                    return recordReject(updateErr);
                  }

                  console.log(`✅ Person ID ${id} Synced Successfully`);
                  recordResolve();
                });
              }
            }
          );
        });
      });

      Promise.allSettled(syncPromises)
        .then(() => {
          console.log("🔄 Person Sync Completed (with or without duplicates).");

          displayAllTables()
            .then(() => resolve())
            .catch(displayErr => {
              console.error("❌ Error displaying tables after person sync:", displayErr);
              resolve();
            });
        })
        .catch(syncErr => {
          console.error("❌ Person Sync Failed:", syncErr);
          reject(syncErr);
        });
    });
  });
}
async function syncDrivers() {
  return new Promise((resolve, reject) => {
    console.log("🧑‍✈️🔁 Starting Driver Sync...");

    // Step 1: Get unsynced drivers from local SQLite
    localDb.query("SELECT * FROM driver WHERE synced = 0", (err, results) => {
      if (err) {
        console.error("❌ Local Driver Select Error:", err.message);
        return reject(err);
      }

      if (results.length === 0) {
        console.log("✅ No Unsynced Drivers Found.");
        return resolve();
      }

      console.log(`📦 Found ${results.length} Unsynced Driver Records.`);

      // Step 2: Sync each record
      const syncPromises = results.map(driver => {
        return new Promise((recordResolve, recordReject) => {
          const {
            person_id,
            license_type,
            registration_date,
            admin_email
          } = driver;

          // Insert into online database
          onlineDb.query(
            `INSERT INTO driver (
              person_id, license_type, registration_date, admin_email, synced
            ) VALUES (?, ?, ?, ?, 1)`,
            [person_id, license_type, registration_date, admin_email],
            (insertErr) => {
              if (insertErr) {
                if (insertErr.message.includes("Duplicate entry")) {
                  console.warn(`⚠️ Duplicate Driver Found: ${person_id} — Skipping`);
                  // Still mark as synced locally
                  localDb.query("UPDATE driver SET synced = 1 WHERE person_id = ?", [person_id], (updateErr) => {
                    if (updateErr) {
                      console.error("⚠️ Failed to Mark Duplicate Driver as Synced:", updateErr.message);
                      return recordReject(updateErr);
                    }
                    console.log(`✅ Duplicate Driver ${person_id} marked as synced locally.`);
                    return recordResolve();
                  });
                } else {
                  console.error("❌ Failed to Insert Driver Online:", insertErr.message);
                  return recordReject(insertErr);
                }
              } else {
                // ✅ Mark local as synced
                localDb.query("UPDATE driver SET synced = 1 WHERE person_id = ?", [person_id], (updateErr) => {
                  if (updateErr) {
                    console.error("⚠️ Failed to Update Local Driver Synced:", updateErr.message);
                    return recordReject(updateErr);
                  }

                  console.log(`✅ Driver ${person_id} Synced Successfully`);
                  recordResolve();
                });
              }
            }
          );
        });
      });

      // Wait for all
      Promise.all(syncPromises)
        .then(() => {
          console.log("🔄 Driver Sync Completed Successfully");
          resolve();
        })
        .catch(syncErr => {
          console.error("❌ Driver Sync Failed:", syncErr);
          reject(syncErr);
        });
    });
  });
}
async function syncWantedVehicles() {
  return new Promise((resolve, reject) => {
    console.log("🚔🔁 Starting Wanted Vehicle Sync...");

    localDb.query("SELECT * FROM wantedvehicle WHERE synced = 0", (err, results) => {
      if (err) {
        console.error("❌ Local WantedVehicle Select Error:", err.message);
        return reject(err);
      }

      if (results.length === 0) {
        console.log("✅ No Unsynced Wanted Vehicles Found.");
        return resolve();
      }

      console.log(`📦 Found ${results.length} Unsynced Wanted Vehicle Records.`);

      const syncPromises = results.map(record => {
        return new Promise((recordResolve, recordReject) => {
          const {
            VehicleId,
            WantedType,
            DateTime,
            Comment,
            Admin_email
          } = record;

          // Insert into online
          onlineDb.query(
            `INSERT INTO wantedvehicle (
              VehicleId, WantedType, DateTime, Comment, Admin_email, synced
            ) VALUES (?, ?, ?, ?, ?, 1)`,
            [VehicleId, WantedType, DateTime, Comment, Admin_email],
            (insertErr) => {
              if (insertErr) {
                if (insertErr.message.includes("Duplicate entry")) {
                  console.warn(`⚠️ Duplicate Wanted Vehicle: ${VehicleId} — Skipping`);

                  localDb.query("UPDATE wantedvehicle SET synced = 1 WHERE VehicleId = ?", [VehicleId], (updateErr) => {
                    if (updateErr) {
                      console.error("⚠️ Failed to Mark Duplicate as Synced:", updateErr.message);
                      return recordReject(updateErr);
                    }
                    console.log(`✅ Duplicate Vehicle ${VehicleId} marked as synced locally.`);
                    return recordResolve();
                  });
                } else {
                  console.error("❌ Failed to Insert Wanted Vehicle:", insertErr.message);
                  return recordReject(insertErr);
                }
              } else {
                localDb.query("UPDATE wantedvehicle SET synced = 1 WHERE VehicleId = ?", [VehicleId], (updateErr) => {
                  if (updateErr) {
                    console.error("⚠️ Failed to Update Local Synced:", updateErr.message);
                    return recordReject(updateErr);
                  }

                  console.log(`✅ Wanted Vehicle ${VehicleId} Synced Successfully`);
                  recordResolve();
                });
              }
            }
          );
        });
      });

      Promise.all(syncPromises)
        .then(() => {
          console.log("🔄 Wanted Vehicle Sync Completed");
          resolve();
        })
        .catch(syncErr => {
          console.error("❌ Wanted Vehicle Sync Failed:", syncErr);
          reject(syncErr);
        });
    });
  });
}
async function syncWantedPersons() {
  return new Promise((resolve, reject) => {
    console.log("🧑‍🦰🔁 Starting Wanted Person Sync...");

    // Step 1: Get unsynced records from local SQLite
    localDb.query("SELECT * FROM wantedperson WHERE synced = 0", (err, results) => {
      if (err) {
        console.error("❌ Local WantedPerson Select Error:", err.message);
        return reject(err);
      }

      if (results.length === 0) {
        console.log("✅ No Unsynced Wanted Persons Found.");
        return resolve();
      }

      console.log(`📦 Found ${results.length} Unsynced WantedPerson Records.`);

      // Step 2: Insert into online database
      const syncPromises = results.map(person => {
        return new Promise((recordResolve, recordReject) => {
          const {
            PersonId,
            WantedType,
            DateTime,
            Comment,
            Admin_email
          } = person;

          // Insert into online DB
          onlineDb.query(
            `INSERT INTO wantedperson (
              PersonId, WantedType, DateTime, Comment, Admin_email, synced
            ) VALUES (?, ?, ?, ?, ?, 1)`,
            [PersonId, WantedType, DateTime, Comment, Admin_email],
            (insertErr) => {
              if (insertErr) {
                console.error("❌ Failed to Insert WantedPerson Online:", insertErr.message);
                return recordReject(insertErr);
              }

              // Mark local record as synced
              localDb.query(
                "UPDATE wantedperson SET synced = 1 WHERE PersonId = ?",
                [PersonId],
                (updateErr) => {
                  if (updateErr) {
                    console.error("⚠️ Failed to Update Local WantedPerson Synced:", updateErr.message);
                    return recordReject(updateErr);
                  }

                  console.log(`✅ WantedPerson '${PersonId}' Synced Successfully`);
                  recordResolve();
                }
              );
            }
          );
        });
      });

      // Step 3: Wait for all to complete
      Promise.all(syncPromises)
        .then(() => {
          console.log("🔄 Wanted Person Sync Completed Successfully");

          // Optional: Display tables after sync
          displayAllTables()
            .then(() => resolve())
            .catch(displayErr => {
              console.error("❌ Error displaying tables after wantedperson sync:", displayErr);
              resolve(); // still resolve
            });
        })
        .catch(syncErr => {
          console.error("❌ Wanted Person Sync Failed:", syncErr);
          reject(syncErr);
        });
    });
  });
}
async function syncUnwantedVehicle() {
  return new Promise((resolve, reject) => {
    console.log("🚘🧹 Starting UnwantedVehicle Sync...");

    localDb.query("SELECT * FROM unwantedvehicle WHERE synced = 0", (err, results) => {
      if (err) {
        console.error("❌ Local UnwantedVehicle Select Error:", err.message);
        return reject(err);
      }

      if (results.length === 0) {
        console.log("✅ No Unsynced UnwantedVehicle Records.");
        return resolve();
      }

      console.log(`📦 Found ${results.length} Unsynced UnwantedVehicle Records.`);

      const syncPromises = results.map(record => {
        return new Promise((recordResolve, recordReject) => {
          const {
            VehicleId,
            WantedType,
            DateTime,
            Comment,
            Reason,
            RemovedBy,
            ApprovedBy,
            Approved
          } = record;

          onlineDb.query(
            `INSERT INTO unwantedvehicle (
              VehicleId, WantedType, DateTime, Comment, Reason, RemovedBy, ApprovedBy, Approved, synced
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [VehicleId, WantedType, DateTime, Comment, Reason, RemovedBy, ApprovedBy, Approved],
            (insertErr) => {
              if (insertErr) {
                console.error("❌ Failed to Insert UnwantedVehicle Online:", insertErr.message);
                return recordReject(insertErr);
              }

              localDb.query(
                "UPDATE unwantedvehicle SET synced = 1 WHERE id = ?",
                [record.id],
                (updateErr) => {
                  if (updateErr) {
                    console.error("⚠️ Failed to Update Local Synced:", updateErr.message);
                    return recordReject(updateErr);
                  }

                  console.log(`✅ UnwantedVehicle ID ${record.id} Synced`);
                  recordResolve();
                }
              );
            }
          );
        });
      });

      Promise.allSettled(syncPromises)
        .then(() => {
          console.log("🔄 UnwantedVehicle Sync Completed");
          resolve();
        })
        .catch(err => {
          console.error("❌ UnwantedVehicle Sync Failed:", err);
          reject(err);
        });
    });
  });
}
async function syncUnwantedPersons() {
  return new Promise((resolve, reject) => {
    console.log("🚫👤🔁 Starting Unwanted Person Sync...");

    // Step 1: Fetch unsynced records from local SQLite
    localDb.query("SELECT * FROM unwantedperson WHERE synced = 0", (err, results) => {
      if (err) {
        console.error("❌ Local UnwantedPerson Select Error:", err.message);
        return reject(err);
      }

      if (results.length === 0) {
        console.log("✅ No Unsynced Unwanted Persons Found.");
        return resolve();
      }

      console.log(`📦 Found ${results.length} Unsynced UnwantedPerson Records.`);

      // Step 2: Insert each record into MySQL
      const syncPromises = results.map(person => {
        return new Promise((recordResolve, recordReject) => {
          const {
            PersonId,
            WantedType,
            DateTime,
            Comment,
            Reason,
            RemovedBy,
            ApprovedBy,
            Approved
          } = person;

          onlineDb.query(
            `INSERT INTO unwantedperson (
              PersonId, WantedType, DateTime, Comment, Reason,
              RemovedBy, ApprovedBy, Approved, synced
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [
              PersonId, WantedType, DateTime, Comment, Reason,
              RemovedBy, ApprovedBy, Approved
            ],
            (insertErr) => {
              if (insertErr) {
                console.error("❌ Failed to Insert UnwantedPerson Online:", insertErr.message);
                return recordReject(insertErr);
              }

              // Step 3: Mark local record as synced
              localDb.query(
                "UPDATE unwantedperson SET synced = 1 WHERE PersonId = ?",
                [PersonId],
                (updateErr) => {
                  if (updateErr) {
                    console.error("⚠️ Failed to Update Local UnwantedPerson Synced:", updateErr.message);
                    return recordReject(updateErr);
                  }

                  console.log(`✅ Unwanted Person '${PersonId}' Synced Successfully`);
                  recordResolve();
                }
              );
            }
          );
        });
      });

      // Wait for all records to be processed
      Promise.all(syncPromises)
        .then(() => {
          console.log("🔄 Unwanted Person Sync Completed Successfully");
          displayAllTables()
            .then(() => resolve())
            .catch(displayErr => {
              console.error("❌ Error displaying tables after unwanted person sync:", displayErr);
              resolve(); // Still resolve
            });
        })
        .catch(syncErr => {
          console.error("❌ Unwanted Person Sync Failed:", syncErr);
          reject(syncErr);
        });
    });
  });
}








// async function syncUsers() {
//   return new Promise((resolve, reject) => {
//     console.log("👤🔁 Starting User Sync...");

//     localDb.query("SELECT * FROM users WHERE synced = 0", (err, results) => {
//       if (err) {
//         console.error("❌ Local User Select Error:", err.message);
//         return reject(err);
//       }

//       if (results.length === 0) {
//         console.log("✅ No Unsynced Users Found.");
//         return resolve();
//       }

//       console.log(`📦 Found ${results.length} Unsynced User Records.`);

//       const syncPromises = results.map(user => {
//         return new Promise((recordResolve, recordReject) => {
//           const {
//             name,
//             email,
//             cnic,
//             password,
//             role,
//             approved
//           } = user;

//           onlineDb.query(
//             `INSERT INTO users (name, email, cnic, password, role, approved, synced)
//              VALUES (?, ?, ?, ?, ?, ?, 1)`,
//             [name, email, cnic, password, role, approved],
//             (insertErr) => {
//               if (insertErr) {
//                 if (insertErr.message.includes("Duplicate entry")) {
//                   console.warn(`⚠️ Duplicate user '${email}' — skipping insert.`);
//                 } else {
//                   console.error("❌ Failed to Insert User Online:", insertErr.message);
//                   return recordReject(insertErr);
//                 }
//               }

//               localDb.query(
//                 "UPDATE users SET synced = 1 WHERE email = ?",
//                 [email],
//                 (updateErr) => {
//                   if (updateErr) {
//                     console.error("⚠️ Failed to Update Local User Synced:", updateErr.message);
//                     return recordReject(updateErr);
//                   }

//                   console.log(`✅ User '${email}' Synced Successfully`);
//                   recordResolve();
//                 }
//               );
//             }
//           );
//         });
//       });

//       Promise.allSettled(syncPromises)
//         .then(() => {
//           console.log("🔄 User Sync Completed");
//           resolve();
//         })
//         .catch(err => {
//           console.error("❌ User Sync Failed:", err);
//           reject(err);
//         });
//     });
//   });
// }









// 📊 Function to display all tables data
async function displayAllTables() {
  return new Promise((resolve, reject) => {
    // const tables = ['users', 'vehicles', 'person', 'driver', 'data_entry'];
    console.log("\n📊 Displaying All Tables Data");

    const displayPromises = tables.map(table => {
      return new Promise((tableResolve) => {
        // Display local table data
        localDb.query(`SELECT * FROM ${table}`, (err, localData) => {
          if (err) {
            console.error(`❌ Error Reading Local Table ${table}:`, err.message);
          } else {
            console.log(`\n📂 Local Table: ${table}`);
            console.table(localData);
          }

          // Display online table data
          onlineDb.query(`SELECT * FROM ${table}`, (err, onlineData) => {
            if (err) {
              console.error(`❌ Error Reading Online Table ${table}:`, err.message);
            } else {
              console.log(`\n🌐 Online Table: ${table}`);
              console.table(onlineData);
            }
            tableResolve();
          });
        });
      });
    });

    Promise.all(displayPromises)
      .then(() => resolve())
      .catch(err => reject(err));
  });
}

// 🧪 Manual Sync Route with Data Display
app.get("/sync", async (req, res) => {
  try {
    await syncData();
    await syncVehicles();
    await syncPersons();
    await syncDrivers();
    await syncWantedVehicles();
    await syncWantedPersons();
    await syncUnwantedVehicle();
    await syncUnwantedPersons();
    // await syncUsers();
    res.status(200).json({ message: "✅ Sync triggered successfully." });
  } catch (err) {
    console.error("❌ Sync Error:", err);
    res.status(500).json({ message: "❌ Sync Failed.", error: err.message });
  }
});

// 📊 Route to display all tables data
app.get("/tables", async (req, res) => {
  try {
    await displayAllTables();
    res.status(200).json({ message: "✅ Tables data displayed in console." });
  } catch (err) {
    console.error("❌ Display Tables Error:", err);
    res.status(500).json({ message: "❌ Failed to display tables.", error: err.message });
  }
});

// 🔐 Auth Routes (imported from separate file)
const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

// Health Check Route
app.get("/", (req, res) => {
  res.status(200).json({ 
    status: "🟢 VPACS Server Running",
    endpoints: {
      auth: "/api/auth",
      sync: "/sync",
      tables: "/tables"
    }
  });
});

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error("❌ Server Error:", err);
  res.status(500).json({ error: "Internal Server Error" });
});

// Start Server
const server = app.listen(port, () => {
  console.log(`🚀 Server is running: http://localhost:${port}`);
});

// Handle server errors
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Port ${port} is already in use`);
  } else {
    console.error('❌ Server Error:', error);
  }
});

// Export for other files if needed
module.exports = { 
  app, 
  localDb, 
  onlineDb,
  syncData,
  displayAllTables
}; 

const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "100mb" }));
app.use(cors());
const port = 5000;

// Local DB
const localDb = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "1234",
  database: "vpacs"
});

// Online DB
const onlineDb = mysql.createConnection({
  host: 'sql12.freesqldatabase.com',
  user: 'sql12785013',
  password: 'dqydZ4b8y7',
  database: 'sql12785013',
  port: 3306
});

// Connect Local
localDb.connect((err) => {
  if (err) {
    console.error("❌ Local DB Connection Error:", err.message);
  } else {
    console.log("✅ Connected to Local MySQL");
  }
});

// Connect Online
onlineDb.connect((err) => {
  if (err) {
    console.error("❌ Online DB Connection Error:", err.message);
  } else {
    console.log("✅ Connected to Online MySQL");
  }
});

// 🔁 Sync Function
async function syncData() {
  console.log("🔁 Starting Sync...");

  // 1. Get Unsynced Data from Local
  localDb.query("SELECT * FROM data_entry WHERE synced = 0", (err, results) => {
    if (err) {
      console.error("❌ Local Select Error:", err.message);
      return;
    }

    if (results.length === 0) {
      console.log("✅ No Unsynced Data Found.");
      return;
    }

    console.log(`📦 Found ${results.length} Unsynced Records.`);

    results.forEach((record) => {
      onlineDb.query("INSERT INTO data_entry SET ?", record, (insertErr) => {
        if (insertErr) {
          console.error("❌ Failed to Insert Online:", insertErr.message);
        } else {
          localDb.query("UPDATE data_entry SET synced = 1 WHERE id = ?", [record.id], (updateErr) => {
            if (updateErr) {
              console.error("⚠️ Failed to Update Local Synced:", updateErr.message);
            } else {
              console.log(`✅ Synced ID ${record.id} Successfully`);
            }
          });
        }
      });
    });

    // 🖨️ Display All Tables Data After Sync
    const tables = ['users', 'vehicles', 'person', 'driver', 'data_entry'];

    tables.forEach((table) => {
      localDb.query(`SELECT * FROM ${table}`, (err, localData) => {
        if (err) {
          console.error(`❌ Error Reading Local Table ${table}:`, err.message);
        } else {
          console.log(`📂 Local Table: ${table}`);
          console.table(localData);
        }
      });

      onlineDb.query(`SELECT * FROM ${table}`, (err, onlineData) => {
        if (err) {
          console.error(`❌ Error Reading Online Table ${table}:`, err.message);
        } else {
          console.log(`🌐 Online Table: ${table}`);
          console.table(onlineData);
        }
      });
    });
  });
}

// 🧪 Manual Sync Route
app.get("/sync", async (req, res) => {
  try {
    await syncData();
    res.status(200).json({ message: "✅ Sync triggered manually." });
  } catch (err) {
    res.status(500).json({ message: "❌ Sync Failed." });
  }
});

// Example Auth Route
app.get("/", (req, res) => {
  res.send("🟢 VPACS Server Running!");
});

// Start Server
app.listen(port, () => {
  console.log(`🚀 Server is running: http://localhost:${port}`);
});

// Export for other files if needed
module.exports = { localDb, onlineDb };

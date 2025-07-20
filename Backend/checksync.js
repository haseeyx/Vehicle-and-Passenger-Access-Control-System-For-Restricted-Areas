const mysql = require("mysql2");

// ✅ Online DB Connection
const db = mysql.createConnection({
  host: 'sql12.freesqldatabase.com',
  user: 'sql12785013',
  password: 'dqydZ4b8y7',
  database: 'sql12785013', // or 'vpacs' if your DB is named that way
  port: 3306,
});

// ✅ ID to Check (change this value)
const entryIdToCheck = 14;

db.connect((err) => {
  if (err) {
    console.error("❌ Connection Error:", err);
    return;
  }
  console.log("✅ Connected to Online DB");

  const query = `SELECT * FROM data_entry WHERE id = ?`;

  db.query(query, [entryIdToCheck], (err, results) => {
    if (err) {
      console.error("❌ Query Error:", err);
    } else if (results.length > 0) {
      console.log(`✅ Record Found:`, results[0]);
    } else {
      console.log(`❌ No record found with id = ${entryIdToCheck}`);
    }
    db.end();
  });
});

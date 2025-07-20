require("dotenv").config();
const express = require("express");
const multer = require("multer");
const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");
const { OpenAI } = require("openai");
const { Buffer } = require("buffer");
const fileType = require('file-type');
const mime =require('mime-types')
const app = express();
const PORT = 9890;

// Create uploads directory
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");

// Enhanced Multer config
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      cb(null, uniqueName);
    },
  }),
  fileFilter: (req, file, cb) => {
   
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// OpenAI setup
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'your-api-key-here',
});

// MySQL Config
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "1234",
  database: process.env.DB_NAME || "vpacs",
};

// Robust image preparation
async function prepareImage(imageInput) {
  try {
    let buffer;
    let mimeType;

    if (Buffer.isBuffer(imageInput)) {
      // Handle database image (buffer)
      buffer = imageInput;
      const type = await fileType.fromBuffer(buffer);
      if (!type || !type.mime.startsWith('image/')) {
        throw new Error('Invalid image format from database');
      }
      mimeType = type.mime;
    } else {
      // Handle uploaded file
      const ext = path.extname(imageInput).toLowerCase();
      if (!['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) {
        throw new Error('Unsupported file extension');
      }
      mimeType = mime.lookup(ext);
      buffer = fs.readFileSync(imageInput);
    }

    // Validate image
    if (buffer.length < 4) throw new Error('Image too small or corrupted');
    
    return {
      url: `data:${mimeType};base64,${buffer.toString('base64')}`,
      mimeType
    };
  } catch (err) {
    console.error('Image preparation error:', err);
    throw err;
  }
}

// Enhanced comparison endpoint
app.post('/compareWanted', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image uploaded' });
  }

  const uploadedPath = req.file.path;
  console.log('Processing:', uploadedPath);

  try {
    const db = await mysql.createConnection(dbConfig);
    const [images] = await db.execute('SELECT id, image FROM wantedimage');
    
    // Prepare uploaded image
    const { url: queryImageUrl } = await prepareImage(uploadedPath);
    let matchFound = false;

    for (const img of images) {
      try {
        // Prepare database image
        const { url: dbImageUrl } = await prepareImage(img.image);

        // Call OpenAI
        const response = await openai.chat.completions.create({
          model: 'gpt-4-vision-preview',
          messages: [{
            role: 'user',
            content: [
              { type: 'text', text: 'Do these images show the same person? Reply only YES or NO.' },
              { type: 'image_url', image_url: { url: queryImageUrl } },
              { type: 'image_url', image_url: { url: dbImageUrl } },
            ],
          }],
          max_tokens: 10,
        });

        const answer = response.choices[0]?.message?.content?.trim().toLowerCase();
        if (answer.includes('yes')) {
          matchFound = true;
          fs.unlinkSync(uploadedPath);
          return res.json({ 
            success: true, 
            message: 'Match found!', 
            wanted_id: img.id 
          });
        }
      } catch (innerErr) {
        console.error(`Comparison error with image ${img.id}:`, innerErr.message);
      }
    }

    fs.unlinkSync(uploadedPath);
    return res.json({ 
      success: false, 
      message: 'No match found' 
    });

  } catch (err) {
    if (fs.existsSync(uploadedPath)) fs.unlinkSync(uploadedPath);
    console.error('Server error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Internal error', 
      error: err.message 
    });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
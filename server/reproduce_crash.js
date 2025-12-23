import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';
const PORT = process.env.PORT || 5000;

// Create a smaller fake image (1MB)
const dummyData = 'A'.repeat(1024 * 1024);
const photo = `data:image/jpeg;base64,${dummyData}`;

async function run() {
  // Sign token
  const token = jwt.sign({ userId: 7, role: 'student' }, JWT_SECRET, { expiresIn: '1h' });
  console.log('Token created.');

  console.log(`Sending upload request to http://localhost:${PORT}/api/users/upload-photo...`);
  console.log('Payload size:', photo.length);

  try {
    const response = await fetch(`http://localhost:${PORT}/api/users/upload-photo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ photo })
    });

    if (!response.ok) {
       console.error('Status:', response.status, response.statusText);
       try {
         const json = await response.json();
         console.error('Error Details:', json.details);
         console.error('Error Message:', json.error);
       } catch (e) {
         const text = await response.text();
         console.error('Body:', text);
       }
    } else {
       const json = await response.json();
       console.log('Success:', json.success);
       // console.log('Photo URL length:', json.photo_url.length);
    }

  } catch (err) {
    console.error('Fetch error:', err.message);
  }
}

run();


import dotenv from 'dotenv';
dotenv.config();
console.log('PORT:', process.env.PORT);
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'Exists' : 'Missing');
console.log('CLIENT_URL:', process.env.CLIENT_URL);

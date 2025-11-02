import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || '';

let isConnected = false;

export async function connectMongoDB() {
  if (!MONGODB_URI) {
    console.log('⚠️  MongoDB URI not provided. Using in-memory storage.');
    console.log('📝 To connect MongoDB, add MONGODB_URI to your .env file');
    return false;
  }

  if (isConnected) {
    console.log('✅ MongoDB already connected');
    return true;
  }

  try {
    await mongoose.connect(MONGODB_URI);
    
    isConnected = true;
    console.log('✅ MongoDB connected successfully');
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    console.log('⚠️  Falling back to in-memory storage');
    isConnected = false;
    return false;
  }
}

export function isMongoConnected() {
  return isConnected && mongoose.connection.readyState === 1;
}

export function disconnectMongoDB() {
  if (isConnected) {
    mongoose.disconnect();
    isConnected = false;
    console.log('🔌 MongoDB disconnected');
  }
}


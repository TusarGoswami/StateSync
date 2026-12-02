import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let memoryServer: MongoMemoryServer | null = null;
let usingMemoryDb = false;

export function isUsingMemoryDb(): boolean {
  return usingMemoryDb;
}

export async function connectDB(): Promise<void> {
  if (env.mongoUri) {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 3000 });
      console.log('[db] Connected to MongoDB via MONGO_URI');
      usingMemoryDb = false;
      return;
    } catch (err) {
      console.warn('[db] Could not connect to MONGO_URI, falling back to mongodb-memory-server:', (err as Error).message);
    }
  } else {
    console.log('[db] MONGO_URI not set, starting mongodb-memory-server for development...');
  }

  memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  usingMemoryDb = true;
  console.log('[db] Connected to mongodb-memory-server at', uri);
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

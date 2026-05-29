import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoClient } from 'mongodb';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'erp.json');

const MONGODB_URI = process.env.MONGODB_URI;
let mongoClient = null;
let dbCollection = null;

export function emptyDb() {
  return {
    departments: [],
    employees: [],
    users: [],
    tasks: [],
    assets: [],
    chats: [],
    messages: [],
    files: [],
    notifications: [],
    tickets: [],
  };
}

let data = null;

export async function syncFromCloud() {
  if (MONGODB_URI) {
    try {
      console.log('Connecting to MongoDB Cloud Sync...');
      mongoClient = new MongoClient(MONGODB_URI);
      await mongoClient.connect();
      const db = mongoClient.db('ayed_erp');
      dbCollection = db.collection('cloud_sync');
      
      const cloudData = await dbCollection.findOne({ _id: 'master_db' });
      if (cloudData && cloudData.data) {
        console.log('Successfully synced database from MongoDB.');
        data = cloudData.data;
        // Optionally save back to local disk
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
        return data;
      } else {
        console.log('No existing data in MongoDB, will seed from local or empty.');
      }
    } catch (err) {
      console.error('Error connecting to MongoDB:', err);
    }
  } else {
    console.log('No MONGODB_URI found, using local JSON storage.');
  }

  // Fallback to local
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_PATH)) {
    data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } else {
    data = emptyDb();
  }
  return data;
}

export function getDb() {
  if (!data) {
    data = emptyDb(); 
  }
  return data;
}

export function persist() {
  if (!data) return;
  
  // 1. Write to local disk
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
  } catch(e) {
    console.error('Error saving to local disk:', e);
  }

  // 2. Sync to cloud if available (fire and forget)
  if (dbCollection) {
    dbCollection.updateOne(
      { _id: 'master_db' },
      { $set: { data, updatedAt: new Date() } },
      { upsert: true }
    ).catch(err => console.error('MongoDB sync error:', err));
  }
}

export function resetDb() {
  data = emptyDb();
  persist();
}

export function initSchema() {
  // Handled asynchronously in index.js via syncFromCloud
}

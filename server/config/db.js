const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod = null;

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campusplus';
    const isProduction = process.env.NODE_ENV === 'production';

    try {
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: isProduction ? 10000 : 3000,
      });
      console.log(`✅ MongoDB Connected to: ${conn.connection.host}`);
      return;
    } catch (err) {
      if (isProduction && process.env.MONGO_URI) {
        throw err;
      }
      console.log('⚠️ Local MongoDB not reachable. Booting ultra-fast in-memory database server...');
      mongod = await MongoMemoryServer.create();
      const uri = mongod.getUri();
      const conn = await mongoose.connect(uri);
      console.log(`✅ Embedded In-Memory MongoDB Connected at: ${uri}`);
    }
  } catch (error) {
    console.error(`❌ Database Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

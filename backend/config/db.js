import mongoose from "mongoose";

export async function connectDB() {
  const uri = (process.env.MONGO_URI || process.env.MONGODB_URI || "").trim();

  if (!uri) {
    throw new Error(
      "MONGO_URI is not set in backend/.env. Please add your MongoDB Atlas connection string."
    );
  }

  if (uri.includes("<username>") || uri.includes("<password>")) {
    throw new Error(
      "MONGO_URI in backend/.env still contains placeholder <username> or <password>. Replace it with your real MongoDB Atlas credentials."
    );
  }

  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(uri, {
      dbName: "smart_library",
      serverSelectionTimeoutMS: 8000,
    });

    console.log(
      `MongoDB connected successfully! Host: ${mongoose.connection.host} | Database: ${mongoose.connection.name}`
    );
    return { host: mongoose.connection.host, database: mongoose.connection.name };
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    console.error(
      "Troubleshooting: 1) Verify MONGO_URI in backend/.env  2) Ensure your Atlas DB user & URL-encoded password are correct  3) Whitelist your IP (or 0.0.0.0/0) in MongoDB Atlas Network Access."
    );
    throw err;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}

import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000, // Fail fast after 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
    }); // await because connection takes time
    console.log("✅ MongoDB connected");
  } catch (error) {
    console.error("❌ MongoDB connection error", error.message);
    process.exit(1);
  }
};

export default connectDB;

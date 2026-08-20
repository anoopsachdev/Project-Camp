import mongoose from "mongoose";

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set in the environment");
  }

  await mongoose.connect(process.env.MONGO_URI); // await because connection takes time
  console.log("✅ MongoDB connected");

  // connection failures after the initial handshake are otherwise invisible
  mongoose.connection.on("error", (error) => {
    console.error("❌ MongoDB connection error", error);
  });

  mongoose.connection.on("disconnected", () => {
    console.error("⚠️ MongoDB disconnected");
  });
};

export default connectDB;

import mongoose from "mongoose";
import { createApp } from "./app.js";

try {
  await mongoose.connect(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/food_rescue",
    { serverSelectionTimeoutMS: 6000 },
  );
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, () =>
    console.log("Food Rescue listening on port", port),
  );
} catch {
  console.error("Connection failed. Check MongoDB and MONGODB_URI.");
  process.exit(1);
}

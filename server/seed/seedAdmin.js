/**
 * Creates the first administrator (or resets nothing if it exists).
 *
 *   SEED_ADMIN_EMAIL=you@school.edu SEED_ADMIN_PASSWORD='StrongPass#1' npm run seed:admin
 */
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Admin = require("../models/Admin");

(async () => {
  const email = (process.env.SEED_ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const fullName = process.env.SEED_ADMIN_NAME || "System Administrator";

  if (!email || !password) {
    console.log("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD first.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  if (await Admin.findOne({ email })) {
    console.log("Admin already exists:", email);
  } else {
    await Admin.create({ fullName, email, password: await bcrypt.hash(password, 10), role: "admin" });
    console.log("Admin created:", email);
  }
  await mongoose.disconnect();
})();

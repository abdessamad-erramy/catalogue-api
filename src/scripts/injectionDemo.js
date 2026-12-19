require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const mongoose = require("mongoose");
const User = require("../models/User");

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  const normal = await User.findOne({ email: "nobody@test.com" });
  const injected = await User.findOne({ email: { $ne: null } });

  console.log("Normal query result:", normal ? normal.email : null);
  console.log("Injected query result:", injected ? injected.email : null);

  await mongoose.disconnect();
}

run();
require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const mongoose = require("mongoose");

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const client = mongoose.connection.getClient();

  const count = await client.db("catalogue").collection("products").countDocuments();
  console.log("Read catalogue.products OK:", count, "documents");

  try {
    await client.db("sample_mflix").collection("movies").countDocuments();
    console.log("PROBLEM: this user can read another database");
  } catch (error) {
    console.log("OK, other database refused:", error.message);
  }

  await mongoose.disconnect();
}

run();
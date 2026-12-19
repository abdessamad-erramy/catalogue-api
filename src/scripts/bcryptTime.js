const bcrypt = require("bcrypt");

async function run() {
  for (const rounds of [10, 12, 14]) {
    console.time(`bcrypt ${rounds} rounds`);
    await bcrypt.hash("Password123", rounds);
    console.timeEnd(`bcrypt ${rounds} rounds`);
  }
}

run();
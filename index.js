const dotenv = require("dotenv");
const app = require("./src/app");
const express = require("express");

app.use(express.json());

async function startServer() {
  dotenv.config();

  console.log("✅ AWS DynamoDB configuration loaded.");

  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}

startServer();

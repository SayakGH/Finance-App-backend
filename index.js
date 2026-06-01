// const dotenv = require("dotenv");
// const app = require("./src/app");
// const express = require("express");

// app.use(express.json());

// async function startServer() {
//   dotenv.config();

//   console.log("✅ AWS DynamoDB configuration loaded.");

//   const PORT = process.env.PORT || 5000;

//   app.listen(PORT, () => {
//     console.log(`🚀 Server running on port ${PORT}`);
//   });
// }

// startServer();

const dotenv = require("dotenv");
const express = require("express");
const serverless = require("serverless-http");

dotenv.config();

const app = require("./src/app");

const handler = serverless(app);

console.log("✅ AWS DynamoDB configuration loaded.");

// Export the Lambda handler
module.exports.handler = handler;

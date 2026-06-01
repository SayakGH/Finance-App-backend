const {
  GetCommand,
  PutCommand,
  ScanCommand,
  DeleteCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");
const { randomUUID } = require("crypto");
const { dynamoDB } = require("../config/dynamo"); // Ensure this matches your config export
require("dotenv").config();

const TABLE_NAME = "Finance_app_users";
const REVOKED_TOKEN_TABLE_NAME =
  process.env.REVOKED_TOKEN_TABLE_NAME || "Finance_app_token_blacklist";

// 1. FIND BY ID (Fast - For Login)
// Uses Primary Key Lookup
const findUserById = async (id) => {
  const params = {
    TableName: TABLE_NAME,
    Key: { _id: id },
  };
  try {
    const command = new GetCommand(params);
    const response = await dynamoDB.send(command);
    return response.Item;
  } catch (err) {
    throw new Error(`DynamoDB FindById Error: ${err.message}`);
  }
};

// 2. FIND BY EMAIL (For Registration Checks)
// Uses Scan (Slower) - Recommended: Add GSI on 'email' for production
const findUserByEmail = async (email) => {
  const params = {
    TableName: TABLE_NAME,
    FilterExpression: "email = :email",
    ExpressionAttributeValues: { ":email": email },
  };
  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);
    return response.Items[0];
  } catch (err) {
    throw new Error(`DynamoDB FindByEmail Error: ${err.message}`);
  }
};

// 3. CREATE USER
// Handles strict uniqueness check on _id using alias
const createUser = async (userData) => {
  const newId = randomUUID();
  const newUser = {
    _id: newId,
    createdAt: new Date().toISOString(),
    ...userData,
  };

  const params = {
    TableName: TABLE_NAME,
    Item: newUser,
    // "attribute_not_exists" ensures we don't overwrite an ID.
    // We use #id alias because _id contains special char in some contexts
    ConditionExpression: "attribute_not_exists(#id)",
    ExpressionAttributeNames: {
      "#id": "_id",
    },
  };

  try {
    const command = new PutCommand(params);
    await dynamoDB.send(command);
    return newUser;
  } catch (err) {
    throw new Error(`DynamoDB Create Error: ${err.message}`);
  }
};

// 5. DELETE USER (With Email Verification)
// Only deletes if _id matches AND email matches
const deleteUserByIdAndEmail = async (id, email) => {
  const params = {
    TableName: TABLE_NAME,
    Key: { _id: id },
    ConditionExpression: "email = :email",
    ExpressionAttributeValues: {
      ":email": email,
    },
  };

  try {
    const command = new DeleteCommand(params);
    await dynamoDB.send(command);
    return true;
  } catch (err) {
    // If condition fails (email wrong or user doesn't exist)
    if (err.name === "ConditionalCheckFailedException") {
      return false;
    }
    throw new Error(`DynamoDB Delete Error: ${err.message}`);
  }
};

const revokeToken = async (token, userId) => {
  if (!token || !userId) {
    throw new Error(
      "Missing required parameters: token and userId are required",
    );
  }

  const expiresAt = Math.floor(Date.now() / 1000) + 3 * 24 * 60 * 60;
  const revokedToken = {
    id: randomUUID(),
    token,
    userId,
    expiresAt,
    createdAt: new Date().toISOString(),
  };

  const params = {
    TableName: REVOKED_TOKEN_TABLE_NAME,
    Item: revokedToken,
  };

  try {
    const command = new PutCommand(params);
    await dynamoDB.send(command);
    return revokedToken;
  } catch (err) {
    throw new Error(`DynamoDB Revoke Token Error: ${err.message}`);
  }
};

// const isTokenRevoked = async (token) => {
//   if (!token) {
//     return false;
//   }

//   const now = Math.floor(Date.now() / 1000);
//   const params = {
//     TableName: REVOKED_TOKEN_TABLE_NAME,
//     FilterExpression: "#token = :token AND #expiresAt > :now",
//     ExpressionAttributeNames: {
//       "#token": "token",
//       "#expiresAt": "expiresAt",
//     },
//     ExpressionAttributeValues: {
//       ":token": token,
//       ":now": now,
//     },
//   };

//   try {
//     const command = new ScanCommand(params);
//     const response = await dynamoDB.send(command);
//     return (response.Items || []).length > 0;
//   } catch (err) {
//     throw new Error(`DynamoDB Check Revoked Token Error: ${err.message}`);
//   }
// };
const isTokenRevoked = async (token) => {
  if (!token) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  const params = {
    TableName: REVOKED_TOKEN_TABLE_NAME,
    FilterExpression: "#token = :token AND #expiresAt > :now",
    ExpressionAttributeNames: {
      "#token": "token",
      "#expiresAt": "expiresAt",
    },
    ExpressionAttributeValues: {
      ":token": token,
      ":now": now,
    },
  };

  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);
    return (response.Items || []).length > 0;
  } catch (err) {
    throw new Error(`DynamoDB Check Revoked Token Error: ${err.message}`);
  }
};

const updateUserNameById = async (id, name) => {
  if (!id || !name) {
    throw new Error("Missing required parameters: id and name are required");
  }

  const params = {
    TableName: TABLE_NAME,
    Key: { _id: id },
    UpdateExpression: "SET #name = :name",
    ExpressionAttributeNames: {
      "#name": "name",
    },
    ExpressionAttributeValues: {
      ":name": name,
    },
    ReturnValues: "ALL_NEW",
  };

  try {
    const command = new UpdateCommand(params);
    const response = await dynamoDB.send(command);
    return response.Attributes;
  } catch (err) {
    throw new Error(`DynamoDB Update User Name Error: ${err.message}`);
  }
};

const updateUserPasswordById = async (id, hashedPassword) => {
  if (!id || !hashedPassword) {
    throw new Error(
      "Missing required parameters: id and hashedPassword are required",
    );
  }

  const params = {
    TableName: TABLE_NAME,
    Key: { _id: id },
    UpdateExpression: "SET #password = :password",
    ExpressionAttributeNames: {
      "#password": "password",
    },
    ExpressionAttributeValues: {
      ":password": hashedPassword,
    },
    ReturnValues: "ALL_NEW",
  };

  try {
    const command = new UpdateCommand(params);
    const response = await dynamoDB.send(command);
    return response.Attributes;
  } catch (err) {
    throw new Error(`DynamoDB Update User Password Error: ${err.message}`);
  }
};

module.exports = {
  findUserById,
  findUserByEmail,
  createUser,
  deleteUserByIdAndEmail,
  revokeToken,
  isTokenRevoked,
  updateUserNameById,
  updateUserPasswordById,
};

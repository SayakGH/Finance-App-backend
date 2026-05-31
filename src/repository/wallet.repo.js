const {
  PutCommand,
  ScanCommand,
  DeleteCommand,
  GetCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");
const { randomUUID } = require("crypto");
const { dynamoDB } = require("../config/dynamo");
const transactionsRepo = require("./transactions.repo");

const TABLE_NAME = "Finance_app_wallets";

const getWalletsByUserId = async (userId) => {
  const params = {
    TableName: TABLE_NAME,
    FilterExpression: "userId = :userId",
    ExpressionAttributeValues: { ":userId": userId },
  };

  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);

    return response.Items;
  } catch (err) {
    throw new Error(`DynamoDB GetWallets Error: ${err.message}`);
  }
};

const createWallet = async (name, balance, userId) => {
  const newId = randomUUID();
  const newWallet = {
    id: newId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    userId,
    name,
    balance,
  };

  const params = {
    TableName: TABLE_NAME,
    Item: newWallet,
    // Ensures we don't accidentally overwrite an existing wallet ID
    ConditionExpression: "attribute_not_exists(id)",
  };

  try {
    const command = new PutCommand(params);
    await dynamoDB.send(command);
    return newWallet;
  } catch (err) {
    throw new Error(`DynamoDB Create Wallet Error: ${err.message}`);
  }
};

const deleteWalletById = async (id, userId) => {
  const wallet = await getWalletById(id, userId);
  if (!wallet) {
    return false;
  }

  const params = {
    TableName: TABLE_NAME,
    Key: { id: id },
  };

  try {
    await transactionsRepo.deleteTransactionsByWalletIdAndUserId(id, userId);

    const command = new DeleteCommand(params);
    await dynamoDB.send(command);
    return true;
  } catch (err) {
    throw new Error(`DynamoDB Delete Wallet Error: ${err.message}`);
  }
};
const updateWalletBalance = async (id, userId, newBalance) => {
  if (!id || !userId || newBalance === undefined) {
    throw new Error(
      "Missing required parameters: id, userId, and newBalance are required",
    );
  }

  const params = {
    TableName: TABLE_NAME,
    Key: { id: id },
    // SET modifies specific attributes. We update the balance and the timestamp.
    UpdateExpression: "SET balance = :balance, updatedAt = :updatedAt",
    // Condition ensures the user actually owns this wallet
    ConditionExpression: "userId = :userId",
    ExpressionAttributeValues: {
      ":balance": newBalance,
      ":updatedAt": new Date().toISOString(),
      ":userId": userId,
    },
    // ALL_NEW returns the fully updated wallet object after the operation
    ReturnValues: "ALL_NEW",
  };

  try {
    const command = new UpdateCommand(params);
    const response = await dynamoDB.send(command);
    return response.Attributes;
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") {
      throw new Error(
        "Wallet not found or unauthorized to update this wallet.",
      );
    }
    throw new Error(`DynamoDB Update Balance Error: ${err.message}`);
  }
};

const getWalletById = async (id, userId) => {
  if (!id || !userId) {
    throw new Error("Missing required parameters: id and userId are required");
  }

  const params = {
    TableName: TABLE_NAME,
    Key: { id: id },
  };

  try {
    const command = new GetCommand(params);
    const response = await dynamoDB.send(command);
    const wallet = response.Item;

    // Security Check: If the wallet doesn't exist, or if it belongs to a different user, return null.
    // (Since userId isn't part of the Primary Key, we must verify it after fetching)
    if (!wallet || wallet.userId !== userId) {
      return null;
    }

    return wallet;
  } catch (err) {
    throw new Error(`DynamoDB Get Wallet By ID Error: ${err.message}`);
  }
};

module.exports = {
  getWalletsByUserId,
  createWallet,
  deleteWalletById,
  updateWalletBalance,
  getWalletById,
};

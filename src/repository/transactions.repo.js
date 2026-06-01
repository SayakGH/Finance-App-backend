const {
  PutCommand,
  ScanCommand,
  DeleteCommand,
  GetCommand,
} = require("@aws-sdk/lib-dynamodb");
const { randomUUID } = require("crypto");
const { dynamoDB } = require("../config/dynamo");

const TABLE_NAME = "Finance_app_transactions";

const getTransactionsByWalletId = async (walletId, page = 1, limit = 10) => {
  if (!walletId) {
    throw new Error("Missing required parameter: walletId cannot be undefined");
  }

  const params = {
    TableName: TABLE_NAME,
    FilterExpression: "walletId = :walletId",
    ExpressionAttributeValues: { ":walletId": walletId },
  };

  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);
    const transactions = response.Items || [];
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    const totalItems = transactions.length;
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
    const startIndex = (page - 1) * limit;
    const paginatedTransactions = transactions.slice(startIndex, startIndex + limit);

    return {
      transactions: paginatedTransactions,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
      },
    };
  } catch (err) {
    throw new Error(`DynamoDB GetTransactions Error: ${err.message}`);
  }
};

const createTransaction = async (
  walletId,
  amount,
  type,
  category,
  description,
  userId,
  date,
) => {
  const newId = randomUUID();
  const newTransaction = {
    id: newId,
    walletId,
    amount,
    type, // "income" or "expense"
    category,
    description: description || "",
    userId,
    date: date || new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const params = {
    TableName: TABLE_NAME,
    Item: newTransaction,
    ConditionExpression: "attribute_not_exists(id)",
  };

  try {
    const command = new PutCommand(params);
    await dynamoDB.send(command);
    return newTransaction;
  } catch (err) {
    throw new Error(`DynamoDB Create Transaction Error: ${err.message}`);
  }
};

const searchTransactionsByDescription = async (
  userId,
  walletId,
  searchQuery,
  page = 1,
  limit = 10,
) => {
  if (!userId || !walletId) {
    throw new Error(
      "Missing required parameters: userId and walletId are required",
    );
  }

  const query = (searchQuery || "").trim().toLowerCase();
  if (!query) {
    return {
      transactions: [],
      pagination: {
        page,
        limit,
        totalItems: 0,
        totalPages: 0,
      },
    };
  }

  const params = {
    TableName: TABLE_NAME,
    FilterExpression: "userId = :userId AND walletId = :walletId",
    ExpressionAttributeValues: {
      ":userId": userId,
      ":walletId": walletId,
    },
  };

  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);
    const transactions = response.Items || [];

    const filtered = transactions.filter((transaction) =>
      (transaction.description || "").toLowerCase().includes(query),
    );

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    const totalItems = filtered.length;
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
    const startIndex = (page - 1) * limit;
    const paginatedTransactions = filtered.slice(startIndex, startIndex + limit);

    return {
      transactions: paginatedTransactions,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
      },
    };
  } catch (err) {
    throw new Error(`DynamoDB Search Transactions Error: ${err.message}`);
  }
};

// 3. DELETE TRANSACTION (Secure)
// Only deletes the transaction if the ID matches AND it belongs to the provided userId
const deleteTransactionById = async (id, userId) => {
  if (!id || !userId) {
    throw new Error("Missing required parameters: id and userId are required");
  }

  const params = {
    TableName: TABLE_NAME,
    Key: { id: id },
    ConditionExpression: "userId = :userId",
    ExpressionAttributeValues: {
      ":userId": userId,
    },
  };

  try {
    const command = new DeleteCommand(params);
    await dynamoDB.send(command);
    return true;
  } catch (err) {
    // If condition fails (transaction doesn't belong to user or doesn't exist)
    if (err.name === "ConditionalCheckFailedException") {
      return false;
    }
    throw new Error(`DynamoDB Delete Transaction Error: ${err.message}`);
  }
};

const deleteTransactionsByWalletIdAndUserId = async (walletId, userId) => {
  if (!walletId || !userId) {
    throw new Error(
      "Missing required parameters: walletId and userId are required",
    );
  }

  const params = {
    TableName: TABLE_NAME,
    FilterExpression: "walletId = :walletId AND userId = :userId",
    ExpressionAttributeValues: {
      ":walletId": walletId,
      ":userId": userId,
    },
  };

  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);
    const transactions = response.Items || [];

    await Promise.all(
      transactions.map((transaction) =>
        dynamoDB.send(
          new DeleteCommand({
            TableName: TABLE_NAME,
            Key: { id: transaction.id },
            ConditionExpression: "userId = :userId",
            ExpressionAttributeValues: { ":userId": userId },
          }),
        ),
      ),
    );

    return transactions.length;
  } catch (err) {
    throw new Error(`DynamoDB Delete Wallet Transactions Error: ${err.message}`);
  }
};

const getRecentTransactionsByUserId = async (userId, limit = 10) => {
  if (!userId) {
    throw new Error("Missing required parameter: userId cannot be undefined");
  }

  const params = {
    TableName: TABLE_NAME,
    FilterExpression: "userId = :userId",
    ExpressionAttributeValues: { ":userId": userId },
  };

  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);

    // 1. Get all transactions for the user
    let transactions = response.Items || [];

    // 2. Sort them by date in descending order (newest first)
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    // 3. Slice the top N results (default is 10)
    return transactions.slice(0, limit);
  } catch (err) {
    throw new Error(`DynamoDB Get Recent Transactions Error: ${err.message}`);
  }
};

const getTransactionById = async (id, userId) => {
  if (!id || !userId) {
    throw new Error("Missing required parameters: id and userId are required");
  }

  const params = {
    TableName: TABLE_NAME, // "Finance_app_transactions"
    Key: { id: id },
  };

  try {
    const command = new GetCommand(params);
    const response = await dynamoDB.send(command);
    const transaction = response.Item;

    // Security Check: If the transaction doesn't exist, or if it belongs to a different user, return null.
    if (!transaction || transaction.userId !== userId) {
      return null;
    }

    return transaction;
  } catch (err) {
    throw new Error(`DynamoDB Get Transaction By ID Error: ${err.message}`);
  }
};

module.exports = {
  getTransactionsByWalletId,
  createTransaction,
  deleteTransactionById,
  deleteTransactionsByWalletIdAndUserId,
  getRecentTransactionsByUserId,
  getTransactionById,
  searchTransactionsByDescription,
};

const { GetCommand, PutCommand } = require("@aws-sdk/lib-dynamodb");
const { dynamoDB } = require("../config/dynamo");

const TABLE_NAME =
  process.env.TOKEN_BLACKLIST_TABLE || "Finance_app_token_blacklist";

const addTokenToBlacklist = async (token, userId) => {
  if (!token) {
    throw new Error("token is required");
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const ttlSeconds = nowSeconds + 3 * 24 * 60 * 60;

  const params = {
    TableName: TABLE_NAME,
    Item: {
      token,
      userId,
      loggedOutAt: new Date().toISOString(),
      expiresAt: ttlSeconds,
    },
  };

  const command = new PutCommand(params);
  await dynamoDB.send(command);

  return true;
};

const isTokenBlacklisted = async (token) => {
  if (!token) return false;

  const params = {
    TableName: TABLE_NAME,
    Key: { token },
  };

  const command = new GetCommand(params);
  const response = await dynamoDB.send(command);

  return Boolean(response.Item);
};

module.exports = {
  addTokenToBlacklist,
  isTokenBlacklisted,
};

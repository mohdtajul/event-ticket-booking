
require("dotenv").config();

const mongoose = require("mongoose");

jest.setTimeout(30000);

beforeAll(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI);
  console.log("Test database connected");
});

afterEach(async () => {
  const collections = mongoose.connection.collections;

  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.connection.close();
});

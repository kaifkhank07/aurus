import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  dbName: string | null;
}

const globalForMongoose = globalThis as typeof globalThis & {
  __aurusMongooseCache?: MongooseCache;
};

const cached: MongooseCache = globalForMongoose.__aurusMongooseCache ?? {
  conn: null,
  promise: null,
  dbName: null,
};

globalForMongoose.__aurusMongooseCache = cached;

export async function connectToDatabase(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "Database connection error: MONGODB_URI environment variable is not defined."
    );
  }

  // Next.js sets NODE_ENV automatically (`development` in `next dev`, `production` in `next build`/`next start`)
  // and does not let .env override it. Allow MONGODB_ENV (or APP_ENV) in .env to select the database.
  const dbEnv = (
    process.env.MONGODB_ENV ||
    process.env.APP_ENV ||
    process.env.NODE_ENV ||
    "development"
  )
    .trim()
    .toLowerCase();

  const isProductionDb = dbEnv === "production";
  const dbName =
    process.env.MONGODB_DB?.trim() ||
    (isProductionDb
      ? process.env.MONGODB_PRO_DB?.trim() || "production"
      : process.env.MONGODB_DEV_DB?.trim() || "development");

  const currentDbName = mongoose.connection.db?.databaseName;

  // Reuse active connection only when it is truly connected (readyState === 1) to the target database
  if (
    mongoose.connection.readyState === 1 &&
    (!cached.dbName || cached.dbName === dbName) &&
    (!currentDbName || currentDbName === dbName)
  ) {
    cached.conn = mongoose;
    cached.dbName = dbName;
    return mongoose;
  }

  // If target database changed (e.g. .env updated in dev), reset cached connection first
  if (cached.dbName && cached.dbName !== dbName) {
    cached.conn = null;
    cached.promise = null;
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {});
    }
  }

  // If Mongoose is mid-connection without our cached promise (e.g. HMR), await that connection first
  if (!cached.promise && mongoose.connection.readyState === 2) {
    cached.dbName = dbName;
    cached.promise = mongoose.connection
      .asPromise()
      .then(() => mongoose)
      .catch((error) => {
        cached.promise = null;
        cached.conn = null;
        cached.dbName = null;
        throw error;
      });
  }

  if (!cached.promise) {
    cached.dbName = dbName;
    cached.promise = mongoose
      .connect(uri, {
        dbName,
        serverSelectionTimeoutMS: 15000,
        connectTimeoutMS: 15000,
        socketTimeoutMS: 45000,
      })
      .then((conn) => {
        console.log(
          `[MongoDB] Connected to database: "${dbName}" (${isProductionDb ? "production" : "development"})`
        );
        return conn;
      })
      .catch((error) => {
        cached.promise = null;
        cached.conn = null;
        cached.dbName = null;
        throw error;
      });
  }

  try {
    cached.conn = await cached.promise;

    if (mongoose.connection.readyState === 2) {
      await mongoose.connection.asPromise();
    }

    if (mongoose.connection.readyState !== 1) {
      throw new Error(`Unexpected MongoDB readyState: ${mongoose.connection.readyState}`);
    }

    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    cached.dbName = null;
    console.error("[MongoDB] Connection error:", error);
    throw new Error("Unable to connect to the database.");
  }
}

export default connectToDatabase;

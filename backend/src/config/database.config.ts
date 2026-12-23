import mongoose from "mongoose";
import { config } from "./app.config";
import RoleModel from "../models/roles-permission.model";
import { RolePermissions } from "../utils/role-permission";
import { ensureSuperAdminExists } from "../services/super-admin.service";
import { syncPassportGoogleStrategy } from "../services/google.service";

const seedDefaultRolesIfEmpty = async () => {
  const existingCount = await RoleModel.countDocuments();
  if (existingCount > 0) return;

  for (const roleName in RolePermissions) {
    const role = roleName as keyof typeof RolePermissions;
    await RoleModel.create({
      name: role,
      permissions: RolePermissions[role],
    });
  }
  console.log("Default roles seeded.");
};

const startMemoryMongo = async (): Promise<string> => {
  const { MongoMemoryReplSet } = await import("mongodb-memory-server");
  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  const uri = replSet.getUri("teamsync_db");
  console.log("Started in-memory MongoDB replica set");
  return uri;
};

const connectDatabase = async () => {
  try {
    let mongoUri = config.MONGO_URI;
    let usingMemory = !mongoUri || mongoUri === "memory";

    if (usingMemory) {
      if (config.NODE_ENV === "production") {
        throw new Error("MONGO_URI must be configured in production");
      }
      mongoUri = await startMemoryMongo();
      await mongoose.connect(mongoUri);
    } else {
      try {
        await mongoose.connect(mongoUri, {
          serverSelectionTimeoutMS: 5000,
        });
      } catch (atlasErr: any) {
        if (config.NODE_ENV === "production") {
          throw atlasErr;
        }
        console.warn(
          "Could not connect to configured MONGO_URI (check Atlas IP whitelist). Falling back to in-memory MongoDB for development:",
          atlasErr?.message || atlasErr
        );
        usingMemory = true;
        mongoUri = await startMemoryMongo();
        await mongoose.connect(mongoUri);
      }
    }

    console.log("Connected to Mongo database");

    await seedDefaultRolesIfEmpty();
    await ensureSuperAdminExists();
    const googleEnabled = await syncPassportGoogleStrategy();
    console.log(
      googleEnabled
        ? "Google OAuth strategy active."
        : "Google OAuth strategy disabled (internal mode)."
    );
  } catch (error) {
    console.log("Error connecting to Mongo database", error);
    process.exit(1);
  }
};

export default connectDatabase;

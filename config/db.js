import { PrismaClient } from "@prisma/client";
import { ENV_VARS } from "./envVars.js";

const prisma = new PrismaClient(); // Instantiate PrismaClient

export const connectDB = async () => {
  try {
    await prisma.$connect(); // Establish connection to the database
    console.log("Postgres connected successfully.");
  } catch (error) {
    console.error("Error connecting to Postgres: " + error.message);
    process.exit(1); //  1 means there was an error, 0 means success
  }
};

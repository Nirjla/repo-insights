import { DataSource } from "typeorm";
import { User } from "./entities/user.entity";
import { Repository } from "./entities/repository.entity";
import { ScanResult } from "./entities/scanResult.entity";
import { Vulnerability } from "./entities/vulnerability.entity";
import dotenv from 'dotenv';
dotenv.config();
export const AppDataSource = new DataSource({
      type: "postgres",
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || "5432"),
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      synchronize: true,
      logging: false,
      entities: [User, Repository, ScanResult, Vulnerability],
      subscribers: [],
      migrations: [],
})

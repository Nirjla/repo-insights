import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { configurePassport } from './config/passport.config';
import indexRoutes from './routes/index.routes';
import { AppDataSource } from './db/data-source';
dotenv.config();

const app = express();

app.use(cors({
      origin: process.env.FRONTEND_URL,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
const passport = configurePassport();
app.use(passport.initialize());


app.use('/api', indexRoutes);
// Initialize database connection
AppDataSource.initialize()
      .then(() => {
            console.log("Database connection established");

            app.listen(process.env.SERVER_PORT, () => {
                  console.log(`Server is running on port ${process.env.SERVER_PORT}`);
            });
      })
      .catch((error) => console.log("Database connection error: ", error));

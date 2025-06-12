import 'dotenv/config';
import express, { Request, Response, NextFunction } from "express";
import helmet from "helmet";
import compression from "compression";
import cors from "cors";
import { limiter } from "./middlewares/RateLimiter";
import Routes from "./routes";

const app = express();

app.use(helmet());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use(compression());
app.use(cors());

app.use(limiter);

app.use("/api/v1", Routes);

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}.`);
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    const status = err.status || 500;
    const message = err.message;
    res.status(status).json({ error: message });
});
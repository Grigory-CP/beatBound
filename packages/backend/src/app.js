import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import classroomRoutes from "./routes/classrooms.routes.js";
import levelsRoutes from "./routes/levels.routes.js";
import battlesRoutes from "./routes/battles.routes.js";
import reportsRoutes from "./routes/reports.routes.js";
import leaderboardsRoutes from "./routes/leaderboards.routes.js";
import parentsRoutes from "./routes/parents.routes.js";
import charactersRoutes from "./routes/characters.routes.js";
import accountRoutes from "./routes/account.routes.js";
import { errorHandler } from "./errors.js";

// The Express app without app.listen(), so tests can import it and send
// requests with Supertest without opening a port. server.js starts it.
const app = express();

export function parseFrontendOrigins(value = process.env.FRONTEND_ORIGIN) {
  const origins = (value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length ? origins : ["http://localhost:3000"];
}

app.use(
  cors({
    origin: parseFrontendOrigins(),
    credentials: true
  })
);
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/classrooms", classroomRoutes);
app.use("/api/levels", levelsRoutes);
app.use("/api/battles", battlesRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/leaderboards", leaderboardsRoutes);
app.use("/api/parents", parentsRoutes);
app.use("/api/characters", charactersRoutes);
app.use("/api/account", accountRoutes);

app.use((req, res) => res.status(404).json({ error: "not_found" }));
app.use(errorHandler);

export default app;

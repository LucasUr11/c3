import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { prisma } from "./db/prisma.js";
import { workspacesRouter } from "./routes/workspaces.js";
import { ideasRouter } from "./routes/ideas.js";
import { contentsRouter } from "./routes/contents.js";
import { calendarRouter } from "./routes/calendar.js";
import { statsRouter } from "./routes/stats.js";

const app = express();
const PORT = process.env.PORT || 3001;
const allowedOrigins = [
    "http://localhost:5173",
    process.env.FRONTEND_URL,
].filter(Boolean) as string[];

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin) || origin.endsWith(".vercel.app")) {
                return callback(null, true);
            }
            return callback(new Error("Origen no permitido por CORS"));
        },
    })
);


app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());
app.get("/api/health", async (_req: Request, res: Response) => { try { await prisma.$queryRaw`SELECT 1`; res.json({ ok: true, service: "estudio-c3-api" }); } catch { res.status(500).json({ ok: false, error: "Database connection failed" }); } });
app.use("/api/workspaces", workspacesRouter);
app.use("/api/ideas", ideasRouter);
app.use("/api/contents", contentsRouter);
app.use("/api/calendar", calendarRouter);
app.use("/api/stats", statsRouter);
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => { console.error(err); res.status(500).json({ error: "Error interno del servidor" }); });
app.listen(PORT, () => { console.log("API listening on http://localhost:" + PORT); });

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log("API listening on http://localhost:" + PORT);
  });
}

export default app;

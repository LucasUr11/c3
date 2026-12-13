"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const prisma_js_1 = require("./db/prisma.js");
const workspaces_js_1 = require("./routes/workspaces.js");
const ideas_js_1 = require("./routes/ideas.js");
const contents_js_1 = require("./routes/contents.js");
const calendar_js_1 = require("./routes/calendar.js");
const stats_js_1 = require("./routes/stats.js");
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3001;
app.use((0, cors_1.default)({ origin: "http://localhost:5173" }));
app.use(express_1.default.json());
app.get("/api/health", async (_req, res) => { try {
    await prisma_js_1.prisma.$queryRaw `SELECT 1`;
    res.json({ ok: true, service: "estudio-c3-api" });
}
catch {
    res.status(500).json({ ok: false, error: "Database connection failed" });
} });
app.use("/api/workspaces", workspaces_js_1.workspacesRouter);
app.use("/api/ideas", ideas_js_1.ideasRouter);
app.use("/api/contents", contents_js_1.contentsRouter);
app.use("/api/calendar", calendar_js_1.calendarRouter);
app.use("/api/stats", stats_js_1.statsRouter);
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: "Error interno del servidor" }); });
app.listen(PORT, () => { console.log("API listening on http://localhost:" + PORT); });

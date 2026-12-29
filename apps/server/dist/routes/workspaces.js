import { Router } from "express";
import { prisma } from "../db/prisma.js";
export const workspacesRouter = Router();
workspacesRouter.get("/", async (_req, res, next) => {
    try {
        const workspaces = await prisma.workspace.findMany({ orderBy: { createdAt: "asc" } });
        res.json({ data: workspaces });
    }
    catch (err) {
        next(err);
    }
});
workspacesRouter.get("/default", async (_req, res, next) => {
    try {
        let workspace = await prisma.workspace.findFirst({ orderBy: { createdAt: "asc" } });
        if (!workspace) {
            const nextMonth = new Date();
            nextMonth.setMonth(nextMonth.getMonth() + 1);
            workspace = await prisma.workspace.create({
                data: {
                    ownerId: "local-owner",
                    name: "Studio Creativo",
                    plan: "free",
                    timezone: "America/Argentina/Cordoba",
                    aiUsageCount: 0,
                    aiUsageLimit: 10,
                    aiResetAt: nextMonth
                }
            });
        }
        res.json({ data: workspace });
    }
    catch (err) {
        next(err);
    }
});
workspacesRouter.patch("/:id", async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, plan, timezone } = req.body;
        const updated = await prisma.workspace.update({
            where: { id },
            data: {
                ...(typeof name === "string" && name.trim() ? { name: name.trim() } : {}),
                ...(plan === "free" || plan === "pro" ? { plan } : {}),
                ...(typeof timezone === "string" && timezone.trim() ? { timezone: timezone.trim() } : {})
            }
        });
        res.json({ data: updated });
    }
    catch (err) {
        next(err);
    }
});

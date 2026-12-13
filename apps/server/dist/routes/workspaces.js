"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.workspacesRouter = void 0;
const express_1 = require("express");
const prisma_js_1 = require("../db/prisma.js");
exports.workspacesRouter = (0, express_1.Router)();
exports.workspacesRouter.get("/", async (_req, res, next) => {
    try {
        const workspaces = await prisma_js_1.prisma.workspace.findMany({ orderBy: { createdAt: "asc" } });
        res.json({ data: workspaces });
    }
    catch (err) {
        next(err);
    }
});
exports.workspacesRouter.get("/default", async (_req, res, next) => {
    try {
        let workspace = await prisma_js_1.prisma.workspace.findFirst({ orderBy: { createdAt: "asc" } });
        if (!workspace) {
            const nextMonth = new Date();
            nextMonth.setMonth(nextMonth.getMonth() + 1);
            workspace = await prisma_js_1.prisma.workspace.create({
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
exports.workspacesRouter.patch("/:id", async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, plan, timezone } = req.body;
        const updated = await prisma_js_1.prisma.workspace.update({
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

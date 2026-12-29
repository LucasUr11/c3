import { Router } from "express";
import { prisma } from "../db/prisma.js";
export const ideasRouter = Router();
async function resolveWorkspaceId(workspaceId) {
    if (workspaceId && typeof workspaceId === "string")
        return workspaceId;
    const first = await prisma.workspace.findFirst({ orderBy: { createdAt: "asc" } });
    return first ? first.id : null;
}
ideasRouter.get("/", async (req, res, next) => {
    try {
        const workspaceId = await resolveWorkspaceId(req.query.workspaceId);
        if (!workspaceId)
            return res.json({ data: [] });
        const status = typeof req.query.status === "string" ? req.query.status : undefined;
        const ideas = await prisma.idea.findMany({
            where: { workspaceId, ...(status ? { status } : {}) },
            orderBy: { createdAt: "desc" }
        });
        res.json({ data: ideas });
    }
    catch (err) {
        next(err);
    }
});
ideasRouter.post("/", async (req, res, next) => {
    try {
        const { rawText, title, notes, workspaceId: bodyWsId } = req.body;
        if (!rawText || !rawText.trim()) {
            return res.status(400).json({ error: "rawText es obligatorio" });
        }
        const workspaceId = await resolveWorkspaceId(bodyWsId);
        if (!workspaceId) {
            return res.status(400).json({ error: "No existe un workspace disponible" });
        }
        const cleanText = rawText.trim();
        const derivedTitle = title && title.trim() ? title.trim() : cleanText.slice(0, 80);
        const idea = await prisma.idea.create({
            data: {
                workspaceId,
                rawText: cleanText,
                title: derivedTitle,
                notes: typeof notes === "string" ? notes.trim() : null,
                status: "raw"
            }
        });
        res.status(201).json({ data: idea });
    }
    catch (err) {
        next(err);
    }
});
ideasRouter.patch("/:id", async (req, res, next) => {
    try {
        const { id } = req.params;
        const { title, notes, status, rawText } = req.body;
        const validStatuses = ["raw", "developing", "promoted", "archived"];
        const updated = await prisma.idea.update({
            where: { id },
            data: {
                ...(typeof title === "string" ? { title: title.trim() } : {}),
                ...(typeof notes === "string" ? { notes: notes.trim() } : {}),
                ...(typeof rawText === "string" && rawText.trim() ? { rawText: rawText.trim() } : {}),
                ...(status && validStatuses.includes(status) ? { status } : {})
            }
        });
        res.json({ data: updated });
    }
    catch (err) {
        next(err);
    }
});
ideasRouter.delete("/:id", async (req, res, next) => {
    try {
        await prisma.idea.delete({ where: { id: req.params.id } });
        res.json({ ok: true });
    }
    catch (err) {
        next(err);
    }
});
ideasRouter.post("/:id/promote", async (req, res, next) => {
    try {
        const { id } = req.params;
        const { channel, format, title, summary } = req.body;
        const idea = await prisma.idea.findUnique({ where: { id } });
        if (!idea)
            return res.status(404).json({ error: "Idea no encontrada" });
        const result = await prisma.$transaction(async (tx) => {
            const content = await tx.content.create({
                data: {
                    workspaceId: idea.workspaceId,
                    title: (title && title.trim()) || idea.title || idea.rawText.slice(0, 80),
                    summary: (summary && summary.trim()) || idea.notes || idea.rawText,
                    channel: channel || "youtube",
                    format: format || "short_reel",
                    status: "idea"
                }
            });
            const updatedIdea = await tx.idea.update({
                where: { id: idea.id },
                data: { status: "promoted", promotedContentId: content.id }
            });
            return { idea: updatedIdea, content };
        });
        res.status(201).json({ data: result });
    }
    catch (err) {
        next(err);
    }
});

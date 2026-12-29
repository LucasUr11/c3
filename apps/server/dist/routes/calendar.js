import { Router } from "express";
import { prisma } from "../db/prisma.js";
export const calendarRouter = Router();
async function resolveWorkspaceId(workspaceId) {
    if (workspaceId && typeof workspaceId === "string")
        return workspaceId;
    const first = await prisma.workspace.findFirst({ orderBy: { createdAt: "asc" } });
    return first ? first.id : null;
}
calendarRouter.get("/", async (req, res, next) => {
    try {
        const workspaceId = await resolveWorkspaceId(req.query.workspaceId);
        if (!workspaceId)
            return res.json({ data: { tasks: [], scheduledContents: [] } });
        const [tasks, scheduledContents] = await Promise.all([
            prisma.calendarTask.findMany({
                where: { workspaceId },
                include: { content: { select: { id: true, title: true, channel: true, format: true, status: true } } },
                orderBy: { dueAt: "asc" }
            }),
            prisma.content.findMany({
                where: { workspaceId, scheduledAt: { not: null } },
                orderBy: { scheduledAt: "asc" }
            })
        ]);
        res.json({ data: { tasks, scheduledContents } });
    }
    catch (err) {
        next(err);
    }
});
calendarRouter.post("/tasks", async (req, res, next) => {
    try {
        const { title, dueAt, reminderMinutesBefore, contentId, workspaceId: bodyWsId } = req.body;
        if (!title || !title.trim() || !dueAt) {
            return res.status(400).json({ error: "title y dueAt son obligatorios" });
        }
        const workspaceId = await resolveWorkspaceId(bodyWsId);
        if (!workspaceId) {
            return res.status(400).json({ error: "No existe un workspace disponible" });
        }
        const parsedDate = new Date(dueAt);
        if (Number.isNaN(parsedDate.getTime())) {
            return res.status(400).json({ error: "dueAt no es una fecha valida" });
        }
        const task = await prisma.calendarTask.create({
            data: {
                workspaceId,
                title: title.trim(),
                dueAt: parsedDate,
                reminderMinutesBefore: typeof reminderMinutesBefore === "number" ? reminderMinutesBefore : null,
                contentId: contentId || null
            }
        });
        res.status(201).json({ data: task });
    }
    catch (err) {
        next(err);
    }
});
calendarRouter.patch("/tasks/:id", async (req, res, next) => {
    try {
        const { id } = req.params;
        const { title, dueAt, completed, reminderMinutesBefore } = req.body;
        const updated = await prisma.calendarTask.update({
            where: { id },
            data: {
                ...(typeof title === "string" && title.trim() ? { title: title.trim() } : {}),
                ...(dueAt ? { dueAt: new Date(dueAt) } : {}),
                ...(typeof completed === "boolean" ? { completed } : {}),
                ...(reminderMinutesBefore !== undefined ? { reminderMinutesBefore } : {})
            }
        });
        res.json({ data: updated });
    }
    catch (err) {
        next(err);
    }
});
calendarRouter.delete("/tasks/:id", async (req, res, next) => {
    try {
        await prisma.calendarTask.delete({ where: { id: req.params.id } });
        res.json({ ok: true });
    }
    catch (err) {
        next(err);
    }
});

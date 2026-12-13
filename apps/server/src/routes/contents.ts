import { Router } from "express";
import { prisma } from "../db/prisma.js";

export const contentsRouter = Router();

const VALID_CHANNELS = ["youtube", "instagram", "tiktok", "other"];
const VALID_FORMATS = ["long_video", "short_reel", "carousel", "story", "other"];
const VALID_STATUSES = ["idea", "pending", "published"];
const VALID_STAGES = ["script", "editing", "review"];

async function resolveWorkspaceId(workspaceId?: string): Promise<string | null> {
  if (workspaceId && typeof workspaceId === "string") return workspaceId;
  const first = await prisma.workspace.findFirst({ orderBy: { createdAt: "asc" } });
  return first ? first.id : null;
}

contentsRouter.get("/", async (req, res, next) => {
  try {
    const workspaceId = await resolveWorkspaceId(req.query.workspaceId as string | undefined);
    if (!workspaceId) return res.json({ data: [] });
    const status = typeof req.query.status === "string" && VALID_STATUSES.includes(req.query.status) ? req.query.status : undefined;
    const channel = typeof req.query.channel === "string" && VALID_CHANNELS.includes(req.query.channel) ? req.query.channel : undefined;
    const format = typeof req.query.format === "string" && VALID_FORMATS.includes(req.query.format) ? req.query.format : undefined;
    const q = typeof req.query.q === "string" && req.query.q.trim() ? req.query.q.trim() : undefined;
    const contents = await prisma.content.findMany({
      where: {
        workspaceId,
        ...(status ? { status } : {}),
        ...(channel ? { channel } : {}),
        ...(format ? { format } : {}),
        ...(q ? { title: { contains: q } } : {})
      },
      orderBy: { updatedAt: "desc" }
    });
    res.json({ data: contents });
  } catch (err) {
    next(err);
  }
});

contentsRouter.post("/", async (req, res, next) => {
  try {
    const { title, summary, channel, format, status, productionStage, scheduledAt, workspaceId: bodyWsId } = req.body as {
      title?: string; summary?: string; channel?: string; format?: string; status?: string; productionStage?: string | null; scheduledAt?: string | null; workspaceId?: string;
    };
    if (!title || !title.trim()) {
      return res.status(400).json({ error: "title es obligatorio" });
    }
    const workspaceId = await resolveWorkspaceId(bodyWsId);
    if (!workspaceId) {
      return res.status(400).json({ error: "No existe un workspace disponible" });
    }
    const content = await prisma.content.create({
      data: {
        workspaceId,
        title: title.trim(),
        summary: typeof summary === "string" ? summary.trim() : null,
        channel: channel && VALID_CHANNELS.includes(channel) ? channel : "youtube",
        format: format && VALID_FORMATS.includes(format) ? format : "short_reel",
        status: status && VALID_STATUSES.includes(status) ? status : "pending",
        productionStage: productionStage && VALID_STAGES.includes(productionStage) ? productionStage : "script",
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null
      }
    });
    res.status(201).json({ data: content });
  } catch (err) {
    next(err);
  }
});

contentsRouter.patch("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, summary, channel, format, status, productionStage, scheduledAt, publishedAt } = req.body as {
      title?: string; summary?: string | null; channel?: string; format?: string; status?: string; productionStage?: string | null; scheduledAt?: string | null; publishedAt?: string | null;
    };
    const updated = await prisma.content.update({
      where: { id },
      data: {
        ...(typeof title === "string" && title.trim() ? { title: title.trim() } : {}),
        ...(summary !== undefined ? { summary: summary ? summary.trim() : null } : {}),
        ...(channel && VALID_CHANNELS.includes(channel) ? { channel } : {}),
        ...(format && VALID_FORMATS.includes(format) ? { format } : {}),
        ...(status && VALID_STATUSES.includes(status) ? { status } : {}),
        ...(productionStage !== undefined ? { productionStage: productionStage && VALID_STAGES.includes(productionStage) ? productionStage : null } : {}),
        ...(scheduledAt !== undefined ? { scheduledAt: scheduledAt ? new Date(scheduledAt) : null } : {}),
        ...(publishedAt !== undefined ? { publishedAt: publishedAt ? new Date(publishedAt) : null } : {})
      }
    });
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

contentsRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.content.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

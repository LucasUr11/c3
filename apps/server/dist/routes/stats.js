"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.statsRouter = void 0;
const express_1 = require("express");
const prisma_js_1 = require("../db/prisma.js");
exports.statsRouter = (0, express_1.Router)();
async function resolveWorkspaceId(workspaceId) {
    if (workspaceId && typeof workspaceId === "string")
        return workspaceId;
    const first = await prisma_js_1.prisma.workspace.findFirst({ orderBy: { createdAt: "asc" } });
    return first ? first.id : null;
}
exports.statsRouter.get("/", async (req, res, next) => {
    try {
        const workspaceId = await resolveWorkspaceId(req.query.workspaceId);
        if (!workspaceId) {
            return res.json({
                data: {
                    counts: { ideas: 0, pendingContents: 0, publishedContents: 0, totalContents: 0 },
                    byChannel: [],
                    byFormat: [],
                    byStage: { script: 0, editing: 0, review: 0 }
                }
            });
        }
        const [ideasCount, contents, pendingTasksCount] = await Promise.all([
            prisma_js_1.prisma.idea.count({ where: { workspaceId, status: { not: "archived" } } }),
            prisma_js_1.prisma.content.findMany({ where: { workspaceId } }),
            prisma_js_1.prisma.calendarTask.count({ where: { workspaceId, completed: false } })
        ]);
        let pendingContents = 0;
        let publishedContents = 0;
        const channelMap = {};
        const formatMap = {};
        const stageMap = { script: 0, editing: 0, review: 0 };
        for (const item of contents) {
            if (item.status === "pending")
                pendingContents += 1;
            if (item.status === "published")
                publishedContents += 1;
            channelMap[item.channel] = (channelMap[item.channel] ?? 0) + 1;
            formatMap[item.format] = (formatMap[item.format] ?? 0) + 1;
            if (item.status === "pending" && item.productionStage && item.productionStage in stageMap) {
                stageMap[item.productionStage] += 1;
            }
        }
        res.json({
            data: {
                counts: {
                    ideas: ideasCount,
                    pendingContents,
                    publishedContents,
                    totalContents: contents.length,
                    pendingTasks: pendingTasksCount
                },
                byChannel: Object.entries(channelMap).map(([channel, count]) => ({ channel, count })),
                byFormat: Object.entries(formatMap).map(([format, count]) => ({ format, count })),
                byStage: stageMap
            }
        });
    }
    catch (err) {
        next(err);
    }
});

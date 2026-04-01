import type { TaskDefinition } from "./taskTypes";

export const BUILTIN_TASKS: TaskDefinition[] = [
  {
    id: "t1-onboarding",
    title: "入门：创建并选中精灵",
    description: "完成创建精灵与选中精灵两步，熟悉编辑器基本操作。",
    steps: [
      {
        id: "create-sprite",
        title: "创建一个精灵",
        description: "在场景中创建至少 2 个项目精灵（含默认目标1）。",
        check: ({ snapshot }) => {
          if (snapshot.spritesCount >= 2) return { ok: true };
          return {
            ok: false,
            hint: "点击对象面板右上角「新建精灵」。",
            detail: {
              stepId: "create-sprite",
              expected: "spritesCount >= 2",
              actual: `spritesCount=${snapshot.spritesCount}`,
              related: { type: "snapshot", key: "spritesCount" },
            },
          };
        },
      },
      {
        id: "select-sprite",
        title: "点击选中精灵",
        description: "点击场景中的任意项目精灵，使其被选中并高亮。",
        check: ({ snapshot }) => {
          if (snapshot.selectedObject?.kind === "sprite") return { ok: true };
          return {
            ok: false,
            hint: "在场景里点击一个方块/球体/胶囊精灵。",
            detail: {
              stepId: "select-sprite",
              expected: "selectedObject.kind === sprite",
              actual: `selectedObject=${snapshot.selectedObject ? `${snapshot.selectedObject.kind}:${snapshot.selectedObject.id}` : "null"}`,
              related: { type: "snapshot", key: "selectedObject" },
            },
          };
        },
      },
    ],
  },
  {
    id: "t2-run-and-broadcast",
    title: "运行：触发一次广播",
    description: "点击运行后，脚本应至少广播一次消息。",
    evaluateOn: "onRunEnd",
    steps: [
      {
        id: "broadcast-once",
        title: "至少广播一次",
        check: ({ events }) => {
          if (events.lastBroadcast?.name) return { ok: true };
          return {
            ok: false,
            hint: "在绿旗脚本里添加「广播 message1」并运行。",
            detail: {
              stepId: "broadcast-once",
              expected: "eventReadModel.lastBroadcast != null",
              actual: "lastBroadcast=null",
              related: { type: "eventReadModel", key: "lastBroadcast" },
            },
          };
        },
      },
    ],
  },
];


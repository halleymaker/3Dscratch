/**
 * ESM 入口：与 `RuntimeFacade.ts` 等价，便于要求 `.js` 路径的工具链引用。
 * @see ./RuntimeFacade.ts
 */
export {
  execution,
  events,
  objects,
  sensing,
  variables,
  physics,
  media,
  runtimeFacade,
  getRuntimeFacade,
} from "./RuntimeFacade.ts";

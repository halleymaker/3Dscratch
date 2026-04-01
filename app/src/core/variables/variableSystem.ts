export type VariableScope = "global";

export type VariableValue = unknown;

/**
 * Phase3：变量/列表系统（最小可用）
 * - 先实现全局作用域（global）
 * - 与 Scratch 的 1-based 列表索引对齐
 */
export class VariableSystem {
  private variables = new Map<string, VariableValue>();
  private lists = new Map<string, VariableValue[]>();

  scope: VariableScope = "global";

  setVariable(name: string, value: VariableValue): void {
    this.variables.set(name, value);
  }

  getVariable(name: string): VariableValue {
    return this.variables.get(name);
  }

  changeVariable(name: string, delta: unknown): void {
    const cur = Number(this.getVariable(name) ?? 0);
    const d = Number(delta ?? 0);
    const next = (Number.isFinite(cur) ? cur : 0) + (Number.isFinite(d) ? d : 0);
    this.setVariable(name, next);
  }

  createList(name: string, initialValues: VariableValue[] = []): void {
    this.lists.set(name, [...initialValues]);
  }

  getList(name: string): VariableValue[] {
    return this.lists.get(name) ?? [];
  }

  private toIndex(index1Based: unknown): number {
    const idx = Math.floor(Number(index1Based ?? 0));
    return idx - 1;
  }

  getListItem(listName: string, index1Based: unknown): VariableValue {
    const idx0 = this.toIndex(index1Based);
    const list = this.getList(listName);
    return list[idx0];
  }

  setListItem(listName: string, index1Based: unknown, value: VariableValue): void {
    const idx0 = this.toIndex(index1Based);
    if (idx0 < 0) return;
    const list = [...this.getList(listName)];
    list[idx0] = value;
    this.lists.set(listName, list);
  }

  insertListItem(listName: string, index1Based: unknown, value: VariableValue): void {
    const idx0 = this.toIndex(index1Based);
    const list = [...this.getList(listName)];
    const at = Math.max(0, Math.min(list.length, Number.isFinite(idx0) ? idx0 : list.length));
    list.splice(at, 0, value);
    this.lists.set(listName, list);
  }

  deleteListItem(listName: string, index1Based: unknown): void {
    const idx0 = this.toIndex(index1Based);
    const list = [...this.getList(listName)];
    if (idx0 < 0 || idx0 >= list.length) return;
    list.splice(idx0, 1);
    this.lists.set(listName, list);
  }

  addToList(listName: string, value: VariableValue): void {
    const list = [...this.getList(listName)];
    list.push(value);
    this.lists.set(listName, list);
  }

  getListLength(listName: string): number {
    return this.getList(listName).length;
  }

  listContains(listName: string, value: VariableValue): boolean {
    const list = this.getList(listName);
    return list.some((v) => v === value);
  }

  // 预留：后续接 localStorage 或项目序列化
  saveToStorage(): void {}
  loadFromStorage(): void {}
}


export class VariableSystem {
  variables = new Map();
  lists = new Map();
  scope = "global";
  setVariable(name, value) { this.variables.set(name, value); }
  getVariable(name) { return this.variables.get(name); }
  changeVariable(name, delta) { this.setVariable(name, (Number(this.getVariable(name))||0) + Number(delta)); }
  createList(name, initialValues = []) { this.lists.set(name, [...initialValues]); }
  getListItem(name, index) { return (this.lists.get(name)||[])[index-1]; }
  setListItem(name, index, value) { const list = this.lists.get(name)||[]; list[index-1]=value; this.lists.set(name, list); }
  saveToStorage() {}
  loadFromStorage() {}
}

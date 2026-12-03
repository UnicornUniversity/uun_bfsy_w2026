const registry = {};

window.Uu5Loader = {
  resolve(name) {
    return name || null;
  },
  config() {
    return { imports: {}, meta: {}, dependencyMap: {}, scopes: {} };
  },
  get(name) {
    const key = String(name || "");
    if (key.includes("uu5g05-elements")) return registry.elements || null;
    if (key.includes("uu5g05")) return registry.core || null;
    return null;
  },
  import(name) {
    return Promise.resolve(this.get(name));
  },
  refreshCache() {
    return Promise.resolve();
  },
};

export function registerUu5(core, elements) {
  registry.core = core;
  registry.elements = elements;
}

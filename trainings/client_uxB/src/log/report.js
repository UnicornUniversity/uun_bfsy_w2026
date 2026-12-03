import { postLog } from "../api.js";

export function createReporter(post) {
  let token = null;
  return {
    setToken(next) {
      token = next || null;
    },
    async report(entry) {
      if (!token) return false;
      try {
        await post(token, entry);
        return true;
      } catch {
        return false;
      }
    },
  };
}

export const logReporter = createReporter(postLog);

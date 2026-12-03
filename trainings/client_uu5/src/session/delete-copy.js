import { isSeries } from "../utils/session.js";

export function deleteCopy(session) {
  return { name: session.name, start: session.start, series: isSeries(session) };
}

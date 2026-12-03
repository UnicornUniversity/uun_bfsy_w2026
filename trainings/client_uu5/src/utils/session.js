export { planFromThisWeek, weekStart } from "./session/week.js";
export { canChangeOwnAttendance, canRemoveParticipant, isSeries, managesRoster, occupancyColor, seesAttendance, visibleSessions } from "./session/access.js";

export const Session = {
  Keys: {
    START: "start",
    NAME: "name",
    TRAINER: "trainer",
    ROOM: "room",
    DURATION: "duration",
    OCCUPANCY: "occupancy",
    ACTIONS: "actions",
  },
  Scope: {
    ALL: "all",
    MINE: "mine",
    PAST: "past",
  },
};

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "gym-training-locale";

const MESSAGES = {
  en: {
    "dialog.close": "Close",
    "dialog.cancel": "Cancel",
    "app.title": "Class board",
    "lang.label": "Language",
    "login.lede": "Sign in to see the schedule and confirm your attendance.",
    "login.name": "Name",
    "login.password": "Password",
    "login.submit": "Sign in",
    "login.pending": "Signing in…",
    "login.hint":
      "Demo accounts use the same word for the name and the password.",
    "board.which": "Which trainings to show",
    "board.all": "All trainings",
    "board.allShort": "All",
    "board.mine": "My trainings",
    "board.mineShort": "Mine",
    "board.previous": "Previous trainings",
    "board.previousShort": "Previous",
    "board.new": "New training",
    "board.logout": "Log out",
    "board.loading": "Loading the board.",
    "board.reload": "Reload",
    "theme.label": "Theme",
    "theme.lime": "Lime",
    "theme.clay": "Clay",
    "theme.navy": "Navy",
    "board.emptyMine":
      "You have no trainings yet. Confirm your attendance on the board.",
    "board.emptyAll": "The board is empty.",
    "board.emptyUpcoming": "Nothing is scheduled yet.",
    "board.list": "Trainings",
    "notice.confirmed": "You are going to {name}.",
    "notice.confirmedPass":
      "You are going to {name}. One entry came off your pass.",
    "notice.confirmedDoor": "You are going to {name}. Pay at the door.",
    "notice.confirmedGuests": "For {name} you are bringing {count} more.",
    "notice.guestsNone": "For {name} you are not bringing anyone else.",
    "notice.left": "You are not going to {name}.",
    "notice.added": "Training added.",
    "notice.deleted": "{name} is deleted.",
    "notice.addedMany": "Training added as {count} {unit}.",
    "unit.session": "session",
    "unit.sessions": "sessions",
    "row.go": "Going",
    "row.stay": "Not going",
    "row.full": "Full",
    "row.extraHint": "Extra people, from 0 to 4",
    "row.attendance": "Attendance",
    "row.delete": "Delete",
    "row.deleting": "Deleting…",
    "row.confirmDeleteTitle": "Delete training",
    "row.confirmDelete":
      "Delete {name}, {when}? Entries taken from a pass are returned.",
    "row.confirmDeleteSeries":
      "Delete {name}, {when}? The other dates in this series stay. Entries taken from a pass are returned.",
    "row.loadingAttendance": "Loading attendance.",
    "row.nobody": "No one has confirmed.",
    "row.remove": "Remove",
    "row.removing": "Removing…",
    "row.extraOne": "1 extra",
    "row.extraFew": "{count} extra",
    "row.extraMany": "{count} extra",
    "row.unknown": "Unknown",
    "row.roster": "{named} confirmed.",
    "row.rosterGuests": "{named} confirmed, plus {guests} extra people.",
    "row.anonymous": "{count} taken spots are not linked to an account.",
    "row.minutes": "{count} min",
    "status.open": "Open",
    "status.full": "Full",
    "status.confirmed": "Confirmed",
    "pass.line": "Pass · {count} entries left",
    "pass.empty": "No pass · pay at the door",
    "pass.used": "From the pass",
    "pass.door": "Pay at the door",
    "pass.noEntries": "No entries",
    "pass.left": "{count} left",
    "pass.balance": "{count} {unit} left",
    "pass.noneShort": "No pass",
    "pass.onPass": "{count} {unit} left on the pass",
    "pass.who": "User",
    "pass.add": "Add pass",
    "pass.adding": "Adding…",
    "pass.added": "Pass added for {name}. {count} entries left.",
    "pass.confirmAddTitle": "Add a pass",
    "pass.confirmAdd":
      "{name} will get a pack of 10 entries. Today's trainings will be paid from it.",
    "pass.revoke": "Cancel pass",
    "pass.revoking": "Cancelling…",
    "pass.revoked": "Pass cancelled for {name}. {count} entries left.",
    "pass.confirmRevokeTitle": "Cancel a pass",
    "pass.confirmRevoke": "{name} will lose one unused pack of 10 entries.",
    "pass.history": "Pass history",
    "pass.historyLoading": "Loading pass history.",
    "pass.historyEmpty": "No pass activity yet.",
    "pass.event.issue": "Pass added",
    "pass.event.use": "Entry taken",
    "pass.event.refund": "Entry returned",
    "pass.event.revoke": "Pack cancelled",
    "unit.entry": "entry",
    "unit.entries": "entries",
    "unit.entriesMany": "entries",
    "members.title": "Members",
    "members.back": "Back to the board",
    "members.loading": "Loading members.",
    "members.empty": "There are no members.",
    "role.admin": "Administrator",
    "role.trainer": "Trainer",
    "role.member": "Member",
    "pattern.none": "Does not repeat",
    "pattern.daily": "Every day",
    "pattern.weekdays": "Every weekday",
    "pattern.weekly": "Every {days}",
    "pattern.weeklyEmpty": "Every week",
    "pattern.until": "until {date}",
    "day.short.0": "Sun",
    "day.short.1": "Mon",
    "day.short.2": "Tue",
    "day.short.3": "Wed",
    "day.short.4": "Thu",
    "day.short.5": "Fri",
    "day.short.6": "Sat",
    "day.long.0": "Sunday",
    "day.long.1": "Monday",
    "day.long.2": "Tuesday",
    "day.long.3": "Wednesday",
    "day.long.4": "Thursday",
    "day.long.5": "Friday",
    "day.long.6": "Saturday",
    "day.join": " and ",
    "create.title": "New training",
    "create.hint":
      "A repeat is saved as separate sessions. Drop a date you do not want, such as a public holiday.",
    "create.dates": "{count} {unit} will be added.",
    "create.drop": "Drop",
    "create.dropDate": "Drop {date}",
    "create.noDates": "Every date is dropped.",
    "create.name": "Name",
    "create.trainer": "Trainer",
    "create.copyWeek": "Copy this week",
    "create.copying": "Loading the week…",
    "create.copyEmpty": "{name} has no training this week.",
    "create.copyReady":
      "Next week gets {count} {unit}. Drop a day that will not happen.",
    "create.copyAlready":
      "{count} {unit} are already next week, so they are left out.",
    "create.copySubmit": "Plan next week",
    "create.planning": "Planning…",
    "create.noTrainer": "No trainer",
    "create.room": "Room",
    "create.duration": "Duration (minutes)",
    "create.capacity": "Capacity",
    "create.starts": "Starts",
    "create.repeats": "Repeats",
    "create.none": "Does not repeat",
    "create.daily": "Every day",
    "create.weekdays": "Every weekday",
    "create.weekly": "Selected days",
    "create.lastDate": "Last date",
    "create.days": "Days",
    "create.cancel": "Cancel",
    "create.pending": "Adding…",
    "create.submit": "Add training",
    "error.serverDown": "The server is not running.",
    "error.failed": "The request failed.",
    "error.badLogin": "Username or password is wrong.",
    "error.signInRequired": "Sign in is required.",
    "error.forbidden": "You cannot do this.",
    "error.adminOnly": "Only an administrator can do this.",
    "error.passStaff": "Only an administrator or a trainer can change a pass.",
    "error.cannotRemove": "You cannot remove this person.",
    "error.notFound": "That was not found.",
    "error.trainingMissing": "Training was not found.",
    "error.alreadyConfirmed": "You are already confirmed for this training.",
    "error.full": "This training is full.",
    "error.notEnoughRoom": "There is not enough room for you and your guests.",
    "error.badGuests": "Guests must be a whole number from 0 to 4.",
    "error.guestChanged": "The guest count changed. Try again.",
    "error.notConfirmed": "You are not confirmed for this training.",
    "error.past": "This training has already started.",
    "error.trainerSeat": "The trainer of this training does not take a place.",
    "error.ownPass": "You can only see your own pass.",
    "error.userMissing": "User was not found.",
    "error.chooseUser": "Choose a user.",
    "error.notMember": "A pass can only be added for a member.",
    "error.passUsed":
      "This pass has already been used. A pack can be cancelled only while all 10 entries are still unused.",
    "error.noPass": "This member has no pass to cancel.",
    "error.members": "You cannot list members.",
    "error.unexpected": "Unexpected error.",
    "error.invalid": "Check the values and try again.",
    "error.needWeekday": "Select at least one weekday.",
    "error.needUntil": "Enter the last date.",
    "error.needIntegers": "Duration and capacity must be whole numbers.",
    "error.trainerMissing": "Trainer was not found.",
    "error.trainerRequired": "Trainer is required.",
    "error.badRecurrence": "Repeats must be none, daily, weekdays, or weekly.",
    "error.badStart": "Enter the start as a date and time.",
    "error.badWeekday":
      "Weekdays are numbered 0 (Sunday) through 6 (Saturday).",
    "error.badUntil": "Enter the last date as 2026-11-30 or 30. 11. 2026.",
    "error.untilOrder": "The last date must be on or after the start.",
    "error.noSessions": "No sessions fall between the start and the last date.",
    "error.tooLong": "That repeat is too long. Half a year is the longest.",
    "error.notInRepeat": "One of the dates is not part of this repeat.",
    "error.badBody": "Body must be a JSON object.",
    "error.badJson": "Body must be JSON.",
    "error.tooLarge": "Request body is too large.",
  },
  cs: {
    "dialog.close": "Zavřít",
    "dialog.cancel": "Zrušit",
    "app.title": "Rozvrh",
    "lang.label": "Jazyk",
    "login.lede": "Přihlas se, ať vidíš rozvrh a můžeš potvrdit účast.",
    "login.name": "Jméno",
    "login.password": "Heslo",
    "login.submit": "Přihlásit se",
    "login.pending": "Přihlašuji…",
    "login.hint": "Ukázkové účty mají heslo stejné jako jméno.",
    "board.which": "Které tréninky ukázat",
    "board.all": "Všechny tréninky",
    "board.allShort": "Všechny",
    "board.mine": "Moje tréninky",
    "board.mineShort": "Jen moje",
    "board.previous": "Předchozí tréninky",
    "board.previousShort": "Předchozí",
    "board.new": "Nový trénink",
    "board.logout": "Odhlásit",
    "board.loading": "Načítám rozvrh.",
    "board.reload": "Obnovit",
    "theme.label": "Téma",
    "theme.lime": "Limetka",
    "theme.clay": "Cihla",
    "theme.navy": "Modř",
    "board.emptyMine": "Zatím nemáš žádný trénink. Potvrď účast v rozvrhu.",
    "board.emptyAll": "Rozvrh je prázdný.",
    "board.emptyUpcoming": "V rozvrhu zatím nic není.",
    "board.list": "Tréninky",
    "notice.confirmed": "Na {name} jdeš.",
    "notice.confirmedPass":
      "Na {name} jdeš. Z permanentky se odečetl jeden vstup.",
    "notice.confirmedDoor": "Na {name} jdeš. Zaplatíš na místě.",
    "notice.confirmedGuests": "Na {name} bereš {count} další.",
    "notice.guestsNone": "Na {name} jsi bez dalších lidí.",
    "notice.left": "Na {name} nejdeš.",
    "notice.added": "Trénink je přidaný.",
    "notice.deleted": "Trénink {name} je smazaný.",
    "notice.addedMany": "Trénink je přidaný jako {count} {unit}.",
    "unit.session": "termín",
    "unit.sessions": "termíny",
    "unit.sessionsMany": "termínů",
    "row.go": "Jdu",
    "row.stay": "Nejdu",
    "row.full": "Plno",
    "row.extraHint": "Další lidé, 0 až 4",
    "row.attendance": "Docházka",
    "row.delete": "Smazat",
    "row.deleting": "Mažu…",
    "row.confirmDeleteTitle": "Smazat trénink",
    "row.confirmDelete":
      "Smazat {name}, {when}? Vstupy stržené z permanentky se vrátí.",
    "row.confirmDeleteSeries":
      "Smazat {name}, {when}? Ostatní termíny této řady zůstanou. Vstupy stržené z permanentky se vrátí.",
    "row.loadingAttendance": "Načítám docházku.",
    "row.nobody": "Nikdo není přihlášený.",
    "row.remove": "Odebrat",
    "row.removing": "Odebírám…",
    "row.extraOne": "1 další",
    "row.extraFew": "{count} další",
    "row.extraMany": "{count} dalších",
    "row.unknown": "Neznámý",
    "row.roster": "Přihlášených účtů je {named}.",
    "row.rosterGuests": "Přihlášených účtů je {named}, dalších lidí {guests}.",
    "row.anonymous": "{count} obsazených není vázaných na účet.",
    "row.minutes": "{count} min",
    "status.open": "Volno",
    "status.full": "Plno",
    "status.confirmed": "Potvrzeno",
    "pass.line": "Permanentka · zbývá {count} vstupů",
    "pass.empty": "Bez permanentky · platí se na místě",
    "pass.used": "Z permanentky",
    "pass.door": "Platba na místě",
    "pass.noEntries": "Bez vstupů",
    "pass.left": "zbývá {count}",
    "pass.balance": "zbývá {count} {unit}",
    "pass.noneShort": "Bez permanentky",
    "pass.onPass": "Na permanentce zbývá {count} {unit}",
    "pass.who": "Uživatel",
    "pass.add": "Přidat permanentku",
    "pass.adding": "Přidávám…",
    "pass.added": "Permanentka pro {name} přidána. Zbývá {count} vstupů.",
    "pass.confirmAddTitle": "Přidat permanentku",
    "pass.confirmAdd":
      "{name} dostane permanentku na 10 vstupů. Vstupy z dnešních tréninků se z ní odečtou.",
    "pass.revoke": "Zrušit permanentku",
    "pass.revoking": "Ruším…",
    "pass.revoked": "Permanentka pro {name} zrušena. Zbývá {count} vstupů.",
    "pass.confirmRevokeTitle": "Zrušit permanentku",
    "pass.confirmRevoke": "{name} přijde o jeden nepoužitý balíček 10 vstupů.",
    "pass.history": "Historie čerpání",
    "pass.historyLoading": "Načítám historii čerpání.",
    "pass.historyEmpty": "Z permanentky se ještě nečerpalo.",
    "pass.event.issue": "Přidána permanentka",
    "pass.event.use": "Odebrán vstup",
    "pass.event.refund": "Vrácen vstup",
    "pass.event.revoke": "Zrušen balíček",
    "unit.entry": "vstup",
    "unit.entries": "vstupy",
    "unit.entriesMany": "vstupů",
    "members.title": "Členové",
    "members.back": "Zpět na rozvrh",
    "members.loading": "Načítám členy.",
    "members.empty": "Žádní členové tu nejsou.",
    "role.admin": "Administrátor",
    "role.trainer": "Trenér",
    "role.member": "Člen",
    "pattern.none": "Neopakuje se",
    "pattern.daily": "Každý den",
    "pattern.weekdays": "Každý pracovní den",
    "pattern.weekly": "Každý týden: {days}",
    "pattern.weeklyEmpty": "Každý týden",
    "pattern.until": "do {date}",
    "day.short.0": "ne",
    "day.short.1": "po",
    "day.short.2": "út",
    "day.short.3": "st",
    "day.short.4": "čt",
    "day.short.5": "pá",
    "day.short.6": "so",
    "day.long.0": "neděle",
    "day.long.1": "pondělí",
    "day.long.2": "úterý",
    "day.long.3": "středa",
    "day.long.4": "čtvrtek",
    "day.long.5": "pátek",
    "day.long.6": "sobota",
    "day.join": " a ",
    "create.title": "Nový trénink",
    "create.hint":
      "Opakování se uloží jako samostatné termíny. Den, který nechceš, třeba státní svátek, vyřaď.",
    "create.dates": "Naplánuje se {count} {unit}.",
    "create.drop": "Vyřadit",
    "create.dropDate": "Vyřadit {date}",
    "create.noDates": "Všechny termíny jsou vyřazené.",
    "create.name": "Název",
    "create.trainer": "Trenér",
    "create.copyWeek": "Převzít z tohoto týdne",
    "create.copying": "Načítám týden…",
    "create.copyEmpty": "{name} tento týden žádný trénink nemá.",
    "create.copyReady":
      "Příští týden se doplní {count} {unit}. Den, který nebude, vyřaď.",
    "create.copyAlready": "{count} {unit} už příští týden je, ty se nepřidají.",
    "create.copySubmit": "Naplánovat příští týden",
    "create.planning": "Plánuji…",
    "create.noTrainer": "Žádný trenér",
    "create.room": "Místnost",
    "create.duration": "Délka (minuty)",
    "create.capacity": "Kapacita",
    "create.starts": "Začátek",
    "create.repeats": "Opakování",
    "create.none": "Neopakuje se",
    "create.daily": "Každý den",
    "create.weekdays": "Každý pracovní den",
    "create.weekly": "Vybrané dny",
    "create.lastDate": "Poslední den",
    "create.days": "Dny",
    "create.cancel": "Zrušit",
    "create.pending": "Přidávám…",
    "create.submit": "Přidat trénink",
    "error.serverDown": "Server neběží.",
    "error.failed": "Požadavek se nepovedl.",
    "error.badLogin": "Jméno nebo heslo nesedí.",
    "error.signInRequired": "Je potřeba se přihlásit.",
    "error.forbidden": "Tohle nemůžeš udělat.",
    "error.adminOnly": "Tohle může jen administrátor.",
    "error.passStaff":
      "Permanentku může přidat nebo zrušit jen administrátor nebo trenér.",
    "error.cannotRemove": "Tohoto člověka nemůžeš odebrat.",
    "error.notFound": "Tohle tu není.",
    "error.trainingMissing": "Trénink se nenašel.",
    "error.alreadyConfirmed": "Na tenhle trénink už jsi přihlášený.",
    "error.full": "Tenhle trénink je plný.",
    "error.notEnoughRoom": "Pro tebe a hosty tu není dost místa.",
    "error.badGuests": "Hostů může být 0 až 4.",
    "error.guestChanged":
      "Počet dalších lidí se mezitím změnil. Zkus to znovu.",
    "error.notConfirmed": "Na tenhle trénink nejsi přihlášený.",
    "error.past": "Tento trénink už začal.",
    "error.trainerSeat": "Trenér této hodiny se do účastníků nepočítá.",
    "error.ownPass": "Vidíš jen svou permanentku.",
    "error.userMissing": "Uživatel se nenašel.",
    "error.chooseUser": "Vyber uživatele.",
    "error.notMember": "Permanentku lze přidat jen členovi.",
    "error.passUsed":
      "Z téhle permanentky se už čerpalo. Zrušit jde jen balíček, ze kterého se ještě nečerpalo.",
    "error.noPass": "Tenhle člen permanentku nemá.",
    "error.members": "Seznam členů nevidíš.",
    "error.unexpected": "Neočekávaná chyba.",
    "error.invalid": "Zkontroluj údaje a zkus to znovu.",
    "error.needWeekday": "Vyber aspoň jeden den.",
    "error.needUntil": "Zadej poslední den.",
    "error.needIntegers": "Délka a kapacita musí být celá čísla.",
    "error.trainerMissing": "Trenér se nenašel.",
    "error.trainerRequired": "Trenér je povinný.",
    "error.badRecurrence":
      "Opakování musí být žádné, denní, pracovní dny, nebo vybrané dny.",
    "error.badStart": "Zadej začátek jako datum a čas.",
    "error.badWeekday": "Dny se číslují 0 (neděle) až 6 (sobota).",
    "error.badUntil": "Poslední den zadej jako 2026-11-30 nebo 30. 11. 2026.",
    "error.untilOrder":
      "Poslední den musí být stejný jako začátek, nebo později.",
    "error.noSessions":
      "Mezi začátkem a posledním dnem žádný termín nevychází.",
    "error.tooLong": "To opakování je moc dlouhé. Nejvýš půl roku.",
    "error.notInRepeat": "Jeden z termínů k tomuto opakování nepatří.",
    "error.badBody": "Tělo požadavku musí být JSON objekt.",
    "error.badJson": "Tělo požadavku musí být JSON.",
    "error.tooLarge": "Požadavek je příliš velký.",
  },
};

const BY_MESSAGE = {
  "Username or password is wrong.": "error.badLogin",
  "Sign in is required.": "error.signInRequired",
  "Only an administrator can do this.": "error.adminOnly",
  "Only an administrator or a trainer can change a pass.": "error.passStaff",
  "You cannot remove this participation.": "error.cannotRemove",
  "You cannot see this participation.": "error.forbidden",
  "You can only list your own participations.": "error.forbidden",
  "Participation was not found.": "error.notFound",
  "Training was not found.": "error.trainingMissing",
  "You are not confirmed for this training.": "error.notConfirmed",
  "This training has already started.": "error.past",
  "The trainer of this training does not take a place.": "error.trainerSeat",
  "You can only see your own pass.": "error.ownPass",
  "User was not found.": "error.userMissing",
  "Choose a user.": "error.chooseUser",
  "A pass can only be added for a member.": "error.notMember",
  "This pass has already been used. A pack can be cancelled only while all 10 entries are still unused.":
    "error.passUsed",
  "This member has no pass to cancel.": "error.noPass",
  "You cannot list members.": "error.members",
  "You are already confirmed for this training.": "error.alreadyConfirmed",
  "This training is full.": "error.full",
  "There is not enough room for you and your guests.": "error.notEnoughRoom",
  "Guests must be a whole number from 0 to 4.": "error.badGuests",
  "The guest count changed. Try again.": "error.guestChanged",
  "Trainer was not found.": "error.trainerMissing",
  "Trainer is required.": "error.trainerRequired",
  "Select at least one weekday.": "error.needWeekday",
  "Enter the last date.": "error.needUntil",
  "Duration and capacity must be whole numbers.": "error.needIntegers",
  "Repeats must be none, daily, weekdays, or weekly.": "error.badRecurrence",
  "Enter start as 2026-11-02T18:00, or date 2. 11. 2026 and time 18:00.":
    "error.badStart",
  "Weekdays are numbered 0 (Sunday) through 6 (Saturday).": "error.badWeekday",
  "Enter repeat until as 2026-11-30 or 30. 11. 2026.": "error.badUntil",
  "Repeat until must be on or after the start.": "error.untilOrder",
  "No sessions fall between the start and the end date.": "error.noSessions",
  "That repeat is too long. Half a year is the longest.": "error.tooLong",
  "One of the dates is not part of this repeat.": "error.notInRepeat",
  "Body must be a JSON object.": "error.badBody",
  "Body must be JSON.": "error.badJson",
  "Request body is too large.": "error.tooLarge",
  "sessionId is required.": "error.invalid",
  "The server is not running.": "error.serverDown",
  "The request failed.": "error.failed",
  "Unexpected error.": "error.unexpected",
};

const BY_CODE = {
  network: "error.serverDown",
  failed: "error.failed",
  unexpected: "error.unexpected",
  forbidden: "error.forbidden",
  notFound: "error.notFound",
  alreadyConfirmed: "error.alreadyConfirmed",
  full: "error.full",
  notConfirmed: "error.notConfirmed",
  past: "error.past",
  trainer: "error.trainerSeat",
  notMember: "error.notMember",
  passUsed: "error.passUsed",
  noPass: "error.noPass",
  unauthenticated: "error.signInRequired",
  needWeekday: "error.needWeekday",
  needUntil: "error.needUntil",
  needIntegers: "error.needIntegers",
};

function readLocale() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "cs" || stored === "en") return stored;
  } catch {
    // Storage can be blocked. Fall through to the browser language.
  }

  console.log("navigator.language", navigator.language);

  const language = (navigator.language || "").toLowerCase();
  return language.startsWith("cs") ? "cs" : "en";
}

function fill(template, vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name) =>
    vars[name] === undefined ? "" : String(vars[name]),
  );
}

const LocaleContext = createContext(null);

export function LocaleProvider({ children }) {
  const [locale, setLocaleState] = useState(readLocale);

  const setLocale = (next) => {
    if (next !== "cs" && next !== "en") return;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still applies for this visit.
    }
    setLocaleState(next);
  };

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = MESSAGES[locale]["app.title"];
  }, [locale]);

  const value = useMemo(() => {
    const messages = MESSAGES[locale];
    const t = (key, vars) =>
      fill(messages[key] || MESSAGES.en[key] || key, vars);
    return { locale, setLocale, t };
  }, [locale]);

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useI18n() {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useI18n must be used inside LocaleProvider.");
  return value;
}

export function sessionUnit(t, locale, count) {
  if (locale === "cs") {
    if (count === 1) return t("unit.session");
    if (count >= 2 && count <= 4) return t("unit.sessions");
    return t("unit.sessionsMany");
  }
  return count === 1 ? t("unit.session") : t("unit.sessions");
}

export function translateError(t, error) {
  if (!error) return "";
  if (error.status === 0 || error.code === "network")
    return t("error.serverDown");
  const byMessage = error.message && BY_MESSAGE[error.message];
  if (byMessage) return t(byMessage);
  const byCode = error.code && BY_CODE[error.code];
  if (byCode) return t(byCode);
  if (error.code === "invalidDtoIn") return t("error.invalid");
  return error.message || t("error.failed");
}

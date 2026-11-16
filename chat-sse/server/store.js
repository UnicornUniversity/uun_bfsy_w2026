const fs = require("node:fs");
const path = require("node:path");

const USERS = Object.freeze(["Anna", "Eva", "Petr"]);
const MAX_TEXT = 500;

function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  error.code = "invalid";
  return error;
}

function createStore(filePath) {
  let chain = Promise.resolve();

  function exclusive(fn) {
    const run = chain.then(() => fn({ readAfter }));
    chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  function ensureFile() {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify({ nextId: 1, messages: [] }));
    }
  }

  function readData() {
    ensureFile();
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  }

  function writeData(data) {
    const tmp = filePath + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, filePath);
  }

  function readAfter(afterId) {
    return readData().messages.filter((message) => message.id > afterId);
  }

  function list() {
    return exclusive(() => readData().messages.slice());
  }

  function append(input) {
    return exclusive(() => {
      const author = input && input.author;
      const rawText = input && input.text;
      if (!USERS.includes(author)) throw invalid("Unknown user.");
      if (typeof rawText !== "string") throw invalid("Text must be 1 to 500 characters.");
      const text = rawText.trim();
      if (text.length < 1 || text.length > MAX_TEXT) throw invalid("Text must be 1 to 500 characters.");
      const data = readData();
      const message = {
        id: data.nextId,
        author,
        text,
        createdAt: new Date().toISOString(),
      };
      data.messages.push(message);
      data.nextId += 1;
      writeData(data);
      return message;
    });
  }

  return { users: USERS, list, append, exclusive };
}

module.exports = { createStore };

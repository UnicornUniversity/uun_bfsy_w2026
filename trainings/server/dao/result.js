function unwrap(result) {
  if (result == null) return null;
  if (typeof result === "object" && Object.prototype.hasOwnProperty.call(result, "lastErrorObject")) {
    return result.value || null;
  }
  return result;
}

module.exports = { unwrap };

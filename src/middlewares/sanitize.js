function hasForbiddenKey(value) {
  if (Array.isArray(value)) {
    return value.some(hasForbiddenKey);
  }

  if (value && typeof value === "object") {
    return Object.keys(value).some(
      (key) =>
        key.startsWith("$") || key.includes(".") || hasForbiddenKey(value[key])
    );
  }

  return false;
}

function sanitize(req, res, next) {
  if (hasForbiddenKey(req.body) || hasForbiddenKey(req.query)) {
    return res.status(400).json({ message: "Forbidden characters in request" });
  }
  next();
}

module.exports = sanitize;
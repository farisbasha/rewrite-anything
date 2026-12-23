const {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} = require("../helper/customErrors");
const { fromDatabase } = require("../db");

const errorHandler = (caught, req, res, next) => {
  // Sequelize reported database errors with the driver's message; Drizzle wraps them. Translate first.
  const error = fromDatabase(caught);
  console.log("\x1b[31m%s\x1b[0m", "▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼");

  if (error instanceof UnauthorizedError) {
    console.log(error);

    res.status(401).json({ errors: { body: [error.message] } });
  } else if (error instanceof ForbiddenError) {
    console.log(error);

    res.status(403).json({ errors: { body: [error.message] } });
  } else if (error instanceof NotFoundError) {
    console.log(error);

    res.status(404).json({ errors: { body: [error.message] } });
  } else if (error instanceof ValidationError) {
    console.log(error);
    res.status(422).json({ errors: { body: [error.message] } });
  } else {
    console.log(error);
    res.status(500).json({ errors: { body: [error.message] } });
  }

  console.log("\x1b[31m%s\x1b[0m", "▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲");
};

module.exports = errorHandler;

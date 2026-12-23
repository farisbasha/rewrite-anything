const { db, users, whereEq, stringViolations } = require("../db");
const { jwtSign } = require("../helper/jwt");
const { bcryptHash, bcryptCompare } = require("../helper/bcrypt");
const { userJSON } = require("../helper/helpers");
const {
  ValidationError,
  FieldRequiredError,
  AlreadyTakenError,
  NotFoundError,
} = require("../helper/customErrors");

// User.findOne({ where: { email } }): every attribute.
const findUserByEmail = async (email) => {
  const [row] = await db
    .select()
    .from(users)
    .where(whereEq(users.email, "email", email))
    .limit(1);
  return row ? { kind: "user", ...row } : null;
};

// Register
const signUp = async (req, res, next) => {
  try {
    const { username, email, bio, image, password } = req.body.user;
    if (!username) throw new FieldRequiredError(`A username`);
    if (!email) throw new FieldRequiredError(`An email`);
    if (!password) throw new FieldRequiredError(`A password`);

    const userExists = await findUserByEmail(req.body.user.email);
    if (userExists) throw new AlreadyTakenError("Email", "try logging in");

    // User.create: undefined attributes are left out of the INSERT; a JavaScript Date stamps both timestamps.
    // The hash is computed first (it is an argument of create), then Sequelize validates, then it inserts.
    const values = { email, username, bio, image };
    const hashed = await bcryptHash(password);
    stringViolations(
      Object.entries(values).filter(([, v]) => v !== undefined),
    );
    const now = new Date();
    const [row] = await db
      .insert(users)
      .values({ ...values, password: hashed, createdAt: now, updatedAt: now })
      .returning();
    const newUser = { kind: "user", ...row };

    newUser.token = await jwtSign(newUser);

    res.status(201).json({ user: userJSON(newUser) });
  } catch (error) {
    next(error);
  }
};

// Login
const signIn = async (req, res, next) => {
  try {
    const { user } = req.body;

    const existentUser = await findUserByEmail(user.email);
    if (!existentUser) throw new NotFoundError("Email", "sign in first");

    const pwd = await bcryptCompare(user.password, existentUser.password);
    if (!pwd) throw new ValidationError("Wrong email/password combination");

    existentUser.token = await jwtSign(user);

    res.json({ user: userJSON(existentUser) });
  } catch (error) {
    next(error);
  }
};

module.exports = { signUp, signIn };

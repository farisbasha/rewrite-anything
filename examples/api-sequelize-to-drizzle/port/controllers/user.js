const { eq } = require("drizzle-orm");
const { UnauthorizedError } = require("../helper/customErrors");
const { bcryptHash } = require("../helper/bcrypt");
const { userJSON } = require("../helper/helpers");
const { db, users, stringViolations } = require("../db");

//* Current User
const currentUser = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    loggedUser.email = req.headers.email;
    delete req.headers.email;

    res.json({ user: userJSON(loggedUser) });
  } catch (error) {
    next(error);
  }
};

// The attributes of the User model, in their order: what save() writes when one of them changed. The user was
// loaded without email, so an email in the body always counts as changed.
const ATTRIBUTES = ["email", "username", "bio", "image"];

//* Update User
const updateUser = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    const {
      user: { password },
      user,
    } = req.body;

    // loggedUser[key] = value: only model attributes reached the row and the answer.
    const changed = {};
    Object.entries(user).forEach((entry) => {
      const [key, value] = entry;

      if (value !== undefined && key !== "password" && ATTRIBUTES.includes(key)) {
        if (key === "email" || !Object.is(value, loggedUser[key]))
          changed[key] = value;
        else delete changed[key];
        loggedUser[key] = value;
      }
    });

    if (password !== undefined || password !== "") {
      loggedUser.password = await bcryptHash(password);
    }

    // save(): validate the changed attributes, then UPDATE them with the password and a new updatedAt.
    const fields = ATTRIBUTES.filter((a) => a in changed).map((a) => [
      a,
      changed[a],
    ]);
    stringViolations(fields);
    await db
      .update(users)
      .set({
        ...Object.fromEntries(fields),
        password: loggedUser.password,
        updatedAt: new Date(),
      })
      .where(eq(users.id, loggedUser.id));

    res.json({ user: userJSON(loggedUser) });
  } catch (error) {
    next(error);
  }
};

module.exports = { currentUser, updateUser };

const { NotFoundError } = require("../helper/customErrors");
const { jwtVerify } = require("../helper/jwt");
const { db, users, whereEq } = require("../db");

// User.findOne({ attributes: { exclude: ["email"] }, where: { email } }) as a Drizzle select.
const findUserByEmailNoEmail = async (email) => {
  const [row] = await db
    .select({
      id: users.id,
      username: users.username,
      bio: users.bio,
      image: users.image,
      password: users.password,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(whereEq(users.email, "email", email))
    .limit(1);
  return row ? { kind: "user", ...row } : null;
};

const verifyToken = async (req, res, next) => {
  try {
    const { headers } = req;
    if (!headers.authorization) return next();

    const token = headers.authorization.split(" ")[1];
    if (!token) throw new SyntaxError("Token missing or malformed");

    const userVerified = await jwtVerify(token);
    if (!userVerified) throw new Error("Invalid Token");

    req.loggedUser = await findUserByEmailNoEmail(userVerified.email);

    if (!req.loggedUser) next(new NotFoundError("User"));

    headers.email = userVerified.email;
    req.loggedUser.token = token;

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = verifyToken;

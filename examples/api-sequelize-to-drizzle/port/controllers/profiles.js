const { and, eq, inArray } = require("drizzle-orm");
const { UnauthorizedError, NotFoundError } = require("../helper/customErrors");
const { appendFollowers, userJSON } = require("../helper/helpers");
const { db, users, followers, whereEq } = require("../db");

// User.findOne({ where: { username }, attributes: { exclude: "email" } })
const findProfile = async (username) => {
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
    .where(whereEq(users.username, "username", username))
    .limit(1);
  return row ? { kind: "user", ...row } : null;
};

//? Profile
const getProfile = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    const { username } = req.params;

    const profile = await findProfile(username);
    if (!profile) throw new NotFoundError("User profile");

    await appendFollowers(loggedUser, profile);

    res.json({ profile: userJSON(profile) });
  } catch (error) {
    next(error);
  }
};

//* Follow/Unfollow Profile
const followToggler = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    const { username } = req.params;

    const profile = await findProfile(username);
    if (!profile) throw new NotFoundError("User profile");

    if (req.method === "POST") {
      // profile.addFollower(loggedUser): look for the pair first, insert it when missing
      const found = await db
        .select()
        .from(followers)
        .where(
          and(
            eq(followers.userId, profile.id),
            inArray(followers.followerId, [loggedUser.id]),
          ),
        );
      if (!found.length)
        await db
          .insert(followers)
          .values({ userId: profile.id, followerId: loggedUser.id })
          .returning();
    } else if (req.method === "DELETE") {
      // profile.removeFollower(loggedUser)
      await db
        .delete(followers)
        .where(
          and(
            eq(followers.userId, profile.id),
            inArray(followers.followerId, [loggedUser.id]),
          ),
        );
    }

    await appendFollowers(loggedUser, profile);

    res.json({ profile: userJSON(profile) });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfile, followToggler };

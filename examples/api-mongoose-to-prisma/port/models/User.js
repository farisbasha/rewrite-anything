// models/User.js of the original, on Prisma. Methods and JSON shapes are unchanged; the schema options became the path
// specs below (models/schema.js, models/document.js).
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const secret = require('../config').secret;
const { Document, prisma } = require('./document');
const { castQueryString } = require('./schema');

class User extends Document {
  validPassword(password) {
    const hash = crypto.pbkdf2Sync(password, this.salt, 10000, 512, 'sha512').toString('hex');
    return this.hash === hash;
  }

  setPassword(password) {
    this.salt = crypto.randomBytes(16).toString('hex');
    this.hash = crypto.pbkdf2Sync(password, this.salt, 10000, 512, 'sha512').toString('hex');
  }

  generateJWT() {
    const today = new Date();
    const exp = new Date(today);
    exp.setDate(today.getDate() + 60);

    return jwt.sign(
      {
        id: this._id,
        username: this.username,
        exp: parseInt(exp.getTime() / 1000),
      },
      secret,
    );
  }

  toAuthJSON() {
    return {
      username: this.username,
      email: this.email,
      token: this.generateJWT(),
      bio: this.bio,
      image: this.image,
    };
  }

  toProfileJSONFor(user) {
    return {
      username: this.username,
      bio: this.bio,
      image: this.image || 'https://static.productionready.io/images/smiley-cyrus.jpg',
      following: user ? user.isFollowing(this._id) : false,
    };
  }

  favorite(id) {
    if (this.favorites.indexOf(id) === -1) {
      this.favorites.push(id);
    }
    return this.save();
  }

  unfavorite(id) {
    this.favorites = this.favorites.filter((f) => f !== id);
    return this.save();
  }

  isFavorite(id) {
    return this.favorites.some((favoriteId) => favoriteId.toString() === id.toString());
  }

  follow(id) {
    if (this.following.indexOf(id) === -1) {
      this.following.push(id);
    }
    return this.save();
  }

  unfollow(id) {
    this.following = this.following.filter((f) => f !== id);
    return this.save();
  }

  isFollowing(id) {
    return this.following.some((followId) => followId.toString() === id.toString());
  }

  // User.findOne({username}) / ({email}): the value is cast as a query value (no lowercase setter)
  static findOneBy(path, value) {
    return Promise.resolve()
      .then(() => castQueryString(value, path))
      .then((v) => this.findOneRaw({ [path]: v }));
  }

  // User.count({favorites: {$in: [articleId]}})
  static countFavoriting(articleId) {
    return prisma.user.count({ where: { favorites: { has: articleId } } });
  }
}

User.delegate = 'user';
User.define({
  username: {
    type: 'String',
    lowercase: true,
    required: "can't be blank",
    match: [/^[a-zA-Z0-9]+$/, 'is invalid'],
    unique: 'is already taken.',
  },
  email: {
    type: 'String',
    lowercase: true,
    required: "can't be blank",
    match: [/\S+@\S+\.\S+/, 'is invalid'],
    unique: 'is already taken.',
  },
  bio: { type: 'String' },
  image: { type: 'String' },
  favorites: { array: 'ObjectId', default: () => [] },
  following: { array: 'ObjectId', default: () => [] },
  hash: { type: 'String' },
  salt: { type: 'String' },
  createdAt: { type: 'Date' },
  updatedAt: { type: 'Date' },
});

module.exports = User;

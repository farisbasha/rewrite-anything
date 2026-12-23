// A small document base that keeps the behaviour the routes relied on from Mongoose documents, on top of Prisma:
// assignment casts (models/schema.js), defaults, pre('validate') hooks, validators run on every save (required, match,
// mongoose-unique-validator's count query), {timestamps: true}, and a save that writes only the changed paths.
// Reads come from findRaw so that a field the document never had stays absent: Prisma's typed client returns
// `null` for it, and toJSON would then send `"bio": null` where the original sends no `bio` key.
const prisma = require('../lib/prisma');
const { castPath, ValidationError } = require('./schema');

function fromEJSON(v) {
  if (Array.isArray(v)) return v.map(fromEJSON);
  if (v && typeof v === 'object') {
    if ('$oid' in v) return v.$oid;
    if ('$date' in v) {
      const d = v.$date;
      return new Date(typeof d === 'object' ? Number(d.$numberLong) : d);
    }
    if ('$numberInt' in v) return Number(v.$numberInt);
    if ('$numberLong' in v) return Number(v.$numberLong);
    if ('$numberDouble' in v) return Number(v.$numberDouble);
    if ('$numberDecimal' in v) return Number(v.$numberDecimal);
    const o = {};
    for (const k of Object.keys(v)) o[k] = fromEJSON(v[k]);
    return o;
  }
  return v;
}

const snapshot = (v) => JSON.stringify(v === undefined ? null : v);

class Document {
  constructor(values, isNew) {
    this.$v = {};
    this.$orig = {};
    this.$populated = {};
    this.$castErrors = {};
    this.$isNew = isNew;
    const paths = this.constructor.paths;
    if (isNew) {
      for (const p of Object.keys(paths)) if (paths[p].default) this.$v[p] = paths[p].default();
      if (values && typeof values === 'object') {
        for (const k of Object.keys(values)) if (paths[k] && !paths[k].internal) this.set(k, values[k]);
      }
    } else {
      this.id = values._id;
      for (const p of Object.keys(paths)) if (p in values) this.$v[p] = values[p];
      for (const p of Object.keys(this.$v)) this.$orig[p] = snapshot(this.$v[p]);
    }
  }

  get _id() {
    return this.id;
  }

  set(path, value) {
    const spec = this.constructor.paths[path];
    if (spec.ref && value instanceof Document) {
      this.$populated[path] = value;
      this.$v[path] = value.id;
      delete this.$castErrors[path];
      return;
    }
    const r = castPath(spec, path, value);
    if (r.error) {
      if (!this.$castErrors[path]) this.$castErrors[path] = r.error; // Document.invalidate keeps the first error
      return;
    }
    delete this.$castErrors[path]; // $markValid
    delete this.$populated[path];
    this.$v[path] = r.value;
  }

  get(path) {
    if (this.$populated[path]) return this.$populated[path];
    return this.$v[path];
  }

  async validate() {
    for (const hook of this.constructor.preValidate || []) hook.call(this);
    const errors = {};
    for (const [path, err] of Object.entries(this.$castErrors)) errors[path] = err;
    const paths = this.constructor.paths;
    for (const path of Object.keys(paths)) {
      const spec = paths[path];
      if (errors[path]) continue;
      const v = this.$v[path];
      if (spec.required && !(typeof v === 'string' && v.length)) {
        errors[path] = { message: spec.required };
        continue;
      }
      if (spec.match && v != null && v !== '' && !spec.match[0].test(v)) {
        errors[path] = { message: spec.match[1] };
        continue;
      }
      if (spec.unique && v !== undefined) {
        const where = { [path]: v };
        if (!this.$isNew) where.NOT = { id: this.id };
        const count = await prisma[this.constructor.delegate].count({ where });
        if (count !== 0) errors[path] = { message: spec.unique };
      }
    }
    if (Object.keys(errors).length) throw ValidationError(errors);
  }

  async save() {
    await this.validate();
    // {timestamps: true}, mongoose 4.4 Schema.setupTimestamp: createdAt kept when set, updatedAt = createdAt on insert
    if (!this.$v.createdAt) this.$v.createdAt = new Date();
    this.$v.updatedAt = this.$isNew ? this.$v.createdAt : new Date();
    const delegate = prisma[this.constructor.delegate];
    if (this.$isNew) {
      const data = { v: 0 };
      for (const [k, v] of Object.entries(this.$v)) if (v !== undefined) data[k] = v;
      const row = await delegate.create({ data, select: { id: true } });
      this.id = row.id;
      this.$isNew = false;
    } else {
      const data = {};
      for (const [k, v] of Object.entries(this.$v)) {
        if (snapshot(v) !== this.$orig[k]) data[k] = v === undefined ? null : v;
      }
      await delegate.update({ where: { id: this.id }, data, select: { id: true } });
    }
    for (const p of Object.keys(this.$v)) this.$orig[p] = snapshot(this.$v[p]);
    return this;
  }

  remove() {
    return prisma[this.constructor.delegate].delete({ where: { id: this.id }, select: { id: true } }).then(() => this);
  }

  // Raw reads keep "absent" and "null" apart (see the top of this file)
  static async findRaw(filter, options) {
    const rows = await prisma[this.delegate].findRaw({ filter, options });
    return rows.map((r) => new this(fromEJSON(r), false));
  }

  static async findOneRaw(filter) {
    const rows = await this.findRaw(filter, { limit: 1 });
    return rows[0] || null;
  }

  static findById(id) {
    return this.findOneRaw({ _id: { $oid: id } });
  }

  static define(paths) {
    this.paths = paths;
    for (const p of Object.keys(paths)) {
      Object.defineProperty(this.prototype, p, {
        get() {
          return this.get(p);
        },
        set(v) {
          this.set(p, v);
        },
      });
    }
  }
}

module.exports = { Document, fromEJSON, prisma };

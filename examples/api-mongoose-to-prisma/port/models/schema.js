// What the original's Mongoose 4.4 schemas did on every assignment and save, written out because Prisma does none of
// it: casts, setters, validators and their messages. Sources: mongoose 4.4.10 lib/schema/{string,number,date,array}.js,
// lib/schematype.js (applySetters, doValidate), lib/document.js (set, invalidate), lib/cast.js, lib/error/cast.js and
// mongoose-unique-validator 1.0.2.

function CastError(type, value, path) {
  // lib/error/cast.js builds the text by string concatenation: an object prints "[object Object]", an array "a,b"
  const err = new Error('Cast to ' + type + ' failed for value "' + value + '" at path "' + path + '"');
  err.name = 'CastError';
  err.kind = type;
  err.value = value;
  err.path = path;
  return err;
}

function ValidationError(errors) {
  const err = new Error('Validation failed');
  err.name = 'ValidationError';
  err.errors = errors; // path -> {message}
  return err;
}

const objectToString = Object.prototype.toString;

// SchemaString.prototype.cast
function castString(value, path) {
  if (value === null || value === undefined) return value;
  if (value._id && typeof value._id === 'string') return value._id;
  if (value.toString && value.toString !== objectToString) return value.toString();
  throw CastError('string', value, path);
}

// SchemaNumber.prototype.cast
function castNumber(value, path) {
  let val = value && value._id ? value._id : value;
  if (!isNaN(val)) {
    if (val === null) return val;
    if (val === '') return null;
    if (typeof val === 'string' || typeof val === 'boolean') val = Number(val);
    if (val instanceof Number) return Number(val);
    if (typeof val === 'number') return val;
    if (val.toString && !Array.isArray(val) && val.toString() == Number(val)) return Number(val); // eslint-disable-line eqeqeq
  }
  throw CastError('number', value, path);
}

// SchemaDate.prototype.cast
function castDate(value, path) {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return value;
  if (typeof value === 'boolean') throw CastError('date', value, path);
  let date;
  // biome-ignore lint/suspicious/noDoubleEquals: the original compares loosely
  if (value instanceof Number || typeof value === 'number' || String(value) == Number(value)) {
    date = new Date(Number(value));
  } else if (value.valueOf) {
    date = new Date(value.valueOf());
  }
  if (date && !isNaN(date.valueOf())) return date;
  throw CastError('date', value, path);
}

// bson 0.4 ObjectID.isValid: 12 characters (raw bytes) or 24 hex digits; the stored form here is the hex string
function castObjectId(value, path) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (/^[0-9a-fA-F]{24}$/.test(value)) return value.toLowerCase();
    if (value.length === 12) {
      let hex = '';
      for (let i = 0; i < 12; i++) hex += (value.charCodeAt(i) & 0xff).toString(16).padStart(2, '0');
      return hex;
    }
  }
  if (value && typeof value._id === 'string') return castObjectId(value._id, path);
  throw CastError('ObjectId', value, path);
}

const CASTERS = { String: castString, Number: castNumber, Date: castDate, ObjectId: castObjectId };

// Document.prototype.set -> SchemaType.applySetters: setters first (lowercase casts on its own), then the cast; any
// error becomes a CastError named after the schema type with the value as sent
function castPath(spec, path, value) {
  try {
    let v = value;
    if (spec.lowercase) {
      if (typeof v !== 'string') v = castString(v, path);
      if (v) v = v.toLowerCase();
    }
    if (v === null || v === undefined) return { value: v };
    if (spec.array) {
      if (!Array.isArray(v)) v = [v];
      const caster = CASTERS[spec.array];
      return { value: v.map((x) => (x === null || x === undefined ? x : caster(x, path))) };
    }
    return { value: CASTERS[spec.type](v, path) };
  } catch (_e) {
    return { error: CastError(spec.array ? 'Array' : spec.type === 'ObjectId' ? 'ObjectID' : spec.type, value, path) };
  }
}

// Query casting (lib/cast.js): a value for a String path is cast without setters, so `lowercase` does not apply
function castQueryString(value, path) {
  if (value !== null && typeof value === 'object' && Object.prototype.toString.call(value) === '[object RegExp]') {
    return value;
  }
  return castString(value, path);
}

module.exports = { CastError, ValidationError, castPath, castString, castQueryString, castObjectId };

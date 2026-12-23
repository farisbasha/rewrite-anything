import { z } from 'zod';

// The original runs on zod 3. Its API answers and form errors carry zod 3's
// built-in wording wherever a schema sets no message of its own ("Required",
// "Expected object, received null", "Invalid input", ...). Zod 4 words these
// differently, so this file keeps the zod 3 English wording (zod 3.25.76,
// v3/locales/en.js) as the global fallback. Messages set in primitives.ts and
// schema.ts still win over it.

type Issue = z.core.$ZodRawIssue;

// zod 3's getParsedType names, for "received ..." in invalid_type messages.
const receivedType = (data: unknown): string => {
  switch (typeof data) {
    case 'undefined':
      return 'undefined';
    case 'string':
      return 'string';
    case 'number':
      return Number.isNaN(data) ? 'nan' : 'number';
    case 'boolean':
      return 'boolean';
    case 'function':
      return 'function';
    case 'bigint':
      return 'bigint';
    case 'symbol':
      return 'symbol';
    case 'object':
      if (Array.isArray(data)) return 'array';
      if (data === null) return 'null';
      if (
        typeof (data as any).then === 'function' &&
        typeof (data as any).catch === 'function'
      )
        return 'promise';
      if (typeof Map !== 'undefined' && data instanceof Map) return 'map';
      if (typeof Set !== 'undefined' && data instanceof Set) return 'set';
      if (typeof Date !== 'undefined' && data instanceof Date) return 'date';
      return 'object';
    default:
      return 'unknown';
  }
};

// zod 3's util.joinValues.
export const joinValues = (values: readonly unknown[], separator = ' | ') =>
  values.map((v) => (typeof v === 'string' ? `'${v}'` : v)).join(separator);

const sizeMessage = (issue: any, small: boolean): string => {
  const n = small ? issue.minimum : issue.maximum;
  if (issue.origin === 'array') {
    const word = issue.exact
      ? 'exactly'
      : small
        ? issue.inclusive
          ? 'at least'
          : 'more than'
        : issue.inclusive
          ? 'at most'
          : 'less than';
    return `Array must contain ${word} ${n} element(s)`;
  }
  if (issue.origin === 'string') {
    const word = issue.exact
      ? 'exactly'
      : small
        ? issue.inclusive
          ? 'at least'
          : 'over'
        : issue.inclusive
          ? 'at most'
          : 'under';
    return `String must contain ${word} ${n} character(s)`;
  }
  if (issue.origin === 'number') {
    if (small) {
      const word = issue.exact
        ? 'exactly equal to '
        : issue.inclusive
          ? 'greater than or equal to '
          : 'greater than ';
      return `Number must be ${word}${n}`;
    }
    const word = issue.exact
      ? 'exactly'
      : issue.inclusive
        ? 'less than or equal to'
        : 'less than';
    return `Number must be ${word} ${n}`;
  }
  return 'Invalid input';
};

export const zod3Message = (issue: Issue): string | undefined => {
  switch (issue.code) {
    case 'invalid_type':
      return issue.input === undefined
        ? 'Required'
        : `Expected ${issue.expected}, received ${receivedType(issue.input)}`;
    case 'invalid_value': {
      // zod 3 reported a wrong literal and a wrong enum value differently.
      const def = (issue.inst as any)?._zod?.def;
      if (def?.type === 'literal') {
        return `Invalid literal value, expected ${JSON.stringify(issue.values[0])}`;
      }
      return `Invalid enum value. Expected ${joinValues(issue.values)}, received '${String(issue.input)}'`;
    }
    case 'unrecognized_keys':
      return `Unrecognized key(s) in object: ${joinValues(issue.keys, ', ')}`;
    case 'invalid_union':
      return 'Invalid input';
    case 'invalid_format':
      return issue.format === 'regex' ? 'Invalid' : `Invalid ${issue.format}`;
    case 'too_small':
      return sizeMessage(issue, true);
    case 'too_big':
      return sizeMessage(issue, false);
    case 'not_multiple_of':
      return `Number must be a multiple of ${issue.divisor}`;
    case 'custom':
      return 'Invalid input';
    default:
      return undefined;
  }
};

z.config({ customError: zod3Message });

// zod 3 passed `required_error` and `invalid_type_error` only to type errors.
// Returning undefined for every other issue lets check messages and the
// fallback above apply, as they did in zod 3.
export const typeError =
  (required: string | undefined, invalid: string | undefined) =>
  (issue: Issue): string | undefined => {
    if (issue.code !== 'invalid_type') return undefined;
    return issue.input === undefined ? required : invalid;
  };

// zod 3 ran a schema's checks only on a value of the right type. Zod 4 also
// runs length checks on any value that has a length, so a wrong-type array
// or string got extra "at least" / "at most" messages. This gives every check
// of the schema zod 3's rule: skip it once a type error was raised.
const typeOk = (payload: z.core.ParsePayload) =>
  payload.issues.every((issue) => issue.continue === true);

export const zod3Checks = <T extends z.ZodType>(schema: T): T => {
  const def = schema._zod.def as any;
  for (const check of def.checks ?? []) {
    check._zod.def.when = typeOk;
  }
  // Wrapped schemas: .optional(), .default(), .transform(), z.array().
  for (const inner of [def.innerType, def.in, def.out, def.element]) {
    if (inner?._zod) zod3Checks(inner);
  }
  return schema;
};

// Issue codes that made a zod 3 parse "aborted" rather than "dirty".
const abortingCodes = new Set([
  'invalid_type',
  'invalid_value',
  'invalid_union',
]);

// zod 3's z.union: the first option that passes wins; otherwise, the issues of
// the first option that got past its type checks ("dirty"); otherwise one
// "Invalid input". Zod 4's z.union only reports an option's own issues when it
// is the single option that got that far, so with two such options it answers
// "Invalid input" where the original names the failing field.
export const unionFirstMatch = <
  const T extends readonly [z.ZodType, z.ZodType, ...z.ZodType[]],
>(
  options: T
) =>
  z.unknown().transform((input, ctx) => {
    const results = options.map((option) => option.safeParse(input));
    for (const result of results) {
      if (result.success) return result.data;
    }
    const dirty = results.find(
      (result) =>
        !result.error!.issues.some((issue) => abortingCodes.has(issue.code))
    );
    if (dirty) {
      for (const issue of dirty.error!.issues) {
        ctx.issues.push({ ...issue, input } as any);
      }
      return z.NEVER;
    }
    ctx.issues.push({
      code: 'invalid_union',
      errors: results.map((result) => result.error!.issues),
      input,
      message: 'Invalid input',
    } as any);
    return z.NEVER;
  }) as unknown as z.ZodType<z.output<T[number]>, z.input<T[number]>>;

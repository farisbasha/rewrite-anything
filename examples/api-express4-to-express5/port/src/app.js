const express = require('express');
const helmet = require('helmet');
const xss = require('xss-clean');
const mongoSanitize = require('express-mongo-sanitize');
const compression = require('compression');
const cors = require('cors');
const passport = require('passport');
const httpStatus = require('http-status');
const config = require('./config/config');
const morgan = require('./config/morgan');
const { jwtStrategy } = require('./config/passport');
const { authLimiter } = require('./middlewares/rateLimiter');
const routes = require('./routes/v1');
const { errorConverter, errorHandler } = require('./middlewares/error');
const ApiError = require('./utils/ApiError');

const app = express();

// Express 5: the default query parser is 'simple' (node:querystring). Express 4 used 'extended' (qs), which reads
// `role[$ne]=user` as an object and `role[]=admin` as an array; keep it.
app.set('query parser', 'extended');

if (config.env !== 'test') {
  app.use(morgan.successHandler);
  app.use(morgan.errorHandler);
}

// set security HTTP headers
app.use(helmet());

// parse json request body
app.use(express.json());

// parse urlencoded request body
app.use(express.urlencoded({ extended: true }));

// Express 5: express.json() and express.urlencoded() (body-parser 2) leave req.body undefined when they parsed nothing;
// Express 4's set it to {}, and validate() and the controllers read it.
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});

// Express 5: req.query is a getter that parses the URL again on every read, and it has no setter, so xss-clean,
// express-mongo-sanitize and validate() throw when they assign it. Give each request one writable copy, as Express 4 did.
app.use((req, res, next) => {
  Object.defineProperty(req, 'query', { value: req.query, writable: true, enumerable: true, configurable: true });
  next();
});

// sanitize request data
app.use(xss());
app.use(mongoSanitize());

// gzip compression
app.use(compression());

// enable cors
app.use(cors());
// Express 5 (path-to-regexp 8): '*' throws at start. Express 4 matched '*' as one capture of the whole path, which it decoded
// for every request (a bad percent escape answers 400 "Failed to decode param '<path>'"). '/{*splat}' captures the segments
// one by one and names only the bad segment, so keep one capture of the whole path with a RegExp.
app.options(/^(\/.*)$/, cors());

// jwt authentication
app.use(passport.initialize());
passport.use('jwt', jwtStrategy);

// limit repeated failed requests to auth endpoints
if (config.env === 'production') {
  app.use('/v1/auth', authLimiter);
}

// v1 api routes
app.use('/v1', routes);

// send back a 404 error for any unknown api request
app.use((req, res, next) => {
  next(new ApiError(httpStatus.NOT_FOUND, 'Not found'));
});

// Express 5: body-parser 2 quotes the rejected body in the error text of a JSON body that is not an object or array
// ("null" is not valid JSON); body-parser 1 printed '#' in its place, and clients see this text. Keep body-parser 1's.
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed' && typeof err.body === 'string') {
    const lead = /^[\x20\x09\x0a\x0d]*/.exec(err.body)[0];
    const first = err.body.charAt(lead.length);
    if (first && first !== '{' && first !== '[') {
      try {
        JSON.parse(`${lead}#`);
      } catch (e) {
        err.message = e.message.replace('#', first); // eslint-disable-line no-param-reassign
      }
    }
  }
  next(err);
});

// convert error to ApiError, if needed
app.use(errorConverter);

// handle error
app.use(errorHandler);

module.exports = app;

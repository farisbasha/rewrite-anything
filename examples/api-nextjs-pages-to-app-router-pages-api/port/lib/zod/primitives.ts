import { z } from 'zod';
import { isValidDomain, maxLengthPolicies, passwordPolicies } from '../common';
import { Role } from '@prisma/client';
import { typeError, zod3Checks } from './messages';

// zod 3's email pattern (zod 3.25.76, v3/types.js). Zod 4 ships a different
// one, which would accept or refuse other addresses than the original.
const zod3EmailPattern =
  /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;

// zod 3's .url(): any string the WHATWG URL parser accepts, kept as sent.
// Zod 4's .url() also trims the value and rewrites tabs and newlines.
const isUrl = (value: string) => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

export const password = zod3Checks(
  z
    .string({
      error: typeError('Password is required', 'Password must be a string'),
    })
    .max(
      maxLengthPolicies.password,
      `Password should have at most ${maxLengthPolicies.password} characters`
    )
    .min(
      passwordPolicies.minLength,
      `Password must have at least ${passwordPolicies.minLength} characters`
    )
);

export const email = zod3Checks(
  z
    .string({
      error: typeError('Email is required', 'Email must be a string'),
    })
    .email({
      pattern: zod3EmailPattern,
      error: 'Enter a valid email address',
    })
    .max(
      maxLengthPolicies.email,
      `Email should have at most ${maxLengthPolicies.email} characters`
    )
);

export const teamName = zod3Checks(
  z
    .string({
      error: typeError('Team name is required', 'Team name must be a string'),
    })
    .min(1, 'Team Name is required')
    .max(
      maxLengthPolicies.team,
      `Team name should have at most ${maxLengthPolicies.team} characters`
    )
);

export const name = (length: number = maxLengthPolicies.name) =>
  zod3Checks(
    z
      .string({
        error: typeError('Name is required', 'Name must be a string'),
      })
      .min(1, 'Name is required')
      .max(length, `Name should have at most ${length} characters`)
  );

export const slug = zod3Checks(
  z
    .string({
      error: typeError('Slug is required', 'Slug must be a string'),
    })
    .min(3, 'Slug must be at least 3 characters')
    .max(
      maxLengthPolicies.slug,
      `Slug should have at most ${maxLengthPolicies.slug} characters`
    )
);

export const image = zod3Checks(
  z
    .string({
      error: typeError('Avatar is required', 'Avatar must be a string'),
    })
    .refine(isUrl, 'Enter a valid URL')
    .refine(
      (imageUri) => imageUri.startsWith('data:image/'),
      'Avatar must be an image'
    )
    .refine((imageUri) => {
      const [, base64] = imageUri.split(',');
      if (!base64) {
        return false;
      }
      const size = base64.length * (3 / 4) - 2;
      return size < 2000000;
    }, 'Avatar must be less than 2MB')
);

export const domain = zod3Checks(
  z
    .string({
      error: typeError(undefined, 'Domain must be a string'),
    })
    .max(
      maxLengthPolicies.domain,
      `Domain should have at most ${maxLengthPolicies.domain} characters`
    )
    .optional()
    .refine(
      (domain) => {
        if (!domain) {
          return true;
        }

        return isValidDomain(domain);
      },
      {
        message: 'Enter a domain name in the format example.com',
      }
    )
    .transform((domain) => {
      if (!domain) {
        return null;
      }

      return domain.trim().toLowerCase();
    })
);

export const apiKeyId = zod3Checks(
  z
    .string({
      error: typeError('API key is required', 'API key must be a string'),
    })
    .min(1, 'API key is required')
);

export const token = zod3Checks(
  z
    .string({
      error: typeError('Token is required', 'Token must be a string'),
    })
    .min(1, 'Token is required')
);
// zod 3's nativeEnum raised a type error for anything but a string or a
// number, and an enum error (zod 3 wording, from messages.ts) for any other
// string or number. Zod 4 raises one value error for all of them.
export const role = zod3Checks(
  z.nativeEnum(Role, {
    error: (issue) => {
      if (issue.input === undefined) return 'Role is required';
      if (typeof issue.input !== 'string' && typeof issue.input !== 'number') {
        return 'Role must be a string';
      }
      return undefined;
    },
  })
);

export const sentViaEmail = zod3Checks(
  z
    .boolean({
      error: typeError(undefined, 'Sent via email must be a boolean'),
    })
    .default(false)
);

export const domains = zod3Checks(
  z
    .string({
      error: typeError(undefined, 'Domains must be a string'),
    })
    .optional()
    .refine(
      (domains) => (domains ? domains.split(',').every(isValidDomain) : true),
      'Invalid domain in the list'
    )
);

export const expiredToken = zod3Checks(
  z
    .string({
      error: typeError(
        'Expired token is required',
        'Expired token must be a string'
      ),
    })
    .min(1, 'Expired token is required')
    .max(
      maxLengthPolicies.expiredToken,
      `Expired token should have at most ${maxLengthPolicies.expiredToken} characters`
    )
);

export const sessionId = zod3Checks(
  z
    .string({
      error: typeError('Session id is required', 'Session id must be a string'),
    })
    .min(1, 'Session id is required')
);

export const priceId = zod3Checks(
  z
    .string({
      error: typeError('Price Id is required', 'Price Id must be a string'),
    })
    .min(1, 'PriceId is required')
);

export const quantity = zod3Checks(
  z.number({
    error: typeError(undefined, 'Quantity must be a number'),
  })
);

export const recaptchaToken = zod3Checks(
  z.string({
    error: typeError(undefined, 'Recaptcha token must be a string'),
  })
);

export const sentViaEmailString = zod3Checks(
  z
    .string()
    .max(
      maxLengthPolicies.sendViaEmail,
      `Send via email should be at most ${maxLengthPolicies.sendViaEmail} characters`
    )
    .refine((value) => value === 'true' || !value || value === 'false', {
      message: 'sentViaEmail must be a string "true" or "false" or empty',
    })
);

export const invitationId = zod3Checks(
  z
    .string({
      error: typeError(
        'Invitation id is required',
        'Invitation id must be a string'
      ),
    })
    .min(1, 'Invitation id is required')
    .max(
      maxLengthPolicies.invitationId,
      `Invitation id should be at most ${maxLengthPolicies.invitationId} characters`
    )
);

export const endpointId = zod3Checks(
  z
    .string({
      error: typeError(
        'Endpoint id is required',
        'Endpoint id must be a string'
      ),
    })
    .min(1, `Endpoint id is required`)
    .max(
      maxLengthPolicies.endpointId,
      `Endpoint id should be at most ${maxLengthPolicies.endpointId} characters`
    )
);

export const eventTypes = zod3Checks(
  z
    .array(
      z
        .string({
          error: typeError(
            'Event type is required',
            'Event type must be a string'
          ),
        })
        .min(1)
        .max(
          maxLengthPolicies.eventType,
          `Event type should be at most ${maxLengthPolicies.eventType} characters`
        )
    )
    .min(1, 'At least one event type is required')
    .max(maxLengthPolicies.eventTypes, 'Too many event types')
);

export const url = zod3Checks(
  z
    .string({
      error: typeError(undefined, 'URL must be a string'),
    })
    .refine(isUrl, 'Enter a valid URL')
    .min(1, 'URL is required')
    .max(
      maxLengthPolicies.domain,
      `URL should have at most ${maxLengthPolicies.domain} characters`
    )
    .refine((url) => {
      if (url) {
        if (url.startsWith('https://') || url.startsWith('http://')) {
          return true;
        }
      }
      return false;
    })
);

export const inviteToken = zod3Checks(
  z
    .string({
      error: typeError(
        'Invite token is required',
        'Invite token must be a string'
      ),
    })
    .min(1, 'Invite token is required')
    .max(
      maxLengthPolicies.inviteToken,
      `Invite token should be at most ${maxLengthPolicies.inviteToken} characters`
    )
);

export const memberId = zod3Checks(
  z
    .string({
      error: typeError('Member id is required', 'Member id must be a string'),
    })
    .min(1)
    .max(
      maxLengthPolicies.memberId,
      `Member id should be at most ${maxLengthPolicies.memberId} characters`
    )
);

import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
// Without `with { type: 'json' }`: the application stays CommonJS, as the Prisma ORM docs say for a project compiled
// with tsc (cli/orm-init, "In a CommonJS project").
import contractJson from './contract.json';

export const contract = contractFromJson<Contract>(contractJson);

export function createDb(url: string) {
  return postgres({ contract, url });
}

export type Db = ReturnType<typeof createDb>;

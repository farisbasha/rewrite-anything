#!/usr/bin/env node
import { parseArgs } from 'node:util';

import { hasGlobalSetup } from './agents/global.js';
import { GLOBAL_TIP, HELP, VERSION } from './cli-help.js';
import { OPTIONS } from './cli-options.js';
import { COMMANDS, HIDDEN_ALIASES } from './commands/index.js';
import { c, setQuiet } from './core/util/log.js';
import { suggest } from './core/util/suggest.js';
import { mcpCommand } from './mcp/index.js';
import './modes/app/screen-readers.js';
import { webCommand } from './modes/app/web-cli.js';

async function main(argv: string[]): Promise<number> {
  if (argv[0] === 'web') return webCommand(argv.slice(1));
  if (argv[0] === 'mcp') return mcpCommand(VERSION);
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: OPTIONS });
  if (values.version) {
    console.log(VERSION);
    return 0;
  }
  const [cmd, ...rest] = positionals;
  if (values.help || !cmd) {
    console.log(HELP);
    if (!hasGlobalSetup()) console.log(`\n${GLOBAL_TIP}`);
    return cmd || values.help ? 0 : 1;
  }
  setQuiet(!!values.quiet);

  const name = Object.hasOwn(HIDDEN_ALIASES, cmd) ? HIDDEN_ALIASES[cmd] : cmd;
  const handler = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : undefined;
  if (!handler) {
    const hit = suggest(cmd, [...Object.keys(COMMANDS), 'web', 'mcp']);
    if (hit) {
      console.error(`unknown command "${cmd}". Did you mean "${hit}"?`);
    } else {
      console.error(`unknown command "${cmd}"`);
    }
    console.error('Run rwa --help for the list.');
    return 1;
  }
  return handler(values, rest);
}

/**
 * Exit once stdout and stderr have handed everything to the OS. `process.exit()` right after a large write to a pipe drops
 * whatever is still buffered (output piped from `rwa web compare --json` was cut at 64 KiB). An empty write's callback runs
 * only after the earlier writes on that stream are done.
 */
function exitAfterFlush(code: number): void {
  process.exitCode = code;
  let pending = 2;
  const done = () => {
    if (--pending === 0) process.exit(code);
  };
  process.stdout.write('', done);
  process.stderr.write('', done);
}

main(process.argv.slice(2)).then(exitAfterFlush, (e: unknown) => {
  console.error(c.red(`error: ${e instanceof Error ? e.message : String(e)}`));
  exitAfterFlush(1);
});

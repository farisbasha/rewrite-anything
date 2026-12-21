import { collapse, icon } from '../agents/cmd.js';
import { renderNextSteps, setup } from '../agents/setup.js';
import type { Values } from '../cli-options.js';
import { c } from '../core/util/log.js';

/**
 * `rwa setup [--to <target>] [--agent auto|<list>] [--dir <project>] [--cli <path>] [--dry-run] [--force] [--json]`:
 * the first command an agent runs. Finds the agent it runs in (or the project's agents, or all), writes the kernel,
 * the MCP entry and the skills, and prints what to run next in the same session. Guide: docs/agents.md.
 */
export function cmdSetup(values: Values, _rest: string[]): number {
  const r = setup({
    dir: values.dir ?? process.cwd(),
    agent: values.agent,
    to: values.to,
    cli: values.cli,
    dryRun: values['dry-run'],
    force: values.force,
  });
  if (values.json) {
    console.log(JSON.stringify(r, null, 2));
    return 0;
  }
  console.log(`${c.bold('Agent')}  ${r.choice.agents.join(', ')}  ${c.dim(`(${r.choice.from})`)}`);
  console.log(`\n${c.bold('Files')}${values['dry-run'] ? c.dim('  (dry run: nothing written)') : ''}`);
  for (const a of collapse(r.actions))
    console.log(`  ${icon[a.kind]} ${a.file}${a.note ? c.dim(`  (${a.note})`) : ''}`);
  for (const h of r.hints) console.log(`\n${h}`);
  console.log(`\n${renderNextSteps(r)}`);
  return 0;
}

---
when: phase=plan|scaffold, mode=app
level: should
check: review
evidence: packs/gatsby-to-astro/proof/PORT-LOG.md (entry 4); packs/gatsby-to-astro/proof/PREREG.md; packs/gatsby-to-nextjs/proof/PREREG.md (amendment 1, hosted run 50218075958)
---
# Before the port

- pre-port.01 The original builds and runs on this machine.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same content files (markdown, images, `config.json`) are available to both sides; the port reads them, it does not export them once.
- pre-port.04 Build the original from its own lockfile (`bun.lockb`, `package-lock.json` or `yarn.lock`) with the package manager it names, at a pinned version.
- pre-port.05 List what `gatsby-config` loads (every plugin with its options), what `gatsby-node`, `gatsby-ssr` and `gatsby-browser` export, every GraphQL page query and static query, and every `GATSBY_` variable the code reads: each one needs an Astro counterpart or a written reason why not.
- pre-port.06 Look for posts with the same date: a default Gatsby build orders them differently from build to build. Build the original with `UV_THREADPOOL_SIZE=1` and check that the order holds over several clean builds on the machine that judges.
- pre-port.07 Check whether the original was moved to Astro upstream already (lumen was, one commit after the pin): if you port from the Gatsby sources, do not read the upstream port, or say in the port log that you did.
- pre-port.08 Check the Node version the Astro release asks for (`engines` in its package.json): Astro 7.5.3 stops on Node 22.23.1 and needs 22.23.4 or newer.

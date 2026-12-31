---
title: Empieza en cinco minutos
description: Tres formas de empezar, de cinco minutos cada una. Migra tu aplicación, úsalo con tu agente de código o aporta un pack.
sidebar:
  order: 1
---

<!-- translates: site/src/content/docs/getting-started.md @ 8cf46d7 -->
<!-- translator: rossmelabasto -->

Elige la opción que más se parezca a lo que buscas. Cada una toma unos cinco minutos y empieza con un comando que puedes ejecutar ahora mismo.

## Quiero migrar mi aplicación

Averigua si tu stack está cubierto, evalúa tu proyecto y abre la migración.

```sh
npx rewrite-anything assess ../my-project
```

[Migrar mi aplicación](https://farisbasha.github.io/rewrite-anything/start/migrate/)

## Quiero usarlo con mi agente de código

Funciona con Claude Code, Cursor, Codex y GitHub Copilot. Un solo comando escribe las reglas y la entrada de MCP.

```sh
npx rewrite-anything init --agent claude
```

[Usarlo con mi agente](https://farisbasha.github.io/rewrite-anything/start/agent/)

## Quiero aportar un pack

Agrega una migración de un framework a otro sin tocar el motor y ten tu propia página en este sitio.

```sh
node dist/src/cli.js new pack <from>-to-<to> --maintainer <you>
```

[Aportar un pack](https://farisbasha.github.io/rewrite-anything/start/contribute/)

## ¿Todavía no te decides?

Explora [todas las migraciones con su prueba](https://farisbasha.github.io/rewrite-anything/migrations/), o lee [la evidencia](https://farisbasha.github.io/rewrite-anything/evidence/) para ver hasta dónde puedes confiar en ella.

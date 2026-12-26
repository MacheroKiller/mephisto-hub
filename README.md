<div align="center">

# Mephisto Hub

A portfolio and TeamFlow, one of the projects it shows, in one Nx monorepo.<br>
Built, deployed and hosted end to end by one person.

[![Hub](https://github.com/MacheroKiller/mephisto-hub/actions/workflows/deploy-hub.yml/badge.svg)](https://github.com/MacheroKiller/mephisto-hub/actions/workflows/deploy-hub.yml)
[![TeamFlow](https://github.com/MacheroKiller/mephisto-hub/actions/workflows/deploy-teamflow.yml/badge.svg)](https://github.com/MacheroKiller/mephisto-hub/actions/workflows/deploy-teamflow.yml)

![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Nx 23](https://img.shields.io/badge/Nx-23-143055?logo=nx&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-1-14151A?logo=bun&logoColor=white)
![Spring Boot 4.1](https://img.shields.io/badge/Spring_Boot-4.1-6DB33F?logo=springboot&logoColor=white)
![Java 21](https://img.shields.io/badge/Java-21-E76F00?logo=openjdk&logoColor=white)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)

[**hub.amuryllis.com**](https://hub.amuryllis.com) · [**teamflow.amuryllis.com**](https://teamflow.amuryllis.com)

</div>

## Projects

| Project | What it is | Code | State |
| --- | --- | --- | --- |
| [**TeamFlow**](https://teamflow.amuryllis.com) | A sprint board where Claude can work through MCP, and people decide what gets in. | [`apps/teamflow`](apps/teamflow)<br>[teamflow-backend](https://github.com/MacheroKiller/teamflow-backend) | Deployed |
| [**Mephisto Hub**](https://hub.amuryllis.com) | The portfolio. It reads the list of projects from its API and links to each one. | [`apps/hub`](apps/hub)<br>[mephisto-hub-backend](https://github.com/MacheroKiller/mephisto-hub-backend) | Deployed |
| **stark-bot** | A WhatsApp bot for groups: it counts messages, helps admins moderate and writes a weekly summary with AI. | [stark-bot](https://github.com/MacheroKiller/stark-bot) | Deployed on Railway |
| **sprint-reporter** | A command-line tool that reads sprint stories from Taiga and drafts the report with a local AI model. | [sprint-reporter](https://github.com/MacheroKiller/sprint-reporter) | In progress. Pending: tests, and exporting the report to a file |
| **Shiori** | A project to learn Rust: it follows anime releases on AniList and announces what is new on Telegram. | [shiori](https://github.com/MacheroKiller/shiori) | In progress, runs locally. Pending: tests, CI and deployment |

<div align="center">
  <a href="apps/teamflow"><img src="apps/teamflow/docs/demo.gif" width="560" alt="Claude proposes five stories in TeamFlow, a person accepts them and moves one to In progress"></a>
</div>

## What is in this repository

```text
apps/
├── hub/             the portfolio
├── hub-e2e/
├── teamflow/        the board
└── teamflow-e2e/    its browser tests
libs/design-system/
├── tokens/          spacing, breakpoints and layout, without colours or brand
└── ui/              components that both apps share
infra/               Dockerfile, nginx and compose of each app
tools/hub-art/       generates the images of the Hub
```

The apps share a [base of styles](libs/design-system/README.md), not a look: each one keeps its own colours, fonts and shapes. The backends live in their own repositories, so that a change in Java does not rebuild the web.

## How it is deployed

```mermaid
flowchart LR
  push(["push to main"]) --> actions["GitHub Actions<br>builds an arm64 image"]
  actions -->|SSH over Tailscale| pi

  user(["browser or assistant"]) --> tunnel["Cloudflare Tunnel"]
  tunnel --> pi

  subgraph pi["Raspberry Pi 5, with Docker"]
    direction TB
    hub["Hub web"] ~~~ hubapi["Hub API"]
    teamflow["TeamFlow web"] --> tfapi["TeamFlow API and MCP"]
    hubapi --> hubdb[("PostgreSQL")]
    tfapi --> tfdb[("PostgreSQL")]
  end
```

- The server opens no port to the internet: the tunnel goes out from it.
- Each app has its own workflow, which runs only when its files or the shared ones change.
- The images travel by SSH straight to the server, without a registry in between.

## Run it

You need [Bun](https://bun.sh).

```bash
bun install
bun start hub         # http://localhost:4200
bun start teamflow    # the same port: one at a time, or add --port 4300
```

Both expect their API on `localhost:8080`. How to start each one: [Hub](apps/hub#run-it), [TeamFlow](apps/teamflow#run-it).

```bash
bunx nx run-many -t lint test    # every project
bunx nx graph                    # how they depend on each other
```

## License

[MIT](LICENSE) © 2026 Amin Esteban Barbosa Vargas

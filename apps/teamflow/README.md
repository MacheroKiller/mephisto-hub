<div align="center">

<img src="docs/demo.gif" width="820" alt="Claude proposes five stories on the board. They come in one by one, a person accepts them all and drags one to In progress">

# TeamFlow

A sprint board where Claude works too: it proposes, and people decide.

[![Deploy](https://github.com/MacheroKiller/mephisto-hub/actions/workflows/deploy-teamflow.yml/badge.svg)](https://github.com/MacheroKiller/mephisto-hub/actions/workflows/deploy-teamflow.yml)
![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Spring Boot 4.1](https://img.shields.io/badge/Spring_Boot-4.1-6DB33F?logo=springboot&logoColor=white)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![MCP](https://img.shields.io/badge/MCP-7_tools-7AA2F7)
![Playwright](https://img.shields.io/badge/tested_in-Chromium_·_Firefox_·_WebKit-45BA4B)

[**Open it**](https://teamflow.amuryllis.com) · [API reference](https://teamflow.amuryllis.com/api/docs) · [Backend](https://github.com/MacheroKiller/teamflow-backend) · [The whole ecosystem](../../README.md)

</div>

## What it is

An app to plan and follow the work of a small team: workspaces, projects, sprints and stories. What makes it different is that an AI assistant can use it with the same rules as a person, except one: what the assistant creates waits until somebody accepts it.

The recording above is the real app. Claude sends one request through [MCP](https://modelcontextprotocol.io), five proposals come in, a person accepts them and starts one.

## What it does

- **Board** with drag and drop, also with the keyboard and from a menu.
- **Live:** what somebody else changes appears without reloading, with who did it and when.
- **Backlog and sprints:** plan, start and finish. A finished sprint keeps its report as it was.
- **Proposals:** accept, edit or discard each one, or undo a whole request of the assistant.
- **Accounts:** each one starts with its own workspace. An owner adds members by their username.
- **API** with personal tokens, for your own scripts. It is the same one that the web uses.
- Dark and light themes, on desktop and phone.

## Connect Claude

1. [Create an account](https://teamflow.amuryllis.com/signup) and open **API tokens** in the menu of your avatar.
2. Create a token for an **AI assistant**, with permission to read and write.
3. Copy the command that appears and run it. It is this one, with your token:

```bash
claude mcp add --transport http --scope user teamflow \
  https://teamflow.amuryllis.com/api/mcp \
  --header "Authorization: Bearer <your token>"
```

Any other assistant that lets you set a header can use the same address. Then ask for something like:

> Look at the Checkout platform project and propose the stories that are missing to pay with a saved card.

It can list, read, propose, edit, assign and move stories, and read the report of a sprint. It cannot accept its own proposals, archive, or touch sprints and members.

## Technical decisions

| Decision | Why |
| --- | --- |
| What an assistant creates is a proposal, and a person decides what gets into the board. | An AI sometimes repeats stories or misunderstands what was asked. The server applies the rule by the kind of token, so no prompt can skip it. |
| The web, the scripts and the MCP server share the same services. | A rule is written and tested once. |
| The changes arrive with Server-Sent Events, and an event says only what changed, not how. | The board reads the data again with its usual permissions, so a stream can never show too much. |
| Each story has a version. If two people edit it, whoever saves second sees the difference and only replaces the fields that they changed. | Nobody loses what they wrote, and nobody deletes the change of another person without noticing. |
| Changing the password closes the other sessions at once. | A JWT cannot be cancelled one by one, so each one carries the version of its user. |
| Recovering a password never tells whether an email has an account. The tests compare the answers and also the times. | Otherwise anybody could find out who uses it. |
| Every screen loads apart, also the board. | The login does not need the code to drag cards. |
| No component library: only the CDK of Angular, for menus and dragging. | The design is its own, and the first load stays small. |

## Run it

From the root of the repository:

```bash
bun install
bun start teamflow    # http://localhost:4200
```

It needs [teamflow-backend](https://github.com/MacheroKiller/teamflow-backend#run-it) on `localhost:8080`. The tests do not: they bring their own API.

```bash
bunx nx test teamflow       # unit tests
bunx nx e2e teamflow-e2e    # Chromium, Firefox and a phone
bunx nx build teamflow      # dist/apps/teamflow
```

The first time, the browser tests need `bunx playwright install chromium firefox`.

## What is next

- A public demo, to try it without an account.
- ChatGPT as an assistant, which needs OAuth in the MCP server.

## License

[MIT](../../LICENSE) © 2026 Amin Esteban Barbosa Vargas

# claude-mine

`claude-mine` provides two separate Claude Code helpers: a compact terminal status line and an optional Telegram session notifier with a Remote Control shortcut.

## Status line

The four-line status line displays:

1. Model, context use, fast mode or output style, and elapsed session time.
2. Project directory, Git branch, working-tree change counts, and repository name when available.
3. Claude service health and the account's five-hour and seven-day usage windows.
4. Codex service health and five-hour and weekly usage windows.

### Install

Requirements:

- Claude Code 2.1.132 or later for the status-line fields this project reads.
- Bun to build, then Node.js 22 or Bun to run the built status-line command.

From a checkout of this repository:

```sh
bun install
bun run build
```

Merge a `statusLine` entry into `~/.claude/settings.json`, preserving any other settings:

```json
{
  "statusLine": {
    "type": "command",
    "command": "node /absolute/path/to/claude-mine/dist/index.js",
    "refreshInterval": 60
  }
}
```

Use `bun` instead of `node` in `command` if that is the runtime installed on the machine. The refresh interval is in seconds. A value of 60 updates the session timer once per minute while idle; without a timer, Claude Code refreshes the line on activity.

Open or interact with a Claude Code session to see the status line. Health and Codex usage values may be unknown on the first render while the background probe runs.

### What the status line reads

- Claude Code sends session, model, context, cost, and account rate-limit fields to the status-line process on stdin.
- Git metadata is read from the session working directory.
- The session timer uses the transcript file's creation time. It does not read transcript contents.
- A detached probe checks the public Anthropic and OpenAI status endpoints. For Codex usage it reads the existing Codex auth token and requests the ChatGPT usage endpoint. If that request is unavailable, it can display the latest rate-limit snapshot found in a local Codex session rollout file.

The line is a read-only display, not a quota control or a guarantee that a provider request will succeed. Network failures, missing Codex state, or cached fallback data can leave indicators unknown or stale. The renderer does not make model-generation calls.

## Optional Telegram session notifier

This separate Bun program sends Claude Code hook notifications to one configured Telegram chat. It can show a brief session alert, expand it with a recent assistant-message excerpt and file names, or invoke the Remote Control flow.

Create `~/.claude/telegram.env` with the bot token from BotFather and the target chat ID:

```text
TELEGRAM_BOT_TOKEN=replace-with-your-bot-token
TELEGRAM_CHAT_ID=replace-with-your-private-chat-id
```

Protect this file because it contains a Telegram bot token, then start the bot:

```sh
chmod 600 ~/.claude/telegram.env
bun run bot
```

Configure Claude Code hooks separately to POST a JSON payload to `http://127.0.0.1:17845/hook`. The payload must include `hook_event_name`, `session_id`, `cwd`, and `transcript_path`. The bot program does not install Claude Code hook settings for you.

The Remote Control action uses macOS AppleScript to activate Warp and enter Claude Code's `/rc` command. It depends on a local session and the required macOS applications and Claude Code feature being available.

### Telegram boundaries

- The hook server binds to loopback and does not authenticate requests. Keep it local; do not expose its port beyond the machine.
- The bot sends session details to Telegram. The expand action reads a transcript excerpt and file names, and Remote Control may send a session URL. Use a private chat and treat those details and URLs as sensitive.
- Callback handlers do not check the identity of the Telegram user who presses a button. Do not put the bot in a group or other chat where untrusted people can interact with its messages.
- This notifier is not a general-purpose Telegram assistant. It exposes the local Claude Code Remote Control flow, which can act with the permissions of the active local session. Treat Remote Control URLs as sensitive.

## Colors

| Color | Meaning |
| --- | --- |
| Green | 0 to 50 percent used, or service operational |
| Gold | 51 to 80 percent used, or minor incident |
| Red | 81 to 100 percent used, or major or critical incident |
| Gray | Labels, unknown status, or stale data |

## Requirements and implementation

The status-line build emits `dist/index.js` and `dist/health-probe.js`. The status-line command runs with Node.js 22 or Bun; the optional Telegram helper requires Bun, and its Remote Control action requires macOS.

See `src/telegram/` for the notifier and hook payload handling. This project is MIT licensed.
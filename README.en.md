# Prompt Spark

An API-powered Codex plugin with an optional Windows companion: **sparkle button → preview → replace draft → undo**. It never submits the prompt automatically.

v0.2.1 fixes overlapping controls while Codex is generating. The neutral, thin-line button now reserves space beside both Send and Stop, follows native sizing and the app theme, and never uses a floating coordinate fallback over settings.

[中文](README.md) · [Releases](https://github.com/Yangls24/prompt-spark/releases/latest) · [Privacy](PRIVACY.md) · [MIT](LICENSE)

![Companion UI in a standalone ProseMirror compatibility test](docs/desktop-preview.png)

This screenshot is from an isolated test editor, not a live Codex chat. The same injected UI and draft adapter run in both environments.

![Verified native Windows Codex toolbar with separate model, sparkle, and Stop controls](docs/button-native-dark.png)

## Windows companion

Requires Windows 10/11, Codex Desktop, and Node.js **22+**. Download and extract the release, then run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\desktop\install.ps1
```

The installer creates three desktop shortcuts:

- **Prompt Spark - Codex**: open Codex in companion mode.
- **Prompt Spark - Configure**: configure your API locally with hidden key input.
- **Prompt Spark - Stop**: remove the UI and stop the companion without terminating Codex.

Reuse your existing Prompt Spark API settings. Quit Codex normally once, then reopen it using **Prompt Spark - Codex**. An already-running instance without a debugging port cannot acquire the companion connection; the launcher refuses to terminate it. Closing to the system tray may not fully quit the app.

Type a draft and click the sparkle beside Send, or press **Ctrl+Shift+E** in the composer. Review and edit the preview, replace the draft, and undo if needed. Concurrent edits, chat switches, and editor replacement invalidate old previews. Undo refuses to overwrite later user changes.

Automatic replacement initially supports ordinary text. Inline references and special formatting use preview/copy mode to preserve their structure. Sibling attachments remain attached; their contents are not read or uploaded.

Installation prefers `E:\CodexTools\Apps\PromptSpark\desktop-0.2.1`, otherwise `%LOCALAPPDATA%\PromptSpark\desktop-0.2.1`. Use `-InstallRoot` for another dedicated directory. Run `npm run desktop:status` from the source checkout to inspect the connection.

The companion injects UI through verified local-loopback CDP without modifying the Codex app bundle. This is an unofficial desktop integration and can require adaptation after app updates. CDP is a powerful local debugging connection, not an authenticated plugin UI API. Stopping the companion does not close an already-open app debugging port; quit Codex and reopen its original shortcut to leave companion mode completely.

## API configuration

```sh
npm run configure
npm run status
```

Defaults: `https://api.openai.com/v1`, model `gpt-4.1-mini`. Use your provider's real base URL and model. The API must support Chat Completions. Requests go directly to the configured provider; there is no hosted relay or local-rule fallback.

Settings are outside the repository: `E:\CodexTools\Apps\PromptSpark\config.json` when that tool root exists, otherwise `%APPDATA%\PromptSpark\config.json` on Windows; `$XDG_CONFIG_HOME/prompt-spark/config.json` or `~/.config/prompt-spark/config.json` on Unix.

`PROMPT_SPARK_API_KEY`, `PROMPT_SPARK_BASE_URL`, `PROMPT_SPARK_MODEL`, and `PROMPT_SPARK_CONFIG` override file settings. Origin changes do not silently reuse another provider's saved key. The local configuration file is **not encrypted**. Never paste keys into chats or issues.

## Codex plugin only

The original skill/MCP workflow remains available on Node.js **20+**, with no runtime npm dependencies:

```sh
codex plugin marketplace add Yangls24/prompt-spark --ref main
codex plugin add prompt-spark@prompt-spark-marketplace
```

```text
$enhance-prompt Write a Python script that combines CSV files and preserves their source filenames.
```

Tools: `enhance_prompt`, `get_status`. Six scenes and three enhancement levels are supported. The ordinary plugin returns a rewritten prompt; the optional Windows companion supplies the UI/draft integration because the reviewed public plugin protocol has no arbitrary composer action or unsent-draft editing API.

## Development and validation

```sh
npm ci
npm test
npm run test:desktop
npm run build
```

ProseMirror is a development dependency for real controlled-editor checks. Browser checks reuse an existing Playwright installation: set `PROMPT_SPARK_PLAYWRIGHT` to its `index.mjs` and optionally `PROMPT_SPARK_CHROMIUM` to Chromium. Windows defaults reuse the E-drive tool environment. Neither dependency is injected into Codex.

Tests cover API/MCP/configuration boundaries and real Chromium/CDP-to-simulated-API round trips, preview, controlled ProseMirror replacement, undo, concurrent edits, navigation, cancellation, attachments, and cleanup. PowerShell scripts were checked with Windows PowerShell 5.1. A real API smoke request using the existing local configuration also succeeded, without logging credentials or the full response.

**Native-app acceptance is separate:** 32 unit/integration tests and 17 browser checks passed. Actual attachment, native control sizing, and zero overlap during generation were also verified in Windows Codex. Layout inspection did not read or modify the actual draft; live draft replacement/undo remains a separate acceptance check.

Build output: `dist/prompt-spark-v0.2.1.zip`, containing the plugin, companion, source, installation scripts, and docs, excluding user configuration, keys, and node_modules.

Desktop integration research referenced [Codex Desktop Usage Monitor Windows](https://github.com/JiaYang-BUAA/Codex-Desktop-Usage-Monitor-Windows) and [Codex Prompt Enhancer](https://github.com/sanguinesadness/codex-prompt-enhancer). Connector and UI code here were independently implemented.

See [CONTRIBUTING.md](CONTRIBUTING.md), [PRIVACY.md](PRIVACY.md), and [SECURITY.md](SECURITY.md).

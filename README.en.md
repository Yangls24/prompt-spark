# Prompt Spark

An API-powered Codex plugin with an optional Windows companion: **sparkle button → preview → replace draft → undo**. It never submits the prompt automatically.

v0.5.1 fixes stale results after clearing the source, excess blank space after resizing, and inaccurate undo feedback. Actual source/chat changes clear the old preview and its reference state; a failed retry for the same source still preserves the editable result. Options remain expanded and available current-chat background remains enabled by default. See [fixes and verification](docs/v0.5.1-verification.md).

The helper uses the bundled Codex App Server's read-only `thread/read` and `thread/turns/list`, after verifying the composer's unique chat ID. It never substitutes the background task's ID, creates/forks a chat, or calls native side-chat internals. At most four recent turns are queried; only completed user text and assistant answers are retained, capped at 24 messages/24,000 characters. Omissions/truncation are declared. Missing identity or inaccessible/empty records produce a persistent context warning and a draft/attachment-only request. Chat changes invalidate the old read/result. Expand **当前对话上下文** to inspect the actual text and scope, refresh locally, or disable automatic references. Opt-out persists within the session, including chat switches. The MCP tool accepts only explicitly supplied `referenceContext`; it does not inherit history automatically. See [verified capabilities and limits](docs/v0.4.0-verification.md).

Expand **附件与注释** to view text/image contents and separate selected quotes from user comments. Annotation counters no longer become missing-file errors. Supply a missing original per item, even with a different filename, or add missing annotation text. Local refresh/supplement actions do not call the model; nonempty drafts retain the normal automatic enhancement when opening the panel. Supplements stay in page memory and are cleared on chat/input switches. See [v0.4.0 verification](docs/v0.4.0-verification.md).

[中文](README.md) · [Releases](https://github.com/Yangls24/prompt-spark/releases/latest) · [Privacy](PRIVACY.md) · [MIT](LICENSE)

![Refined panel rendered from the component with synthetic content](docs/refined-ui-preview.png)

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

Type a draft and click the sparkle beside Send, or press **Ctrl+Shift+E** in the composer. Available references are prepared automatically, then you can review/edit the result, replace the draft, and undo if needed. Scene and strength options start expanded. Options changes require an explicit preview/regeneration request; opening details, refreshing references and adding source material do not call the model. Actual source edits, attachment/question changes, chat switches and editor replacement clear the old result and source-specific state. Late context/model success or error callbacks cannot update a newer source. Empty input starts no context or model request. Preference-only changes mark the same-source result as outdated; it can be copied while idle but cannot be applied until regenerated.

The bottom action area remains available while details scroll. Busy states expose cancellation and disable copy/replacement. Only a retry for the unchanged source preserves the previous preview on failure. Valid undo remains available while the replaced draft is unchanged; success removes the obsolete toast, failure is explicitly labeled, and later edits invalidate undo without overwriting new work. Switching chats clears the old toast. Expand **本次耗时** for the existing separate timing stages; this patch does not rerun or alter the earlier performance work.

Replacement supports ordinary text and inline text marks. Inline references, images and structured blocks remain protected; a persistent reason explains copy-only cases. Sibling attachments remain attached.

Current composer image previews and available File objects are included by default when opening enhancement. Uncheck the attachment option to exclude attachments; also disable conversation references for draft-only enhancement. Supported: PNG/JPEG/WebP/GIF and UTF-8 plain text; up to 8 items, 4 MiB per image/file, 60,000 characters per text, 12 MiB combined. PDF/Word, inaccessible files, unloaded/remote images are explicit gaps; use the panel file picker to provide supported content. No arbitrary paths, URLs or other chats are fetched; current-chat history uses only the bounded read-only path described above. The configured model/service must support vision; rejected image requests are not silently retried without attachments.

Choose **快速优化答复** or focus the input and press **Ctrl+Shift+Q** for minimal reply editing. Native question reply fields automatically select this mode. Instructions preserve choices, intent and uncertainty without inventing details. Review the result before applying; replies are never auto-submitted.

Drag the title bar to move the panel; drag its bottom-right corner to resize. Focus its title bar and use arrows to move, Alt+arrows to resize, Shift for larger steps. Double-click the title bar or choose **选项 → 复位窗口** to reset. A manually increased height becomes an upper bound: collapsed details or cleared input can shrink the panel, while long content still scrolls. Geometry stays inside the viewport and is held only in page memory.

Installation prefers `E:\CodexTools\Apps\PromptSpark\desktop-0.5.1`, otherwise `%LOCALAPPDATA%\PromptSpark\desktop-0.5.1`. Use `-InstallRoot` for another dedicated directory. Run `npm run desktop:status` from the source checkout to inspect the connection.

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

Tests cover API/MCP/configuration boundaries and real Chromium/CDP-to-simulated-API round trips, preview, controlled ProseMirror replacement, undo, concurrent edits, navigation, cancellation, attachments, and cleanup. PowerShell scripts were checked with Windows PowerShell 5.1. Earlier real API smoke evidence is recorded in v0.5.0; this patch uses synthetic browser requests and does not repeat those provider calls.

**Native-app acceptance is separate:** see [v0.5.1 verification](docs/v0.5.1-verification.md) for this patch’s source-state, layout and undo checks. Real draft replacement/undo was not performed for verification. Earlier context/API timing evidence remains in [v0.5.0](docs/v0.5.0-verification.md); it was not rerun as part of these fixes.

Build output: `dist/prompt-spark-v0.5.1.zip`, containing the plugin, companion, source, installation scripts, and docs, excluding user configuration, keys, and node_modules.

Desktop integration research referenced [Codex Desktop Usage Monitor Windows](https://github.com/JiaYang-BUAA/Codex-Desktop-Usage-Monitor-Windows) and [Codex Prompt Enhancer](https://github.com/sanguinesadness/codex-prompt-enhancer). Connector and UI code here were independently implemented.

See [CONTRIBUTING.md](CONTRIBUTING.md), [PRIVACY.md](PRIVACY.md), and [SECURITY.md](SECURITY.md).

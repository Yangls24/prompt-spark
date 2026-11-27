# Prompt Spark · Prompt Enhancement for Codex

The **current public Codex extension interfaces reviewed for this project do not expose arbitrary native composer buttons or an API to replace an unsent draft**. This project therefore does not reproduce the screenshot's inline button.

It provides an installable **Codex plugin** instead: invoke `@prompt-spark` or `$enhance-prompt`, rewrite your request through your configured model API, then review and copy the result into the composer. The plugin does not execute the rewritten task or automatically send a new message.

[简体中文](README.md) · [Privacy](PRIVACY.md) · [MIT License](LICENSE)

## Features

- Uses a model API to clarify objectives and relevant constraints while preserving the original intent, language, facts, and existing requirements.
- Auto, general, writing, coding, learning, and analysis scenes; concise, balanced, and detailed strengths.
- Rewrites prompts without answering or executing the original request.
- Exposes `enhance_prompt` and `get_status` MCP tools and an `enhance-prompt` prompt template.
- **API only:** no local-rule fallback. Missing credentials produce a configuration error.
- No third-party dependencies. **Node.js 20+ is required to run the plugin**; no `npm install` is needed. MIT licensed.

## Install in Codex

Install Node.js 20+ and use a Codex version that provides the `codex plugin` commands.

```sh
codex plugin marketplace add Yangls24/prompt-spark --ref main
codex plugin add prompt-spark@prompt-spark-marketplace
```

Restart the Codex client if the installation is not yet visible. Plugin availability and UI depend on the client version; older versions without plugin support need an upgrade.

Both local and GitHub remote marketplace installation were verified in isolated `CODEX_HOME` directories on Windows with Codex `0.171.0-alpha.13.2`. The plugin was enabled at version `0.1.0`. The Codex app-server started the MCP service and discovered `enhance_prompt` and `get_status` without tool-loading errors. The regular Codex configuration was not changed.

## Configure a model API

Clone or download this repository and run the interactive configuration tool from its root:

```sh
git clone https://github.com/Yangls24/prompt-spark.git
cd prompt-spark
npm run configure
```

Enter an API key, Base URL, and model name. Defaults are `https://api.openai.com/v1` and `gpt-4.1-mini`. Other services must support the Chat Completions format; the plugin appends `/chat/completions` to the Base URL.

Configuration is stored outside the repository:

| Platform | Default path |
| --- | --- |
| Windows with `E:\CodexTools` present | `E:\CodexTools\Apps\PromptSpark\config.json` |
| Other Windows environments | `%APPDATA%\PromptSpark\config.json` |
| macOS / Linux | `$XDG_CONFIG_HOME/prompt-spark/config.json`, or `~/.config/prompt-spark/config.json` when unset |

Check configuration or choose a file:

```sh
node plugin/scripts/configure.mjs --check
node plugin/scripts/configure.mjs --config /path/to/config.json
```

Environment variables are also supported: `PROMPT_SPARK_API_KEY`, `PROMPT_SPARK_BASE_URL`, `PROMPT_SPARK_MODEL`, and `PROMPT_SPARK_CONFIG`. Environment settings override file settings; `PROMPT_SPARK_CONFIG` selects the file. These variables must be visible to the process launching Codex.

The local configuration file is **not additionally encrypted**. Do not commit it to Git. The selected API provider receives the text being enhanced and may charge for requests. See [PRIVACY.md](PRIVACY.md).

## Use

```text
$enhance-prompt Write a Python script to merge the CSV files in a folder and retain the source filename.
```

Alternatively, select `@prompt-spark` and describe the request to enhance. Review the result and copy it into the composer for your next request. The exact invocation UI depends on your Codex version.

The `enhance_prompt` tool accepts:

```json
{
  "text": "Write a Python script to merge CSV files and retain each source filename.",
  "scene": "coding",
  "strength": "balanced"
}
```

`scene`: `auto`, `general`, `writing`, `coding`, `learning`, `analysis`. `strength`: `concise`, `balanced`, `detailed`. `get_status` reports configuration status without returning the API key.

## Develop and verify

```sh
npm test
npm run build
npm run configure
```

The build produces `dist/prompt-spark-v0.1.0.zip` with the plugin and related source. There is no browser extension, page injection, or additional npm dependency.

```text
.agents/plugins/marketplace.json   Codex marketplace entry
plugin/.codex-plugin/plugin.json   Plugin manifest
plugin/.mcp.json                   MCP server configuration
plugin/skills/enhance-prompt/      Prompt enhancement skill
plugin/src/                       API, configuration, and MCP implementation
plugin/scripts/configure.mjs      Local configuration utility
tests/                            Automated tests
```

All 26 automated tests passed, including a real MCP subprocess round trip to a local simulated API, cancellation, timeouts, configuration, and credential isolation. [GitHub CI](https://github.com/Yangls24/prompt-spark/actions) runs the checks and builds the package. **No real API key was supplied, so an end-to-end call to a real model service has not been verified.** Compatible providers may differ in model names, parameters, and response formats.

## Interface basis and limitations

The manifest and installation commands follow the current public Codex source: [plugin manifest](https://github.com/openai/codex/blob/main/codex-rs/core-plugins/src/manifest.rs), [plugin commands](https://github.com/openai/codex/blob/main/codex-rs/cli/src/plugin_cmd.rs), and [marketplace commands](https://github.com/openai/codex/blob/main/codex-rs/cli/src/marketplace_cmd.rs). The reviewed [public protocol definitions](https://github.com/openai/codex/blob/main/codex-rs/app-server-protocol/src/protocol/common.rs) did not provide a plugin interface for arbitrary composer buttons or unsent draft replacement. This describes the interfaces reviewed, not a claim about future versions.

Review generated prompts for factual accuracy and compliance with your original constraints. Configuration, network, and authentication errors are reported; they never trigger an undisclosed local fallback.

See [CONTRIBUTING.md](CONTRIBUTING.md) to contribute and [SECURITY.md](SECURITY.md) to report security concerns.

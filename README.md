# Prompt Spark · Codex 提示词增强插件

当前查到的 **Codex 公开扩展接口未提供任意注册原生输入框按钮、或替换未发送草稿的 API**，因此本项目暂时不能实现截图中直接嵌入输入框的同款按钮。

这里交付的是可安装的 **Codex 插件**：调用 `@prompt-spark` 或 `$enhance-prompt`，通过你配置的模型 API 改写需求，检查结果后复制回输入框使用。插件不会执行改写中的任务，也不会自动发送新消息。

[English](README.en.md) · [隐私说明](PRIVACY.md) · [MIT License](LICENSE)

## 功能

- 通过模型 API 整理目标、补充必要约束，让粗略想法成为清晰提示词。
- 支持自动、通用、写作、编程、学习、分析六种场景，以及精简、均衡、详细三档强度。
- 尽量保留原意、事实、语言和已有要求，不虚构经历、数据、受众或技术栈。
- 只改写，不回答或执行原始任务；由你检查结果并决定如何使用。
- 提供 `enhance_prompt`、`get_status` MCP 工具及 `enhance-prompt` 提示词模板。
- **仅使用 API**，没有本地规则回退。未配置密钥时会明确报告配置缺失。
- 零第三方依赖，MIT 开源。运行需要 **Node.js 20+**，无需 `npm install`。

## 安装到 Codex

先确认本机安装了 Node.js 20+，且所用 Codex 版本提供 `codex plugin` 命令。

```sh
codex plugin marketplace add Yangls24/prompt-spark --ref main
codex plugin add prompt-spark@prompt-spark-marketplace
```

若当前 Codex 客户端尚未显示安装结果，请重启客户端后检查插件。插件功能和入口受所用 Codex 版本影响；不支持插件的旧版本需先升级。

已在 Windows / Codex `0.171.0-alpha.13.2` 的隔离 `CODEX_HOME` 中验证本地及 GitHub 远程市场安装，插件状态为启用、版本为 `0.1.0`。Codex app-server 实际启动了 MCP 服务，发现 `enhance_prompt` 和 `get_status`，工具加载无错误。验证未改动日常 Codex 配置。

## 配置模型 API

克隆或下载源码，在仓库根目录运行交互配置：

```sh
git clone https://github.com/Yangls24/prompt-spark.git
cd prompt-spark
npm run configure
```

填写 API Key、Base URL 和模型名。默认 Base URL 为 `https://api.openai.com/v1`，默认模型为 `gpt-4.1-mini`。也可使用支持 Chat Completions 的兼容服务；插件会在 Base URL 后追加 `/chat/completions`。

配置保存到仓库之外：

| 系统 | 默认位置 |
| --- | --- |
| Windows，存在 `E:\CodexTools` | `E:\CodexTools\Apps\PromptSpark\config.json` |
| 其他 Windows 环境 | `%APPDATA%\PromptSpark\config.json` |
| macOS / Linux | `$XDG_CONFIG_HOME/prompt-spark/config.json`，未设置时为 `~/.config/prompt-spark/config.json` |

可以检查配置，或指定配置文件：

```sh
node plugin/scripts/configure.mjs --check
node plugin/scripts/configure.mjs --config /path/to/config.json
```

也支持环境变量 `PROMPT_SPARK_API_KEY`、`PROMPT_SPARK_BASE_URL`、`PROMPT_SPARK_MODEL` 和 `PROMPT_SPARK_CONFIG`。环境变量中的设置优先于配置文件；`PROMPT_SPARK_CONFIG` 用于指定文件路径。环境变量需在启动 Codex 的进程环境中可见。

密钥保存在本机配置文件中，**没有额外加密**。不要把配置文件提交到 Git。API 模式会把本次待增强文本交给所选服务，服务商可能计费；详见 [PRIVACY.md](PRIVACY.md)。

## 使用示例

在 Codex 中调用：

```text
$enhance-prompt 帮我写一个 Python 脚本，把文件夹里的 CSV 合并，保留来源文件名。
```

也可输入 `@prompt-spark` 选择插件，说明要增强的原始需求。检查生成的提示词，再复制到输入框用于下一次请求。调用的具体展示方式取决于 Codex 客户端版本。

MCP 工具接口：

```json
{
  "text": "帮我写一个 Python 脚本，把文件夹里的 CSV 合并，保留来源文件名。",
  "scene": "coding",
  "strength": "balanced"
}
```

`scene` 可选 `auto`、`general`、`writing`、`coding`、`learning`、`analysis`；`strength` 可选 `concise`、`balanced`、`detailed`。`get_status` 检查配置状态，不返回密钥。

## 开发与验证

```sh
npm test
npm run build
npm run configure
```

构建输出 `dist/prompt-spark-v0.1.0.zip`，包含插件和相关源码。项目不依赖浏览器扩展、网页注入或额外 npm 包。

```text
.agents/plugins/marketplace.json   Codex 插件市场入口
plugin/.codex-plugin/plugin.json   插件清单
plugin/.mcp.json                   MCP 服务配置
plugin/skills/enhance-prompt/      提示词增强技能
plugin/src/                       API、配置与 MCP 服务实现
plugin/scripts/configure.mjs      本机配置工具
tests/                            自动化测试
```

26 项自动化测试已通过，包括真实子进程的 MCP → 本机模拟 API 完整调用、取消、超时、配置和密钥隔离；[GitHub CI](https://github.com/Yangls24/prompt-spark/actions) 也会运行测试和打包。**未提供真实 API Key，因此尚未完成真实模型服务的端到端调用验证。** 不同兼容服务对模型名、参数和响应格式的支持可能不同。

## 接口依据与限制

插件清单及安装命令参照 Codex 当前公开源码：[插件清单](https://github.com/openai/codex/blob/main/codex-rs/core-plugins/src/manifest.rs)、[插件命令](https://github.com/openai/codex/blob/main/codex-rs/cli/src/plugin_cmd.rs)、[市场命令](https://github.com/openai/codex/blob/main/codex-rs/cli/src/marketplace_cmd.rs)。在查到的 [公开协议定义](https://github.com/openai/codex/blob/main/codex-rs/app-server-protocol/src/protocol/common.rs) 中，未找到供插件添加任意输入框按钮或改写未发送草稿的接口；这是当前查证结果，不代表未来版本不会开放。

模型输出仍需你检查，尤其是事实、原有格式约束和敏感内容。网络失败、鉴权失败或配置缺失会报告错误，不会悄悄改用本地增强。

欢迎贡献，见 [CONTRIBUTING.md](CONTRIBUTING.md)。安全问题请阅读 [SECURITY.md](SECURITY.md)。

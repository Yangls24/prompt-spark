# Prompt Spark · Codex 提示词增强

在 Codex 聊天输入区加入星光按钮：**增强提示词 → 预览 → 替换草稿 → 撤销**。使用你自己的模型 API，不自动发送消息。

v0.2.1 提供 **Codex 插件 + Windows 桌面辅助程序**，修复生成回复时按钮与模型设置重叠的问题。插件保留 `$enhance-prompt` 调用方式；桌面辅助程序负责按钮和草稿操作，通过本机 CDP 运行时连接实现，不修改 Codex 安装包。

[English](README.en.md) · [下载](https://github.com/Yangls24/prompt-spark/releases/latest) · [隐私说明](PRIVACY.md) · [MIT License](LICENSE)

![独立 ProseMirror 兼容性测试窗口中的星光按钮和增强预览](docs/desktop-preview.png)

上图来自独立测试窗口，不是真实聊天截图。下图为 Windows Codex 当前版本的真实工具栏局部：按钮跟随原生尺寸，正常参与布局，并采用中性灰细线图标。

![真实 Windows Codex 工具栏：模型设置、星光和停止按钮各自占位](docs/button-native-dark.png)

## Windows：启用星光按钮

需要 Windows 10/11、Codex 桌面应用以及 Node.js **22+**。已安装 Node 的用户无需安装额外运行时依赖。

1. 下载并解压最新 ZIP，或克隆此仓库。
2. 在解压目录运行安装命令：

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\desktop\install.ps1
   ```

3. 如果尚未配置模型，打开桌面 **Prompt Spark - Configure**，填写服务地址、模型和 API Key。已有 Prompt Spark 配置会直接复用。
4. **正常退出 Codex**，再从桌面 **Prompt Spark - Codex** 启动。原先正常启动的进程没有辅助连接，首次启用需要重新打开应用；程序不会替你关闭当前聊天或结束任务。
5. 在输入框写下需求，点击发送按钮旁的星光，检查增强预览，再选择“替换输入框”。也支持在输入框内按 **Ctrl+Shift+E**。

关闭窗口若只将应用收进系统托盘，需要使用应用的“退出”，然后重新启动。后续使用星光功能时，从 **Prompt Spark - Codex** 入口打开即可。

安装路径优先为 `E:\CodexTools\Apps\PromptSpark\desktop-0.2.1`；没有该工具目录时使用 `%LOCALAPPDATA%\PromptSpark\desktop-0.2.1`。可用 `-InstallRoot "D:\Tools\PromptSpark"` 指定其他路径。

### 使用与停止

- 增强稿可以继续编辑，替换后可点击“撤销替换”恢复原文。
- 增强期间若草稿、聊天或输入框变化，停止应用旧结果；替换后又手动编辑过，也不会用撤销覆盖新内容。
- 普通附件保留在输入框之外，不读取或上传附件内容。
- **首版自动替换针对普通文字。** 含内嵌文件引用、代码块或其他特殊格式时，只提供增强预览与复制，避免破坏引用或格式。
- 打开桌面 **Prompt Spark - Stop** 可移除按钮并停止辅助程序。它不结束 Codex；若要同时关闭本机调试端口，请正常退出 Codex，再从原来的官方入口打开。
- 可在源码目录执行 `npm run desktop:status` 查看辅助连接状态。
- 星光同时识别“发送”和“停止”状态，在原工具栏中独立占位。找不到安全位置时隐藏按钮，保留快捷键，避免按坐标悬浮遮挡设置；配色跟随应用实际主题。

CDP 是本机调试能力，不是官方插件 UI 扩展接口。本项目只连接已核验进程的回环地址，不额外开放模型 API 服务；同机其他进程仍可能访问该调试端口。Codex 更新改变页面结构后可能需要适配。

## 配置自己的模型 API

也可以从仓库根目录运行：

```sh
npm run configure
npm run status
```

交互程序隐藏密钥输入。默认地址 `https://api.openai.com/v1`，模型 `gpt-4.1-mini`；第三方服务请使用它实际支持的地址与模型。接口需兼容 Chat Completions，地址后自动追加 `/chat/completions`，已含该路径时不会重复追加。

| 系统 | 默认配置文件 |
| --- | --- |
| Windows，存在 `E:\CodexTools` | `E:\CodexTools\Apps\PromptSpark\config.json` |
| 其他 Windows | `%APPDATA%\PromptSpark\config.json` |
| macOS / Linux | `$XDG_CONFIG_HOME/prompt-spark/config.json`，未设置时为 `~/.config/prompt-spark/config.json` |

支持 `PROMPT_SPARK_API_KEY`、`PROMPT_SPARK_BASE_URL`、`PROMPT_SPARK_MODEL`、`PROMPT_SPARK_CONFIG`，环境变量优先。更换服务来源时不会自动把旧服务的文件密钥转发给新来源。密钥仅在本机文件或环境中，**配置文件未加密**，不要粘贴到聊天或提交 Git。

## 仅使用 Codex 插件

不使用 Windows 辅助程序时，仍可以通过技能 / MCP 返回增强稿，再自行复制。插件运行需要 Node.js **20+**，不依赖开发用 npm 包。

```sh
codex plugin marketplace add Yangls24/prompt-spark --ref main
codex plugin add prompt-spark@prompt-spark-marketplace
```

在 Codex 中输入：

```text
$enhance-prompt 帮我写一个 Python 脚本，合并文件夹内的 CSV，并保留来源文件名。
```

MCP 工具为 `enhance_prompt`、`get_status`。支持六种场景（auto/general/writing/coding/learning/analysis）与三档强度（concise/balanced/detailed）。只调用模型 API，没有本地规则回退。

官方插件清单中的 `composerIcon` 和 `defaultPrompt` 分别提供图标和预设提示词。本次查阅的[官方公开协议](https://github.com/openai/codex/blob/main/codex-rs/app-server-protocol/src/protocol/common.rs)未提供任意按钮注册或宿主草稿替换接口，因此桌面交互由辅助程序完成。

## 开发与验证

```sh
npm ci
npm test
npm run test:desktop
npm run build
```

运行时零第三方依赖。开发依赖中的 ProseMirror 用于验证真实受控编辑器，而不是随辅助程序注入页面。浏览器测试复用本机 Playwright；可通过 `PROMPT_SPARK_PLAYWRIGHT` 指定其 `index.mjs` 绝对路径，`PROMPT_SPARK_CHROMIUM` 指定 Chromium。Windows 默认复用 `E:\CodexTools` 中已注册的环境。

测试覆盖原有 API/MCP/配置边界，以及真实 CDP → 本机模拟 API → ProseMirror 预览、写回、撤销、并发输入、切换聊天、取消、错误、附件保留和停止清理。安装脚本通过 Windows PowerShell 5.1 检查。另完成一次已有配置的真实模型 API 冒烟调用，未记录密钥或完整响应。

**验证边界：自动化编辑器测试与真实 Codex 是分开的。** 已通过 32 项单元／集成测试、17 项浏览器流程测试，并在真实 Windows Codex 中验证按钮挂接、原生尺寸与停止状态下零重叠。实际聊天草稿未因布局检查而读取或改写；真实客户端的写回与撤销仍须单独验收。

构建输出 `dist/prompt-spark-v0.2.1.zip`，包含插件、桌面辅助程序、安装脚本、源码和文档，不包含密钥、用户配置或 node_modules。

```text
.agents/plugins/marketplace.json   Codex 插件市场入口
plugin/                           MCP、技能、API 与配置
desktop/                          Windows 启动、进程核验、CDP、按钮与草稿操作
docs/desktop-preview.png           独立编辑器测试预览
tests/                            单元与 MCP 集成测试
scripts/browser-check.mjs          Chromium / CDP / ProseMirror 完整流程测试
```

## 参考与维护

桌面集成路线参考 [Codex Desktop Usage Monitor Windows](https://github.com/JiaYang-BUAA/Codex-Desktop-Usage-Monitor-Windows) 的公开方案；本项目的连接器、按钮及写回代码独立实现。另参考 [Codex Prompt Enhancer](https://github.com/sanguinesadness/codex-prompt-enhancer) 对目标变化保护的设计。引用这些项目不表示它们认可本项目。

问题与贡献见 [CONTRIBUTING.md](CONTRIBUTING.md)，数据范围见 [PRIVACY.md](PRIVACY.md)，安全报告见 [SECURITY.md](SECURITY.md)。

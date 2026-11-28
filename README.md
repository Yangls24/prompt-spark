# Prompt Spark · Codex 提示词增强

在 Codex 聊天输入区加入星光按钮：**增强提示词 → 预览 → 替换草稿 → 撤销**。使用你自己的模型 API，不自动发送消息。

v0.5.1 修复三处状态问题：输入已清空却仍显示旧结果、手动拉高窗口后留下大片空白，以及撤销提示与实际结果不一致。输入内容或所属聊天变化时清除旧预览；同一输入的重试失败仍保留可复制预览。默认展开选项与默认引用实际可获取背景的行为保持不变。

点击星光 → 自动准备附件与当前对话背景 → 查看并编辑结果 → **替换草稿**。背景仅限当前输入框所属聊天本机保存的最近最多 4 轮，可展开 **当前对话上下文** 查看实际内容、刷新或关闭引用；关闭选择在本次会话内保留。不会创建侧聊天或声称读取完整历史。

[English](README.en.md) · [下载](https://github.com/Yangls24/prompt-spark/releases/latest) · [隐私说明](PRIVACY.md) · [MIT License](LICENSE)

![统一后的增强面板，使用合成内容独立渲染](docs/refined-ui-preview.png)

本次修复与验证范围见 [v0.5.1 检查记录](docs/v0.5.1-verification.md)。

![独立 ProseMirror 兼容性测试窗口中的星光按钮和增强预览](docs/desktop-preview.png)

上图来自独立测试窗口，不是真实聊天截图。下图为已核验的 Windows Codex 工具栏局部：按钮跟随原生尺寸，正常参与布局，并采用中性灰细线图标。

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
5. 在输入框写下需求，点击发送按钮旁的星光，检查增强预览，再选择“替换草稿”。也支持在输入框内按 **Ctrl+Shift+E**。

关闭窗口若只将应用收进系统托盘，需要使用应用的“退出”，然后重新启动。后续使用星光功能时，从 **Prompt Spark - Codex** 入口打开即可。

安装路径优先为 `E:\CodexTools\Apps\PromptSpark\desktop-0.5.1`；没有该工具目录时使用 `%LOCALAPPDATA%\PromptSpark\desktop-0.5.1`。可用 `-InstallRoot "D:\Tools\PromptSpark"` 指定其他路径。

### 使用与停止

- “使用场景”“增强程度”默认可见；模式或设置修改后，点击“优化预览／重新优化”应用。仅展开、刷新或补充参考内容不额外调用模型。
- 增强稿可以继续编辑。同一输入的重新优化或请求失败会保留已有预览，空闲时可复制；原始文字、答复、附件、问题、输入框或聊天变化时则清除旧结果与背景状态，并同步字数，避免把上一份内容当作当前结果。输入为空时不调用模型或读取背景。
- 替换后，在草稿未再变化时可点击“撤销替换”。撤销成功后移除旧提示；实际失败明确显示“撤销失败”，仅目标仍未改变时允许重试。后续编辑会使撤销失效并显示原因；切换聊天后清除旧提示。
- 增强期间若源内容变化，取消并丢弃旧请求；迟到的结果、错误或背景回调不能改写新输入的界面。修改场景／强度等偏好只将同源结果标记为待更新，可复制但不能替换。按钮在处理中禁用复制与替换，提供取消及阶段提示；主要操作始终位于底部。
- 当前输入区可读取的图片预览，以及文件输入控件提供的图片／UTF-8 文本，会随草稿一起发送至已配置的模型。可取消勾选“结合当前附件”。附件读取仅限当前输入区；对话背景通过有界只读接口获取，不扫描其他聊天或窗口。
- **当前对话上下文**默认引用实际读取到的已完成用户文字与助手答复，排除工具输出和内部推理，最多 24 条／24,000 字符，明确说明遗漏或截断。缺少可靠聊天 ID、无记录或读取失败时，显示本次未引用背景；可取消勾选以只处理草稿及附件。
- 支持 PNG、JPEG、WebP、GIF 和常见纯文本文件；最多 8 个附件，图片／文件每个最多 4 MiB，文本最多 60,000 字符，合计最多 12 MiB。文件路径、远程图片地址不会被自动抓取。图片内容由支持视觉输入的模型读取；模糊或缺失内容不应被猜测。
- PDF、Word 等未支持的文件，以及只能看到条目、读不到正文的附件，会明确报告缺口。可以在面板“补充文件／图片”，或提供文本／截图。没有静默降级为忽略图片的请求。
- 普通文字及粗体、斜体等行内格式可替换为增强文本；输入区外的附件保留。内嵌引用、图片、代码块等结构化内容仍采用复制方式，避免整体替换丢失内容。禁用原因单独显示，复制成功提示不会覆盖它。
- **快速优化答复**：在模式菜单中选择，或聚焦输入框按 **Ctrl+Shift+Q**。原生提问答复框自动使用此模式。只调整措辞、标点与语序，保留原意、选项及不确定性，不补信息、不代作决定；可在面板编辑准备回复的文字，再优化预览。只替换当前答复，不自动发送，也不读取完整历史。
- 拖动窗口标题栏移动；拖动右下角调整大小。标题栏聚焦后可用方向键移动，**Alt+方向键**调整尺寸，Shift 加大步长。双击标题栏或在“选项”中点“复位窗口”恢复默认；缩小屏幕时自动限制在视口内。拉高后的尺寸作为高度上限：收起详情或清空输入后，窗口可随内容缩短，不留下额外空白；内容较多时仍可滚动。窗口位置仅保留于当前页面内存。
- 打开桌面 **Prompt Spark - Stop** 可移除按钮并停止辅助程序。它不结束 Codex；若要同时关闭本机调试端口，请正常退出 Codex，再从原来的官方入口打开。
- “本次耗时”沿用界面就绪、附件读取、对话背景、配置和模型请求的分段统计；读取范围与配置不变。既有速度测量见 [v0.5.0 记录](docs/v0.5.0-verification.md)，本次状态修复未重新执行这些测量。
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

测试覆盖 API/MCP/配置边界，以及真实 Chromium/CDP → 本机模拟 API → ProseMirror 预览、写回、撤销、并发输入、切换聊天／问题、取消、图片请求、附件缺口、快速答复、窗口拖动缩放和停止清理。本次三处修复及原生客户端验收边界见 [v0.5.1 检查记录](docs/v0.5.1-verification.md)。

**验证边界：自动化编辑器测试与真实 Codex 是分开的。** API 及浏览器流程检查的范围见版本记录。真实 Codex 已验证辅助程序挂接；未为测试改写用户当前草稿，未提供的原文件与注释不能被自动恢复。

构建输出 `dist/prompt-spark-v0.5.1.zip`，包含插件、桌面辅助程序、安装脚本、源码和文档，不包含密钥、用户配置或 node_modules。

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

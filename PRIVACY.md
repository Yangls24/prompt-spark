# 隐私与数据处理

Prompt Spark 是 **API 模式的 Codex 插件**。没有本地规则增强，也没有项目自建的账号、云端中转、统计或广告服务。

## 什么内容会发送

调用 `enhance_prompt` 时，插件将传入的待增强文本、场景、强度及增强要求发送到你配置的模型 API。插件不自行监控输入框，不自动读取聊天历史，不自动发送改写后的任务。Codex 如何保存对话和工具调用，取决于你使用的 Codex 客户端及其设置。

增强结果经 MCP 返回到 Codex 对话中。你检查后自行复制使用。API 服务商也会收到请求和相应凭证，其数据保留、训练使用、计费及跨境处理政策由该服务商决定。

## 密钥与配置

API Key 可来自 `PROMPT_SPARK_API_KEY` 环境变量或本机配置文件。Base URL、模型名称和配置路径也可通过对应环境变量指定；环境变量优先于文件。

默认文件位置：

- Windows 且存在 `E:\CodexTools`：`E:\CodexTools\Apps\PromptSpark\config.json`。
- 其他 Windows 环境：`%APPDATA%\PromptSpark\config.json`。
- macOS / Linux：`$XDG_CONFIG_HOME/prompt-spark/config.json`，未设置时为 `~/.config/prompt-spark/config.json`。

配置文件在仓库之外，但**没有额外加密**。可访问该文件或进程环境的人可能取得密钥。不要将密钥粘贴进 Codex 对话、公开问题报告或 Git 仓库。`get_status` 不返回密钥；项目不将密钥和完整输入输出写入日志。

请求直接发往配置的服务，使用 API 凭证，不依赖浏览器 Cookie。远程服务应使用 HTTPS；本机开发服务可使用允许的本地 HTTP 地址。修改 Base URL 前，请确认该服务是你信任的接收方。

## 你可以控制什么

- 只提交你希望增强的文本，并先移除不必要的个人信息。
- 选择服务、模型与配置文件，或不配置密钥；缺少密钥时插件会报告错误。
- 删除本机配置文件、清除相关环境变量，并从 Codex 卸载插件。
- 到 API 服务商控制台撤销密钥。删除配置或卸载插件不会自动撤销服务端密钥，也不会删除服务商或 Codex 已保存的数据。

API 超时、取消或本机进程退出，不保证撤回服务端已经收到的内容。项目测试使用模拟响应，未提供真实密钥时不会宣称已完成真实服务端到端验证。

安全问题报告方式见 [SECURITY.md](SECURITY.md)。

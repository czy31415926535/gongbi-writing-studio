# 共笔 Gongbi Writing Studio

共笔是一个中文人机协同写作工作台。它把开放访谈、观点确认、压力测试、资料映射、提纲、圈点修订、审校和归档放在同一个项目里。模型可以给出建议和候选正文，只有作者明确采纳后才会替换正文。

## 快速开始

需要 **Node.js 22 或更新版本**。没有第三方 JavaScript 依赖，不需要安装 ChatGPT。

    npm start

打开 http://127.0.0.1:39187/。如果这台机器同时运行旧版，可先在旧版设置中退出其本地服务；也可以在不同端口临时预览：

    npm start -- --port 39190

文章、版本和资料存于当前浏览器地址的本地存储。不同浏览器或端口不会自动同步。迁移时用 **归档 → 备份 JSON → 导入备份**。

### Windows 桌面启动器

在 Windows PowerShell 中运行：

    .\scripts\package-windows.ps1

输出放在 `release/windows/共笔`。双击 `共笔.exe`，优先以 Edge 应用窗口打开，未安装 Edge 时使用系统默认浏览器。保留 `app` 目录与启动器的相对位置。Windows 构建使用系统自带的 .NET Framework C# 编译器；运行仍需要本机已有 Node.js。

## 接入模型

1. 点右上角 **接入模型 → 添加模型**，选择服务预设或自定义。
2. 填入服务商的 **Base URL**、**Model ID** 和 **API Key**。本机 Ollama 等不要求密钥的服务可勾选「本机服务无需 Key」。
3. 保存后点 **测试连接**。测试只发送固定的简短提示，不发送文章。测试和生成可能按服务商规则计费。
4. 在模型生成对话框选择此次使用的模型。可预览和编辑提示词，点击「用所选模型生成」才会发出请求。

| 服务 | Base URL 示例 | Model ID |
| --- | --- | --- |
| [DeepSeek](https://api-docs.deepseek.com/api/create-chat-completion/) | `https://api.deepseek.com` | `deepseek-flash` |
| [通义千问 / 阿里云百炼](https://help.aliyun.com/en/model-studio/compatibility-of-openai-with-dashscope) | `https://dashscope.aliyuncs.com/compatible-mode/v1`（可改控制台给出的工作空间或地域地址） | `qwen-plus` |
| [Kimi](https://platform.kimi.com/docs/api/chat) | `https://api.moonshot.cn/v1` | `kimi-k3.1-pro` |
| [OpenRouter](https://openrouter.ai/docs/api_reference/overview) | `https://openrouter.ai/api/v1` | 从服务商复制所选模型的完整 ID |
| [Ollama](https://docs.ollama.com/api/openai-compatibility) | `http://127.0.0.1:11434/v1` | 用 `ollama list` 查看已经安装的模型 |
| 自定义接口 | 服务商提供的 HTTPS Base URL 或本机回环地址 | 服务商提供的精确 ID |

这里的「兼容」指 **OpenAI 风格的 Chat Completions HTTP 协议**（`POST /chat/completions`，可选 Bearer Key），不包括只提供其他原生协议的端点。有些兼容模型不支持 `response_format`；此时关闭「使用服务商的 JSON 模式」。圈点仍要求模型产出建议和候选正文两部分，解析失败不会替换原文。

### 密钥与线上部署

- 本地服务默认只监听回环地址。HTTPS 用于外部地址，HTTP 仅允许本机回环。应用不跟随上游重定向。
- 密钥不会进入浏览器存储、项目 JSON、输出日志或源码仓库。桌面版默认只在当前服务进程中保留；主动勾选「记住」才用 Windows DPAPI 为当前账户加密。浏览器版不会读取其他应用（包括 Harness）的登录令牌。
- 自托管可以不给模型配置，照常使用离线编辑、资料、版本与手动回填。请勿把本机服务暴露到公网。
- 在线 Worker 的 API 路由需要受保护的站点身份边界。ChatGPT Sites 的访问范围保持私有，访客在网页中不能注册上游端点或上传 Key。请在生产环境秘密变量 `MODEL_PROFILES_JSON` 中配置并重新部署；旧版 `DEEPSEEK_API_KEY` 仍可作为兼容回退。下例只有占位符：

```json
[
  {"id": "writing", "name": "写作模型", "baseUrl": "https://api.deepseek.com", "model": "deepseek-flash", "apiKey": "<在部署控制台设置>", "jsonMode": true},
  {"id": "review", "name": "审校模型", "baseUrl": "https://dashscope.aliyuncs.com/compatible-mode/v1", "model": "qwen-plus", "apiKey": "<在部署控制台设置>"}
]
```

线上接口须使用公开域名的 HTTPS 服务；本机 Ollama 配置仅用于桌面或本机版。Worker 同源校验默认使用请求地址的 origin；如部署平台内部重写地址，可设置固定的 `MODEL_APP_ORIGIN`（例如 `https://writing.example.com`），不要接受客户端指定 origin。

## 写作和验收

- 先记录访谈和作者观点，按需做压力测试、核验原始资料，再绑定出处与提纲。
- 圈点生成结果先进入候选区，只有「采纳替换」才修改选段，并自动保留修改前版本。
- 在「版本历史」比较或恢复全文。归档支持正文和过程附录 Markdown、以及包含历史的项目 JSON。

    npm test
    npm run build:worker

测试使用模拟模型和本机回环，不需要真实 Key，不会调用外部模型。构建生成 `dist/server/index.js`。发布到 Sites 时，需要在自己的工作区绑定站点并生成对应的 `.openai/hosting.json`；GitHub 的源码包不包含任何私人站点 ID、聊天材料或草稿。

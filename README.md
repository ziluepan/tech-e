# Tech-E

Tech-E 是一个基于 Next.js 16 的英文学习应用。用户输入一段英文后，系统会先纠正明显语法问题，再输出适合学习的句型、词块解释、连读标注，并尝试生成可播放的语音。

## 功能

- 输入一段英文，返回纠错后的文本。
- 提取可复用的高频句型，而不是只给抽象语法术语。
- 提取值得记忆的词块和短语，并给出中文解释。
- 输出面向学习者的连读/弱读标注，便于跟读和听辨。
- 通过 `/api/tts` 生成音频，支持在页面内直接播放。

## 技术栈

- Next.js 16
- React 19
- TypeScript
- Vitest
- Playwright
- OpenAI TTS
- OpenAI Responses API 或 Google Gemini（用于真实分析）

## 分析提供方

项目支持三种文本分析提供方：

- `mock`：默认值，适合本地开发和测试，不依赖外部模型。
- `openai`：通过 OpenAI Responses API 返回结构化分析结果。
- `google`：通过 Gemini `generateContent` 返回结构化分析结果。

音频生成目前固定走 OpenAI TTS。即使你使用 `mock` 分析器，如果没有配置 `OPENAI_API_KEY`，页面上的分析仍可用，但音频区域会显示不可用。

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

按需修改 `.env`：

| 变量名 | 说明 | 是否必填 |
| --- | --- | --- |
| `ANALYSIS_PROVIDER` | `mock`、`openai`、`google` 之一 | 否 |
| `OPENAI_API_KEY` | OpenAI API Key，TTS 必需，OpenAI 分析也必需 | 使用 OpenAI 时必填 |
| `OPENAI_ANALYSIS_MODEL` | OpenAI 分析模型名 | 否 |
| `OPENAI_API_BASE_URL` | OpenAI 通用 Base URL | 否 |
| `OPENAI_ANALYSIS_API_BASE_URL` | 单独覆盖分析接口的 Base URL | 否 |
| `OPENAI_TTS_API_BASE_URL` | 单独覆盖 TTS 接口的 Base URL | 否 |
| `OPENAI_TTS_MODEL` | TTS 模型，默认 `gpt-4o-mini-tts` | 否 |
| `OPENAI_TTS_VOICE` | TTS 音色，默认 `alloy` | 否 |
| `GOOGLE_API_KEY` | Gemini API Key | 使用 Google 分析时必填 |
| `GOOGLE_ANALYSIS_MODEL` | Gemini 模型名 | 否 |
| `GOOGLE_API_BASE_URL` | Gemini Base URL | 否 |

### 3. 启动开发环境

```bash
pnpm dev
```

浏览器打开 `http://localhost:3000`。

## 可用脚本

```bash
pnpm dev
pnpm build
pnpm start
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
```

## API

### `POST /api/analyses`

请求体：

```json
{
  "text": "I want to pick it up and take it away."
}
```

返回内容包括：

- `input.originalText`
- `input.correctedText`
- `patterns`
- `vocabulary`
- `connectedSpeech`

输入文本为空或超过 2000 字符时会返回 `400`。

### `POST /api/tts`

请求体：

```json
{
  "text": "I want to pick it up and take it away."
}
```

成功时返回 `audio/mpeg`。未配置或上游失败时会返回统一错误，不暴露提供方细节。

## 目录结构

```text
src/app
src/app/api
src/lib/analysis
src/lib/openai
src/lib/tts
src/lib/validation
tests/unit
tests/integration
tests/e2e
```

## 测试

项目已经包含：

- 单元测试：分析逻辑与 provider 行为
- 集成测试：`/api/analyses` 与 `/api/tts`
- E2E：完整输入、分析和音频播放流程

## 适用场景

这个项目适合继续向两个方向演进：

- 作为英文学习工具，继续增强分析质量、账号体系和学习记录。
- 作为结构化 LLM 输出样例项目，继续扩展更多 provider、缓存和配额控制。

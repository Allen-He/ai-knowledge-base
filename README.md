# AI知识库系统

## 项目简介

这是一个基于Next.js构建的AI知识库系统，实现了检索增强生成（RAG）功能。该系统能够处理PDF文档，将其转换为向量嵌入，并根据用户问题进行语义搜索，然后结合大语言模型提供精准的回答。

### 主要功能
- PDF文档处理与向量化存储
- 基于语义相似度的文档检索
- 集成大语言模型进行智能问答
- 流式响应，提升用户体验
- 可配置的相关性阈值和检索数量

## 安装依赖

项目使用pnpm进行依赖管理，请确保您已安装pnpm。

```bash
# 安装项目依赖
pnpm install
```

## 启动项目

### 开发环境

```bash
# 启动开发服务器
pnpm dev
```

开发服务器默认运行在 http://localhost:3000

### 生产环境

```bash
# 构建生产版本
pnpm build

# 启动生产服务器
pnpm start
```

## 配置环境变量

项目需要以下环境变量配置，请在项目根目录创建`.env`文件并填写相应的值：

```env
# 大语言模型API端点
LLM_ENDPOINT=https://api.moonshot.cn/v1/chat/completions

# 大语言模型名称
LLM_MODEL=moonshot-v1-8k

# API密钥
DEEPSEEK_API_KEY=your_api_key_here

# 大语言模型请求超时时间（毫秒）
LLM_TIMEOUT_MS=30000

# 相关性阈值，用于过滤检索结果
RELEVANCE_THRESHOLD=0.5

# 最大检索数量
RELEVANCE_TOP_NUM=5
```

### 环境变量说明
- `LLM_ENDPOINT`: 大语言模型的API地址
- `LLM_MODEL`: 使用的模型名称
- `DEEPSEEK_API_KEY`: 访问API所需的密钥
- `LLM_TIMEOUT_MS`: API请求的超时时间
- `RELEVANCE_THRESHOLD`: 向量相似度的阈值，高于此值的文档才会被视为相关
- `RELEVANCE_TOP_NUM`: 最多返回的相关文档数量

## 项目结构

```
├── src/
│   ├── app/            # Next.js应用主目录
│   │   ├── api/        # API路由
│   │   ├── components/ # 组件
│   │   └── page.tsx    # 主页面
│   ├── data/           # 数据目录
│   │   ├── embeddings/ # 向量嵌入数据
│   │   └── sources/    # 源文档
│   └── utils/          # 工具函数
│       ├── history.ts  # 会话历史管理
│       ├── llm.ts      # 大语言模型调用
│       └── rag.ts      # RAG相关功能
├── public/             # 静态资源
└── .env                # 环境变量配置
```

## 技术栈

- **前端框架**: Next.js 16
- **UI库**: React 19
- **样式**: Tailwind CSS 4
- **语言**: TypeScript
- **文档处理**: pdf-parse
- **向量嵌入**: nomic-embed-text (通过本地API调用)
- **大语言模型**: moonshot-v1-8k（通过环境变量配置）

const LLM_ENDPOINT = process.env.LLM_ENDPOINT as string;
const LLM_MODEL = process.env.LLM_MODEL as string;
const LLM_TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS as string);


async function fetchWithTimeout(url: string, options = {}, timeout = LLM_TIMEOUT_MS) {
  const controller = new AbortController();

  const timeoutId = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    return response;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") throw new Error("请求超时，请稍候重试");
    throw err;
  }
}

export async function callLLM(messages: object[], callback: (delta: string) => void) {
  const requestBody = {
    model: LLM_MODEL,
    messages,
    stream: true, // 统一使用流式
  };

  const response = await fetchWithTimeout(LLM_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok)
    throw new Error(
      `模型请求失败☹️：${response.status} : ${response.statusText}`
    );

  // 流式返回
  const reader = response.body?.getReader();
  const decoder = new TextDecoder("utf-8");

  let fullResponse = ""; // 用于存储模型这一次的完整回复

  while (true) {
    const { done, value } = await reader?.read() || {};
    if (done) break;
    // 对二进制数据进行解码
    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split("\n").filter((line) => line.trim());

    for (const line of lines) {
      // 针对流式返回的信息，做一些额外的操作
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6);
      if (jsonStr === "[DONE]") continue;

      try {
        const data = JSON.parse(jsonStr);
        const delta = data.choices?.[0]?.delta;

        if (delta?.content) {
          // 进入此分支，说明模型返回的是文本内容
          fullResponse += delta.content;
          callback?.(delta.content);
        }
      } catch (e: any) {
        console.log(jsonStr)
        console.error("JSON解析失败：", e.message);
      }
    }
  }
  return fullResponse;
}

export async function getEmbedding(text: string) {
  // 调用 nomic-embed-text 模型实现嵌入操作
  const res = await fetch("http://localhost:11434/api/embeddings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "nomic-embed-text",
      prompt: text,
    }),
  });
  const result = await res.json();
  return result.embedding;
}

import { NextRequest, NextResponse } from 'next/server';
import { callLLM } from '../../../utils/llm';
import { loadCachedEmbeddings, searchByEmbedding } from '../../../utils/rag';
import { conversations } from '../../../utils/history';

export async function POST(request: NextRequest) {
  try {
    // 获取外挂知识库的向量数据库
    const embeddings = await loadCachedEmbeddings();
    // 获取用户的问题
    const { question } = await request.json();
    if (!question) {
      return NextResponse.json({ error: '问题不能为空' }, { status: 400 });
    }
    // 检索向量数据库
    const relevantRes = await searchByEmbedding(question, embeddings);

    // 设置 Server-Sent-Events 流（SSE）
    const responseStream = new TransformStream();
    const writer = responseStream.writable.getWriter();
    const encoder = new TextEncoder();

    const writeToStream = async (chunk: string) => {
      await writer.write(encoder.encode(`${JSON.stringify({ response: chunk })}\n`));
    };

    let userMessage = question;

    if (relevantRes.length > 0) {
      console.log('文档得分: ')
      console.log(`[${relevantRes.map((doc: any) => doc.score.toFixed(3)).join(', ')}]`);

      const relevantContent = relevantRes.map((doc: any) => doc.content).join('\n\n');

      userMessage = `
[系统提示]：
你是一个智能的AI知识库助手，请基于以下资料回答用户的问题。

[资料内容]：
${relevantContent}

[用户问题]：
${question}
      `;
    }
    const messages = [...conversations, { role: 'user', content: userMessage }];

    try {
      // 直接调用LLM
      const response = await callLLM(messages, writeToStream);
      // 记录会话
      conversations.push(
        { role: 'user', content: question },
        { role: 'assistant', content: typeof response === 'string' ? response : JSON.stringify(response) }
      );
    } catch (err) {
      console.error('LLM调用失败：', err);
    }

    (conversations.length > 20) && conversations.splice(0, conversations.length - 20);

    return new Response(responseStream.readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    console.error('处理请求时出错:', error);
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 });
  }
}
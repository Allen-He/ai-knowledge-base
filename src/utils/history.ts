// 快捷支持上下文：拿一个数组来存储会话的历史记录，之后每一次会将历史会话记录一同发给大模型
export const conversations: {role: string; content: string; tool_calls?: any[]}[] = [];

import { NextResponse } from 'next/server';
import { conversations } from '../../../utils/history';

export async function POST() {
  conversations.length = 0;
  return NextResponse.json({
    message: '对话历史已经清空',
  });
}
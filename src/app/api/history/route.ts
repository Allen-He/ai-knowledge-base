import { NextResponse } from 'next/server';
import { conversations } from '../../../utils/history';

export async function GET() {
  return NextResponse.json({
    conversations,
  });
}
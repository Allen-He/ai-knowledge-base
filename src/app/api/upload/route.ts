import { NextRequest, NextResponse } from 'next/server';
import { saveUploadedPdf } from '../../../utils/rag';

export async function POST(request: NextRequest) {
  try {
    // 获取表单数据
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: '未找到文件' }, { status: 400 });
    }
    
    // 检查文件类型
    if (!file.type.includes('pdf')) {
      return NextResponse.json({ error: '仅支持PDF文件' }, { status: 400 });
    }
    
    // 检查文件大小（限制为10MB）
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: '文件大小不能超过10MB' }, { status: 400 });
    }
    
    // 将File对象转换为Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // 保存文件并生成向量
    await saveUploadedPdf(buffer, file.name);
    
    return NextResponse.json({
      success: true,
      message: '文件上传成功，向量已生成',
      fileName: file.name
    });
  } catch (error) {
    console.error('文件上传失败:', error);
    return NextResponse.json(
      { error: '文件上传失败，请稍后再试' }, 
      { status: 500 }
    );
  }
}
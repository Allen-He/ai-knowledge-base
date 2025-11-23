import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import { getEmbedding } from './llm';

// 相似度阀值
const RELEVANCE_THRESHOLD = Number(process.env.RELEVANCE_THRESHOLD as string);
// 检索上限
const RELEVANCE_TOP_NUM = Number(process.env.RELEVANCE_TOP_NUM as string);

// 目录配置
const PDF_DIR = path.join(process.cwd(), 'src/data/sources');
const EMBEDDING_DIR = path.join(process.cwd(), 'src/data/embeddings');

// 确保目录存在
if (!fs.existsSync(PDF_DIR)) {
  fs.mkdirSync(PDF_DIR, { recursive: true });
}
if (!fs.existsSync(EMBEDDING_DIR)) {
  fs.mkdirSync(EMBEDDING_DIR, { recursive: true });
}

interface Paragraph {
  id: string;
  content: string;
  embedding?: number[];
}

interface EmbeddedItem extends Paragraph {
  embedding: number[];
  score?: number;
}

/**
 * 处理单个PDF文件并生成向量
 */
export async function processPdfFile(pdfPath: string): Promise<EmbeddedItem[]> {
  // 1. 加载PDF文件
  const buffer = fs.readFileSync(pdfPath);
  const data = await pdfParse(buffer);
  const fileName = path.basename(pdfPath, '.pdf');

  // 2. 对文档进行切割
  const paragraphs = data.text
    .split(/\n\s*\n/)
    .map((text: string, idx: number) => ({
      id: `${fileName}-chunk-${idx}`,
      content: text.trim(),
    }))
    .filter((p: Paragraph) => p.content.length > 20);

  // 3. 将每一块转换为向量
  const withEmbedding: EmbeddedItem[] = [];
  for (const p of paragraphs) {
    try {
      const embedding = await getEmbedding(p.content);
      withEmbedding.push({
        ...p,
        embedding,
      });
    } catch (error) {
      console.error(`处理段落失败: ${p.id}`, error);
    }
  }

  // 4. 存储到对应的向量文件
  const embeddingPath = path.join(EMBEDDING_DIR, `${fileName}.json`);
  fs.writeFileSync(
    embeddingPath,
    JSON.stringify(withEmbedding, null, 2),
    'utf8'
  );

  console.log(
    `生成了 ${withEmbedding.length} 条段落嵌入，并已缓存到 ${embeddingPath}`
  );

  return withEmbedding;
}

/**
 * 为指定的PDF文件生成向量
 */
export async function generateEmbeddingsForPdf(fileName: string): Promise<EmbeddedItem[]> {
  const pdfPath = path.join(PDF_DIR, fileName);
  if (!fs.existsSync(pdfPath)) {
    throw new Error(`PDF文件不存在: ${fileName}`);
  }
  return await processPdfFile(pdfPath);
}

/**
 * 处理所有PDF文件
 */
export async function processAllPdfs(): Promise<EmbeddedItem[]> {
  const pdfFiles = fs.readdirSync(PDF_DIR).filter(file => file.endsWith('.pdf'));
  
  // 如果没有PDF文件，创建一个空数组
  if (pdfFiles.length === 0) {
    return [];
  }

  // 处理每个PDF文件
  const allEmbeddings: EmbeddedItem[] = [];
  for (const pdfFile of pdfFiles) {
    try {
      const embeddings = await processPdfFile(path.join(PDF_DIR, pdfFile));
      allEmbeddings.push(...embeddings);
    } catch (error) {
      console.error(`处理PDF文件失败: ${pdfFile}`, error);
    }
  }

  return allEmbeddings;
}

// 并发加载所有向量文件
export async function loadCachedEmbeddings(): Promise<EmbeddedItem[]> {
  try {
    const embeddingFiles = fs.readdirSync(EMBEDDING_DIR).filter(file => file.endsWith('.json'));
    
    // 如果没有向量文件，尝试处理所有PDF文件
    if (embeddingFiles.length === 0) {
      return await processAllPdfs();
    }

    // 并发读取所有向量文件
    const filePromises = embeddingFiles.map(file => {
      const filePath = path.join(EMBEDDING_DIR, file);
      return new Promise<EmbeddedItem[]>((resolve, reject) => {
        fs.readFile(filePath, 'utf8', (err, data) => {
          if (err) {
            console.error(`读取向量文件失败: ${file}`, err);
            resolve([]); // 出错时返回空数组，不影响整体处理
          } else {
            try {
              resolve(JSON.parse(data));
            } catch (parseErr) {
              console.error(`解析向量文件失败: ${file}`, parseErr);
              resolve([]);
            }
          }
        });
      });
    });

    // 等待所有文件读取完成
    const results = await Promise.all(filePromises);
    // 合并所有向量数据
    return results.flat();
  } catch (error) {
    console.error('加载向量文件失败', error);
    // 尝试重新处理所有PDF文件
    return await processAllPdfs();
  }
}

/**
 * 余弦相似度计算
 * @param vecA
 * @param vecB
 * @returns
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  const dot = vecA.reduce((sum, val, i) => sum + val * vecB[i], 0);
  const normA = Math.sqrt(vecA.reduce((sum, val) => sum + val * val, 0));
  const normB = Math.sqrt(vecB.reduce((sum, val) => sum + val * val, 0));
  return dot / (normA * normB);
}

/**
 * 搜索与查询最相关的文档段落
 * @param query 用户的问题
 * @param embeddings 向量知识库
 */
export async function searchByEmbedding(query: string, embeddings: EmbeddedItem[]): Promise<EmbeddedItem[]> {
  // 1. 将用户的问题也转为向量的形式
  const queryEmbedding = await getEmbedding(query);

  // 2. 计算每个段落与查询的相似度
  const scored = embeddings.map((chunk) => {
    const score = cosineSimilarity(queryEmbedding, chunk.embedding);
    return { ...chunk, score };
  });

  // 3.过滤出分数大于等于阈值的项，然后按相似度排序并返回前 N 项
  return scored.filter(it => it.score >= RELEVANCE_THRESHOLD).sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, RELEVANCE_TOP_NUM);
}

/**
 * 保存上传的PDF文件
 */
export async function saveUploadedPdf(fileBuffer: Buffer, fileName: string): Promise<void> {
  // 生成唯一的文件名，避免覆盖
  let uniqueFileName = fileName;
  let counter = 1;
  const baseName = path.basename(fileName, '.pdf');
  const extension = path.extname(fileName);
  
  while (fs.existsSync(path.join(PDF_DIR, uniqueFileName))) {
    uniqueFileName = `${baseName}_${counter}${extension}`;
    counter++;
  }
  
  // 保存文件
  fs.writeFileSync(path.join(PDF_DIR, uniqueFileName), fileBuffer);
  
  // 立即生成向量
  await processPdfFile(path.join(PDF_DIR, uniqueFileName));
}

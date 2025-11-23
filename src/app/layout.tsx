import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI知识库助手",
  description: "基于Next.js的AI知识库助手，支持PDF文档检索和工具调用",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.ReactElement {
  return (
    <html lang="zh-CN">
      <body>
        {children}
      </body>
    </html>
  );
}

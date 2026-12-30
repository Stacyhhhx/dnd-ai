import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '龙匣纪元 · D&D 5e AI 自主跑团',
  description:
    '遵循 D&D 5e 规则的 AI 地下城主自主跑团网页应用：自由创建角色卡、交互式掷骰检定事件节点，与 AI DM 共创奇幻冒险。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased selection:bg-[#d4a359]/30 selection:text-[#f8ebd2]">
        {children}
      </body>
    </html>
  );
}

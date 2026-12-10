import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '互换性与测量技术 · 3D 自由试错虚仿实验平台',
    template: '%s | 航发精密计量虚仿实验台',
  },
  description:
    '基于 Three.js + MeshBVH 与 GB/T 1800.1/307.1 计量核构建的大学生《互换性与测量技术》全真 3D 虚拟仿真实验平台。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}

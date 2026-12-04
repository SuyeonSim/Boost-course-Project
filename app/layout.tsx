import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "취업 상황판",
  description: "사람인 공고 평가 결과와 지원 상태",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}

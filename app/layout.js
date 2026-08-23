import "./globals.css";

export const metadata = {
  title: "NEON BASTION — 네온 성채",
  description: "전선을 설계하고 성채를 지키는 브라우저 타워 디펜스 게임",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07111f",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        {children}
        <script defer src="/_vercel/insights/script.js" />
      </body>
    </html>
  );
}

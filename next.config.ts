import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 相手の画面は /join に移した。配ったリンクを壊さないよう旧パスを転送する。
  // 招待コードはURLのフラグメントにあり、ブラウザは転送先にもそのまま引き継ぐ。
  redirects() {
    return [{ source: "/hospital", destination: "/join", permanent: false }];
  },
  // Windows からの Cloud Run ソースデプロイ時に非ASCIIファイル名が文字化けし
  // Container import failed となるため、実ファイルは ASCII 名で格納し日本語パスも互換リライトする。
  rewrites() {
    return [
      {
        source: '/protocols/緊急度判定プロトコル Ver\\.3救急受診ガイド\\.pdf',
        destination: '/protocols/fdma-triage-protocol-v3-guide.pdf',
      },
      {
        source:
          '/protocols/%E7%B7%8A%E6%80%A5%E5%BA%A6%E5%88%A4%E5%AE%9A%E3%83%97%E3%83%AD%E3%83%88%E3%82%B3%E3%83%AB%20Ver\\.3%E6%95%91%E6%80%A5%E5%8F%97%E8%A8%BA%E3%82%AC%E3%82%A4%E3%83%89\\.pdf',
        destination: '/protocols/fdma-triage-protocol-v3-guide.pdf',
      },
      {
        source: '/protocols/緊急度判定プロトコル Ver\\.3電話相談\\.pdf',
        destination: '/protocols/fdma-triage-protocol-v3-phone.pdf',
      },
      {
        source:
          '/protocols/%E7%B7%8A%E6%80%A5%E5%BA%A6%E5%88%A4%E5%AE%9A%E3%83%97%E3%83%AD%E3%83%88%E3%82%B3%E3%83%AB%20Ver\\.3%E9%9B%BB%E8%A9%B1%E7%9B%B8%E8%AB%87\\.pdf',
        destination: '/protocols/fdma-triage-protocol-v3-phone.pdf',
      },
    ];
  },
  // 開発サーバーを同じLANの別の端末から開くときのホスト名（scripts/dev.mjs が設定する）。本番の動作は変わらない。
  allowedDevOrigins: process.env.EB_ALLOWED_DEV_ORIGINS?.split(",")
    .map((host) => host.trim())
    .filter(Boolean),
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: [
    "@google-cloud/text-to-speech",
    "@google-cloud/speech",
    "@google-cloud/firestore",
    "@google-cloud/tasks",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

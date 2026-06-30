import { BrandLogo } from "@/components/brand-logo";

export default function Loading() {
  return (
    <main className="loading-screen">
      <BrandLogo size="large" />
      <div className="loading-stack">
        <div className="loading-line wide" />
        <div className="loading-line" />
        <div className="loading-line short" />
        <div className="loading-grid">
          <div className="loading-card" />
          <div className="loading-card" />
        </div>
      </div>
    </main>
  );
}

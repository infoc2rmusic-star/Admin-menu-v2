import Image from "next/image";

type BrandLogoSize = "small" | "medium" | "large" | "hero";

export function BrandLogo({ size = "small", className = "" }: { size?: BrandLogoSize; className?: string }) {
  const classes = ["brand-logo", `brand-logo-${size}`, className].filter(Boolean).join(" ");
  const imageSizes = size === "hero" ? "(max-width: 820px) 70vw, 270px" : size === "large" ? "90px" : size === "medium" ? "54px" : "46px";

  return (
    <Image
      alt="C2R Music"
      className={classes}
      height={1024}
      priority={size === "hero"}
      sizes={imageSizes}
      src="/brand/c2r-neon-sign-logo.png"
      width={1024}
    />
  );
}

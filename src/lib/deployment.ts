export const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.c2rmusic.app";
export const deploymentServerIp = process.env.NEXT_PUBLIC_SERVER_IP || "Not configured";

export function getDisplayHost(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url.replace(/^https?:\/\//, "");
  }
}

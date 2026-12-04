import { NextResponse } from "next/server";

interface LinkMetadataResponse {
  url: string;
  linkKind: "video" | "image" | "bookmark";
  title: string;
  description: string;
  domain: string;
  favicon: string | null;
  image: string | null;
  embedUrl: string | null;
  provider: string | null;
  fallback?: boolean;
}

const IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i;

function isDisallowedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  // Block private IPv4 ranges
  const ipv4 = lower.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

function extractYouTubeId(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const vParam = parsed.searchParams.get("v");
    if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) return vParam;
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (
      (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") &&
      parts[1] &&
      /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])
    ) {
      return parts[1];
    }
  }
  return null;
}

function extractVimeoId(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = parsed.pathname.match(/\/(?:video\/)?(\d{5,15})/);
    return match ? match[1] : null;
  }
  return null;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .trim();
}

function extractMetaTag(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const patterns = [
      new RegExp(
        `<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`,
        "i"
      ),
      new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`,
        "i"
      ),
    ];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) {
        return decodeHtmlEntities(match[1]);
      }
    }
  }
  return null;
}

function extractTitleTag(html: string): string | null {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1] ? decodeHtmlEntities(match[1]) : null;
}

function extractFavicon(html: string, baseUrl: URL): string | null {
  const patterns = [
    /<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*icon[^"']*["']/i,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      try {
        return new URL(match[1], baseUrl).toString();
      } catch {
        return null;
      }
    }
  }
  return `${baseUrl.origin}/favicon.ico`;
}

function resolveMaybeRelativeUrl(
  candidate: string | null,
  baseUrl: URL
): string | null {
  if (!candidate) return null;
  try {
    const resolved = new URL(candidate, baseUrl);
    if (resolved.protocol === "http:" || resolved.protocol === "https:") {
      return resolved.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let body: { url?: string };
  try {
    body = (await request.json()) as { url?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  let rawUrl = typeof body.url === "string" ? body.url.trim() : "";
  if (!rawUrl) {
    return NextResponse.json({ error: "Please enter a URL." }, { status: 400 });
  }
  if (!/^https?:\/\//i.test(rawUrl)) {
    rawUrl = `https://${rawUrl}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json(
      { error: "Please enter a valid http or https URL." },
      { status: 400 }
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return NextResponse.json(
      { error: "Only HTTP and HTTPS links are supported." },
      { status: 400 }
    );
  }

  if (isDisallowedHost(parsed.hostname)) {
    return NextResponse.json(
      { error: "Private or local network URLs cannot be previewed." },
      { status: 400 }
    );
  }

  const domain = parsed.hostname.replace(/^www\./, "");
  const normalizedUrl = parsed.toString();

  // 1. YouTube
  const youtubeId = extractYouTubeId(parsed);
  if (youtubeId) {
    let title = "YouTube Video";
    let author = "YouTube";
    const thumbnail = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;

    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(normalizedUrl)}&format=json`,
        { signal: AbortSignal.timeout(4000) }
      );
      if (oembedRes.ok) {
        const data = (await oembedRes.json()) as {
          title?: string;
          author_name?: string;
        };
        if (data.title) title = data.title;
        if (data.author_name) author = data.author_name;
      }
    } catch {
      // Fallback to basic YouTube card
    }

    const result: LinkMetadataResponse = {
      url: normalizedUrl,
      linkKind: "video",
      title,
      description: author,
      domain,
      favicon: "https://www.youtube.com/favicon.ico",
      image: thumbnail,
      embedUrl: `https://www.youtube.com/embed/${youtubeId}`,
      provider: "YouTube",
    };
    return NextResponse.json(result, { status: 200 });
  }

  // 2. Vimeo
  const vimeoId = extractVimeoId(parsed);
  if (vimeoId) {
    let title = "Vimeo Video";
    let description = "Vimeo";
    let thumbnail: string | null = null;

    try {
      const oembedRes = await fetch(
        `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(normalizedUrl)}`,
        { signal: AbortSignal.timeout(4000) }
      );
      if (oembedRes.ok) {
        const data = (await oembedRes.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
        };
        if (data.title) title = data.title;
        if (data.author_name) description = data.author_name;
        if (data.thumbnail_url) thumbnail = data.thumbnail_url;
      }
    } catch {
      // Fallback to basic Vimeo card
    }

    const result: LinkMetadataResponse = {
      url: normalizedUrl,
      linkKind: "video",
      title,
      description,
      domain,
      favicon: "https://vimeo.com/favicon.ico",
      image: thumbnail,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
      provider: "Vimeo",
    };
    return NextResponse.json(result, { status: 200 });
  }

  // 3. Direct image URL by extension
  if (IMAGE_EXTENSIONS.test(parsed.pathname)) {
    const fileName = parsed.pathname.split("/").pop() || "Image";
    const result: LinkMetadataResponse = {
      url: normalizedUrl,
      linkKind: "image",
      title: fileName,
      description: domain,
      domain,
      favicon: null,
      image: normalizedUrl,
      embedUrl: null,
      provider: null,
    };
    return NextResponse.json(result, { status: 200 });
  }

  // 4. Fetch remote URL to inspect Content-Type and OpenGraph tags
  try {
    const response = await fetch(normalizedUrl, {
      signal: AbortSignal.timeout(5000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; InkfolioBot/1.0; +https://inkfolio.app)",
        Accept: "text/html,application/xhtml+xml,image/*,*/*;q=0.8",
      },
      redirect: "follow",
    });

    const contentType = response.headers.get("content-type") || "";
    if (contentType.startsWith("image/")) {
      const fileName = parsed.pathname.split("/").pop() || "Image";
      const result: LinkMetadataResponse = {
        url: normalizedUrl,
        linkKind: "image",
        title: fileName,
        description: domain,
        domain,
        favicon: null,
        image: normalizedUrl,
        embedUrl: null,
        provider: null,
      };
      return NextResponse.json(result, { status: 200 });
    }

    if (!response.ok || !contentType.includes("text/html")) {
      throw new Error(`HTTP ${response.status}`);
    }

    const rawHtml = await response.text();
    const html = rawHtml.slice(0, 200_000);

    const ogTitle =
      extractMetaTag(html, ["og:title", "twitter:title"]) ||
      extractTitleTag(html) ||
      domain;
    const ogDescription =
      extractMetaTag(html, ["og:description", "twitter:description", "description"]) ||
      normalizedUrl;
    const ogImage = resolveMaybeRelativeUrl(
      extractMetaTag(html, ["og:image", "twitter:image", "twitter:image:src"]),
      parsed
    );
    const favicon = extractFavicon(html, parsed);

    const result: LinkMetadataResponse = {
      url: normalizedUrl,
      linkKind: "bookmark",
      title: ogTitle,
      description: ogDescription,
      domain,
      favicon,
      image: ogImage,
      embedUrl: null,
      provider: null,
    };
    return NextResponse.json(result, { status: 200 });
  } catch {
    const fallbackResult: LinkMetadataResponse = {
      url: normalizedUrl,
      linkKind: "bookmark",
      title: domain,
      description: normalizedUrl,
      domain,
      favicon: `${parsed.origin}/favicon.ico`,
      image: null,
      embedUrl: null,
      provider: null,
      fallback: true,
    };
    return NextResponse.json(fallbackResult, { status: 200 });
  }
}

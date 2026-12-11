import { createServerFn } from "@tanstack/react-start";
import { fetchPageByHandle } from "@/lib/shopify";

export interface ShopifyPageResult {
  id: string;
  title: string;
  handle: string;
  body: string;
  bodySummary: string;
  seo: { title?: string; description?: string } | null;
  updatedAt: string;
}

// Fallback: scrape the myshopify.com public domain when the Storefront API
// token doesn't have the `unauthenticated_read_content` scope.
// We deliberately avoid the custom domain (hoverboardbrasil.com.br) because
// it points to this storefront rather than Shopify.
const SCRAPE_DOMAIN = "https://evubnd-kg.myshopify.com";

function extractMeta(html: string, name: string): string | undefined {
  const re = new RegExp(
    `<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`,
    "i",
  );
  return html.match(re)?.[1];
}

function extractTitle(html: string): string | undefined {
  const m = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return m?.[1]?.replace(/\s*[–|-]\s*Hoverboard.*$/i, "").trim();
}

function extractPageBody(html: string): string {
  const patterns = [
    /<div[^>]+class=["'][^"']*\brte\b[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*(?:<\/div>|<\/section>|<\/article>)/i,
    /<div[^>]+class=["'][^"']*page__content[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/i,
    /<article[^>]*>([\s\S]*?)<\/article>/i,
    /<main[^>]*>([\s\S]*?)<\/main>/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1] && m[1].trim().length > 50) return m[1];
  }
  return "";
}

async function scrapeShopifyPage(handle: string): Promise<ShopifyPageResult | null> {
  try {
    const res = await fetch(`${SCRAPE_DOMAIN}/pages/${encodeURIComponent(handle)}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; HoverboardBrasil/1.0)",
        Accept: "text/html",
      },
      redirect: "follow",
    });
    if (!res.ok) return null;
    const html = await res.text();
    const body = extractPageBody(html);
    if (!body) return null;
    const title =
      extractMeta(html, "og:title") || extractTitle(html) || handle;
    const description =
      extractMeta(html, "og:description") || extractMeta(html, "description") || "";
    return {
      id: handle,
      title,
      handle,
      body,
      bodySummary: description,
      seo: { title, description },
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn("[scrapeShopifyPage] failed:", (err as Error)?.message);
    return null;
  }
}

export const getShopifyPageByHandle = createServerFn({ method: "GET" })
  .inputValidator((data: { handle: string }) => {
    if (!data?.handle || typeof data.handle !== "string") {
      throw new Error("handle is required");
    }
    return { handle: data.handle };
  })
  .handler(async ({ data }): Promise<ShopifyPageResult | null> => {
    // 1) Preferred: Storefront API (needs `unauthenticated_read_content`).
    try {
      const page = await fetchPageByHandle(data.handle);
      if (page) {
        return {
          id: page.id,
          title: page.title,
          handle: page.handle,
          body: page.body || "",
          bodySummary: page.bodySummary || "",
          seo: page.seo
            ? {
                title: page.seo.title ?? undefined,
                description: page.seo.description ?? undefined,
              }
            : null,
          updatedAt: page.updatedAt,
        };
      }
    } catch (err) {
      console.warn(
        "[getShopifyPageByHandle] Storefront API failed, falling back to scrape:",
        (err as Error)?.message,
      );
    }

    // 2) Fallback: scrape the myshopify.com public storefront.
    return scrapeShopifyPage(data.handle);
  });

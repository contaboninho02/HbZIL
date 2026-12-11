import DOMPurify from "isomorphic-dompurify";

/**
 * Sanitiza HTML vindo de fontes externas (Shopify, CMS).
 * Camada extra além da CSP — remove <script>, handlers on*, javascript: URLs, etc.
 */
export function sanitizeHtml(dirty: string | null | undefined): string {
  if (!dirty) return "";
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    ADD_TAGS: ["iframe"],
    ADD_ATTR: ["allow", "allowfullscreen", "frameborder", "scrolling", "loading", "referrerpolicy"],
    FORBID_TAGS: ["script", "style", "object", "embed", "form", "input", "button", "link", "meta"],
    FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover", "onfocus", "onblur", "formaction"],
  });
}

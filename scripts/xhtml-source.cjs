const VOID_ELEMENTS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const SKIPPED_ELEMENTS = new Set(["head", "h1", "h2", "h3", "h4", "h5", "h6", "hgroup", "footer", "nav", "aside"]);
const SKIPPED_EPUB_TOKENS = ["endnotes", "noteref", "preface", "subtitle"];

function decodeEntities(value) {
  const named = { amp: "&", apos: "'", gt: ">", lt: "<", nbsp: " ", quot: '"' };
  return value.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (match, decimal, hexadecimal, name) => {
    if (decimal) return String.fromCodePoint(Number.parseInt(decimal, 10));
    if (hexadecimal) return String.fromCodePoint(Number.parseInt(hexadecimal, 16));
    return named[name.toLowerCase()] ?? match;
  });
}

function attributes(source) {
  const result = {};
  const pattern = /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  for (const match of source.matchAll(pattern)) {
    result[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return result;
}

/**
 * Extract story paragraphs from the preserved Standard Ebooks XHTML subset.
 * Titles, navigation, notes, prefaces, and subtitles are not story text.
 * This deliberately small parser avoids adding a runtime dependency to content
 * validation; unsupported markup fails closed when it yields no paragraphs.
 */
function extractXhtmlParagraphs(input) {
  const xhtml = Buffer.isBuffer(input) ? input.toString("utf8") : String(input);
  const tokens = xhtml.match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-z][^>]*>|[^<]+/gi) || [];
  const stack = [];
  const paragraphs = [];
  let inBody = false;
  let current = null;

  const skipped = () => stack.some((entry) => entry.skip);
  const finishParagraph = () => {
    if (current && !current.skip) {
      const value = decodeEntities(current.parts.join("")).replace(/\s+/g, " ").replace(/\u00a0/g, " ").trim();
      if (value) paragraphs.push(value);
    }
    current = null;
  };

  for (const token of tokens) {
    if (token.startsWith("<!--") || token.startsWith("<!")) continue;
    if (!token.startsWith("<")) {
      if (current && !current.skip && !skipped()) current.parts.push(token);
      continue;
    }

    const closing = /^<\//.test(token);
    const tagMatch = token.match(/^<\/?\s*([a-z][\w:-]*)/i);
    if (!tagMatch) continue;
    const tag = tagMatch[1].toLowerCase();

    if (closing) {
      if (tag === "p") finishParagraph();
      for (let index = stack.length - 1; index >= 0; index -= 1) {
        if (stack[index].tag === tag) {
          stack.splice(index);
          break;
        }
      }
      if (tag === "body") inBody = false;
      continue;
    }

    if (tag === "body") {
      stack.length = 0;
      inBody = true;
    }
    const attrs = attributes(token);
    const epubType = attrs["epub:type"] || "";
    const selfClosing = /\/\s*>$/.test(token) || VOID_ELEMENTS.has(tag);
    const skip = skipped() || !inBody || SKIPPED_ELEMENTS.has(tag) || SKIPPED_EPUB_TOKENS.some((part) => epubType.includes(part));

    if (tag === "p") {
      finishParagraph();
      current = { parts: [], skip };
    } else if (tag === "br" && current && !current.skip && !skip) {
      current.parts.push(" ");
    }

    if (!selfClosing) stack.push({ tag, skip });
  }
  finishParagraph();
  return paragraphs;
}

function extractXhtmlTitle(input) {
  const xhtml = Buffer.isBuffer(input) ? input.toString("utf8") : String(input);
  for (const match of xhtml.matchAll(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)) {
    const attrs = attributes(match[2]);
    const epubType = attrs["epub:type"] || "";
    if (epubType && !epubType.split(/\s+/).includes("title")) continue;
    const title = decodeEntities(match[3].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
    if (title) return title;
  }
  return null;
}

module.exports = { extractXhtmlParagraphs, extractXhtmlTitle };

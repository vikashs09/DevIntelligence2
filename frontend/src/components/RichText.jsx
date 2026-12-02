import React from "react";

function isSafeUrl(url) {
  const trimmed = String(url || "").trim();
  if (trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return ["http:", "https:", "mailto:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

// Render a safe Markdown subset as React elements, never executable HTML.
export function inline(text) {
  const tokenRegex =
    /(`[^`\n]+`|\[[^\]\n]+\]\([^)\n]+\)|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|@[A-Za-z0-9_][A-Za-z0-9_-]*)/g;

  return String(text ?? "")
    .split(tokenRegex)
    .map((segment, i) => {
      if (!segment) return null;
      if (/^(?:\*\*[^*]+\*\*|__[^_]+__)$/.test(segment)) {
        return <strong key={i}>{segment.slice(2, -2)}</strong>;
      }
      if (segment.startsWith("`") && segment.endsWith("`") && segment.length > 2) {
        return <code key={i}>{segment.slice(1, -1)}</code>;
      }
      if (segment.startsWith("*") && segment.endsWith("*") && segment.length > 2) {
        return <em key={i}>{segment.slice(1, -1)}</em>;
      }
      if (segment.startsWith("[")) {
        const match = segment.match(/^\[([^\]\n]+)\]\(([^)\n]+)\)$/);
        if (match && isSafeUrl(match[2])) {
          return (
            <a key={i} href={match[2].trim()} target="_blank" rel="noopener noreferrer">
              {match[1]}
            </a>
          );
        }
        return segment;
      }
      if (segment.startsWith("@") && /^@[A-Za-z0-9_][A-Za-z0-9_-]*$/.test(segment)) {
        return <mark key={i}>{segment}</mark>;
      }
      return segment;
    });
}

function parseTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function RichText({ text }) {
  const blocks = String(text ?? "")
    .replace(/\r\n/g, "\n")
    .split(/(```[\s\S]*?(?:```|$))/g);

  return (
    <div className="rich-text">
      {blocks.map((block, blockIndex) => {
        if (block.startsWith("```")) {
          return (
            <pre key={blockIndex}>
              <code>{block.replace(/^```[^\n]*\n?/, "").replace(/```$/, "")}</code>
            </pre>
          );
        }

        const lines = block.split("\n");
        const out = [];

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (!line.trim()) continue;

          // Horizontal divider
          if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
            out.push(<hr key={i} />);
            continue;
          }

          // Headings
          const head = line.match(/^\s*(#{1,6})\s+(.+)/);
          if (head) {
            const Tag = `h${Math.min(6, head[1].length + 2)}`;
            out.push(<Tag key={i}>{inline(head[2])}</Tag>);
            continue;
          }

          // Blockquotes
          if (/^\s*>\s?/.test(line)) {
            const start = i;
            const quoteLines = [];
            while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
              quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
              i++;
            }
            i--;
            out.push(
              <blockquote key={start}>
                {quoteLines.map((ql, idx) => (
                  <p key={idx}>{inline(ql)}</p>
                ))}
              </blockquote>
            );
            continue;
          }

          // Markdown Tables
          if (
            line.includes("|") &&
            i + 1 < lines.length &&
            isTableSeparator(lines[i + 1])
          ) {
            const start = i;
            const headers = parseTableRow(line);
            i += 2; // skip header and separator
            const rows = [];
            while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
              rows.push(parseTableRow(lines[i]));
              i++;
            }
            i--;
            out.push(
              <div className="rich-table-wrap" key={start}>
                <table>
                  <thead>
                    <tr>
                      {headers.map((h, idx) => (
                        <th key={idx}>{inline(h)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, rIdx) => (
                      <tr key={rIdx}>
                        {headers.map((_, cIdx) => (
                          <td key={cIdx}>{inline(r[cIdx] ?? "")}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
            continue;
          }

          // Lists (with basic nested indentation)
          const bullet = /^(\s*)[-*+]\s+/;
          const number = /^(\s*)\d+[.)]\s+/;
          const pattern = bullet.test(line) ? bullet : number.test(line) ? number : null;
          if (pattern) {
            const start = i;
            const items = [];
            while (i < lines.length && pattern.test(lines[i])) {
              const match = lines[i].match(pattern);
              const indent = match?.[1]?.length || 0;
              items.push(
                <li key={i} style={indent >= 2 ? { marginLeft: "1.2em" } : undefined}>
                  {inline(lines[i].replace(pattern, ""))}
                </li>
              );
              i++;
            }
            i--;
            const Tag = pattern === bullet ? "ul" : "ol";
            out.push(<Tag key={start}>{items}</Tag>);
            continue;
          }

          out.push(<p key={i}>{inline(line)}</p>);
        }

        return <React.Fragment key={blockIndex}>{out}</React.Fragment>;
      })}
    </div>
  );
}

export default React.memo(RichText);

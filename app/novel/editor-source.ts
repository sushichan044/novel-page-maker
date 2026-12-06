import type { JSONContent } from "@tiptap/core";
import type { Fragment, Node } from "@tiptap/pm/model";

export function sourceLines(source: string): string[] {
  return source.split(/\r\n?|\n/u);
}

export function sourceDocument(source: string): JSONContent {
  return {
    type: "doc",
    content: sourceLines(source).map((line) => ({
      type: "paragraph",
      content: line === "" ? [] : [{ type: "text", text: line }],
    })),
  };
}

export function readSource(content: Node | Fragment): string {
  const lines: string[] = [];
  content.forEach((paragraph) => {
    const parts: string[] = [];
    paragraph.forEach((node) => {
      parts.push(node.text ?? "\n");
    });
    lines.push(parts.join(""));
  });
  return lines.join("\n");
}

export function sourcePositions(doc: Node): number[] {
  // Both kg source offsets and ProseMirror text positions use UTF-16.
  const positions: number[] = [];
  doc.forEach((paragraph, offset, index) => {
    if (index === 0) positions.push(1);
    else positions.push(offset + 1);

    paragraph.forEach((node, childOffset) => {
      for (let offsetInNode = 1; offsetInNode <= node.nodeSize; offsetInNode += 1) {
        positions.push(offset + childOffset + 1 + offsetInNode);
      }
    });
  });
  return positions;
}

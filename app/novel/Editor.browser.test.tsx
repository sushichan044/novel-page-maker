import { parseManuscript } from "@sushichan044/kg-core";
import { createDefaultProofreadingRules, proofreadManuscript } from "@sushichan044/kg-core/lint";
import { assert, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-react";

import { ManuscriptEditor } from "./Editor";

test("maps kg diagnostics across blank paragraphs and UTF-16 emoji", async () => {
  const source = "　😀です。\n\n修正する。";
  const parsed = parseManuscript(source);
  assert(parsed.ok);
  const report = proofreadManuscript(parsed.value, { rules: createDefaultProofreadingRules() });
  assert(report.ok);
  const diagnostic = report.value.find(({ range }) => range.source.start === source.indexOf("修"));
  assert(diagnostic);

  const screen = await render(
    <ManuscriptEditor
      diagnostics={report.value}
      initialSource={source}
      onSourceChange={() => {}}
      selection={{ diagnostic }}
    />,
  );

  const editor = screen.getByRole("textbox", { name: "原稿本文" });
  await expect
    .element(editor.getByText("修", { exact: true }))
    .toHaveClass("manuscript-lint-error");
  await expect.poll(() => window.getSelection()?.toString()).toBe("修");
  await editor.getByText("修", { exact: true }).hover();
  await expect.element(screen.getByRole("tooltip")).toHaveTextContent(diagnostic.message);
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await expect.element(screen.getByRole("tooltip")).not.toBeInTheDocument();
});

test("pastes only plain text and preserves empty paragraphs", async () => {
  let source = "";
  const screen = await render(
    <ManuscriptEditor
      diagnostics={[]}
      initialSource=""
      onSourceChange={(value) => {
        source = value;
      }}
      selection={null}
    />,
  );

  const editor = screen.getByRole("textbox", { name: "原稿本文" });
  await expect.element(editor).toBeVisible();
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", "　前半\n\n　後半\n");
  clipboardData.setData("text/html", "<b>書式付きの別テキスト</b>");
  editor
    .element()
    .dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData }));

  await expect.poll(() => source).toBe("　前半\n\n　後半\n");
});

test.each([
  {
    name: "the entire manuscript",
    select: (selection: Selection, element: Element) => {
      selection.selectAllChildren(element);
    },
    expected: "\n　前半\n\n　後半\n\n",
  },
  {
    name: "part of the manuscript",
    select: (selection: Selection, element: Element) => {
      const start = element.children[1]?.firstChild;
      const end = element.children[3]?.firstChild;
      assert(start);
      assert(end);
      selection.setBaseAndExtent(start, 2, end, 2);
    },
    expected: "半\n\n　後",
  },
])("preserves line breaks when copying $name", async ({ select, expected }) => {
  const screen = await render(
    <ManuscriptEditor
      diagnostics={[]}
      initialSource={"\n　前半\n\n　後半\n\n"}
      onSourceChange={() => {}}
      selection={null}
    />,
  );

  const editor = screen.getByRole("textbox", { name: "原稿本文" });
  await editor.click();
  const element = editor.element();
  const selection = window.getSelection();
  assert(selection);
  select(selection, element);
  document.dispatchEvent(new Event("selectionchange"));

  const clipboardData = new DataTransfer();
  element.dispatchEvent(
    new ClipboardEvent("copy", { bubbles: true, cancelable: true, clipboardData }),
  );

  expect(clipboardData.getData("text/plain")).toBe(expected);
});

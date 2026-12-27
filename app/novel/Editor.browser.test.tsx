import { NovelCompositionSettings } from "@sushichan044/kg-core";
import { useManuscript } from "@sushichan044/kg-viewer";
import { createRef, useState } from "react";
import type { RefObject } from "react";
import { assert, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";
import { render } from "vitest-browser-react";

import { ManuscriptEditor } from "./Editor";
import type { ManuscriptEditorHandle } from "./Editor";

const ignoreSource = () => {};

function ProofreadEditor({
  source,
  onSourceChange = ignoreSource,
  editorRef: givenRef,
}: {
  source: string;
  onSourceChange?: (source: string) => void;
  editorRef?: RefObject<ManuscriptEditorHandle | null>;
}) {
  const [ownRef] = useState(() => createRef<ManuscriptEditorHandle>());
  const editorRef = givenRef ?? ownRef;
  const { output, results } = useManuscript({
    source,
    notation: "pixiv",
    settings: NovelCompositionSettings.defaults,
  });

  return (
    <>
      {output?.diagnostics.map(({ id, message }) => (
        <button key={id} type="button" onClick={() => editorRef.current?.selectDiagnostic(id)}>
          {message}
        </button>
      ))}
      <ManuscriptEditor
        initialSource={source}
        initialNotation="pixiv"
        onSourceChange={onSourceChange}
        ref={editorRef}
        results={results}
      />
    </>
  );
}

test("shows kg diagnostics across blank paragraphs and UTF-16 emoji", async () => {
  const screen = await render(<ProofreadEditor source={"　😀です。\n\n修正する。"} />);
  const editor = screen.getByRole("textbox", { name: "原稿本文" });
  const marked = editor.getByText("修", { exact: true });

  await expect.element(marked).toHaveAttribute("data-diagnostic-severity", "error");
  const select = screen.getByRole("button");
  const message = select.element().textContent;
  await select.click();
  await expect.poll(() => window.getSelection()?.toString()).toBe("修");

  await marked.hover();
  await expect
    .element(screen.getByRole("dialog", { name: "指摘" }).getByText(message))
    .toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(screen.getByRole("dialog", { name: "指摘" })).not.toBeInTheDocument();
});

test("pastes only plain text and preserves empty paragraphs", async () => {
  let source = "";
  const screen = await render(
    <ProofreadEditor
      source=""
      onSourceChange={(value) => {
        source = value;
      }}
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
  const screen = await render(<ProofreadEditor source={"\n　前半\n\n　後半\n\n"} />);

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

test("writes ruby in the notation of the manuscript after it is switched", async () => {
  let source = "";
  const editorRef = createRef<ManuscriptEditorHandle>();
  const screen = await render(
    <ProofreadEditor
      source=""
      onSourceChange={(value) => {
        source = value;
      }}
      editorRef={editorRef}
    />,
  );
  await screen.getByRole("textbox", { name: "原稿本文" }).click();

  await userEvent.keyboard("山脈{Control>}{Alt>}r{/Alt}{/Control}さんみゃく{Enter}");
  await expect.poll(() => source).toBe("[[rb:山脈 > さんみゃく]]");

  assert(editorRef.current);
  editorRef.current.setNotation("kakuyomu");
  await userEvent.keyboard("{Enter}河川{Control>}{Alt>}r{/Alt}{/Control}かせん{Enter}");
  await expect.poll(() => source).toBe("[[rb:山脈 > さんみゃく]]\n　｜河川《かせん》");
});

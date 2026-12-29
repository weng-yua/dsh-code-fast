# Quote selection

Takes text from the right-side file preview of DSH and inserts it into the composer of the
current Session as one quote, without copy and paste.

## Use

1. Open a file in the right sidebar preview (code, plain text, and Markdown all work).
2. Quote it in either way:
   - right-click inside the preview: the context menu offers `引用到对话` / `Quote in chat` — a
     selection is quoted when there is one, otherwise the line under the pointer;
   - or press the quote button at the end of the document toolbar, which turns into `引用` while
     a preview selection exists.
3. Send the message as usual.

The composer receives one quote. Its first line is always `File: <absolute path>`, so the model
sees where the text came from regardless of the interface language; the following lines are the
quoted text with its indentation. The quote chip shows the file name, the first line, and the
line count or line number; hovering it shows the full path.

## Notes

- Only text inside the preview content is accepted; selections in the conversation or in other
  panes are left to the built-in message quoting.
- When the composer cannot take a quote (for example while a message is being submitted, or for
  a removed Session), a notice explains that instead of failing silently.
- The plugin adds no tools, requests, or stored data; disable it in **Plugins** to remove both
  entries.

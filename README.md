# Hunklane

**See where two coding agents edited the same lines before merging their branches.**

[Try the live demo](https://ww706.github.io/hunklane/) · [Download Hunklane.html](https://github.com/ww706/hunklane/releases/latest/download/Hunklane.html) · [简体中文](README.zh-CN.md) · [Report a problem](https://github.com/ww706/hunklane/issues/new) · [MIT](LICENSE)

Compare two Git worktrees or paste two patches from the same base. Hunklane runs offline, highlights overlapping edits and turns your review decisions into a Markdown checklist. No account, model key or package installation needed.

![Two agents change the same timeout on line 18 to different values](preview.png)

## Try it in 30 seconds

1. Open the live demo to try the sample without downloading anything. For private code, download Hunklane.html and open it offline. From a source ZIP, extract all files and open **index.html**.
2. Choose **Inspect** in the sample. Of six changed files, three are shared but only two have overlapping edits. In **config.ts**, both sides replace the 3000 ms timeout on line 18. A wants 8000 ms and B wants 5000 ms.
3. Select **Combine manually**, add a note about the retry budget and click **Export**. The Markdown file includes your decision and note, without the source diff.

## Use real worktrees

Use two trusted, linked Git worktrees with committed history, Git on PATH and Node.js 20+. Run from this folder. Choose a new report path outside both worktrees.

    node scan.js ../worktree-a ../worktree-b ../review.html
    node scan.js ../worktree-a ../worktree-b -
    node --test core.test.js

The first command creates a standalone private HTML file containing both diffs. Open it locally. The second prints a JSON summary. The scanner uses one Git merge base of both HEADs. Each side includes committed edits since that base plus staged and unstaged tracked changes. Untracked files are excluded. Git must be able to resolve both commits. An existing output file is never overwritten.

## Use patches

Select **Import diffs** and paste or open UTF-8 Git diffs generated from the same base on each side. Replace BASE with the same commit ID in both worktrees. A single side may be empty.

    git diff --no-color --no-renames --no-ext-diff --no-textconv BASE --

The browser cannot verify a pasted patch's base. Use standard Git headers. Combined diffs, email patches and binary payloads are unsupported. Use up to 4 MB and fewer than 120,000 lines per side.

## How to read a result

- **Overlap** means both patches edit intersecting original lines or insert into the same gap. L8+ is the gap after original line 8. L0+ precedes line 1. Unchanged context is ignored. The two gutters show base and new line numbers.
- **Inspect** indicates file metadata or binary changes. Review renames and removals yourself. **Separate** means different positions in one file. **One side** means only one patch touches the path.
- Identical changes can overlap. Changes with no shared lines can still break behavior. Always run tests and use Git for the actual merge.
- Preferences and notes only change the handoff. Export before refreshing. Markdown includes paths, labels, decisions and your notes. Check for sensitive content before sharing. Nothing applies a patch, stages changes or calls a model.

## Contributing

Report a minimal synthetic pair of diffs, expected base coordinates and observed result. Do not include private logs or code. Add a regression test for parser changes.

Inspired by the local worktree and diff-review workflow in [cc-haha](https://github.com/NanmiCoder/cc-haha). Independent implementation with Codex assistance. No upstream code or assets included.

Rebuild the offline HTML with `node build.js`. The file is written to the current directory. [MIT license](LICENSE).

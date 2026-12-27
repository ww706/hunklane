# Hunklane

[简体中文](README.zh-CN.md) · Local review for two parallel Git worktrees

Two agents both edited config.ts. Did they touch the same timeout, or did they just change nearby settings? Open **index.html** offline. In the built-in example, select the two overlapping files, compare line 18, record a decision and use **Export** to download a Markdown handoff. No account, server or package install required.

![Sample showing edits to one timeout](preview.png)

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

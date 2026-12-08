---
name: handoff
description: Add what this session did to the project's CLAUDE.md so future sessions know it, in as few words as possible. Only what now exists and how to use it, never mistakes or work that was undone. Use when the user types /handoff, or asks to update/write CLAUDE.md, leave notes for future or other sessions, "write down what you did", or save the session's work before deleting or closing it.
argument-hint: "[anything to focus on]"
---

# Handoff

Every future session in this folder loads `CLAUDE.md`. Make it tell them what this session left behind, and nothing else. Every line costs every future session, so a line earns its place only if, without it, a session would get something wrong or waste time finding it out.

Focus from the user, if any: `$ARGUMENTS`

## What goes in

The end state, written as facts and rules:
- Things outside the code that a session can't see by reading the folder: repos (URL, owner account), deployments, domains, services, databases, env var names (never values).
- How to work with them when it isn't the obvious way: which account, the exact command or prefix, auth quirks.
- Decisions the user made that constrain future work.
- Don'ts that prevent a real breakage, one line each.

## What stays out

- Mistakes, wrong turns, and anything created and then deleted or undone. Write as if the session went straight to the final state. If a session might assume the wrong thing, state the right fact ("repo is under X"), not the history.
- The story of the session, explanations, reasoning. Add a few words of why only where a rule would otherwise look arbitrary and get broken.
- Anything the code, git log or README already says.
- Secrets (tokens, passwords, keys). Say where they come from instead.
- Personal or business details the work doesn't need.

## Steps

1. Use `CLAUDE.md` at the project root (the git root, else the working directory); if the project keeps it at `.claude/CLAUDE.md`, use that. Create it if there is none.
2. Read it, then edit in place: update lines that changed, delete lines that are now wrong, add only what's new. No duplicates, no dated "session log" sections: it describes the present. Leave existing `@` imports where they are.
3. Format: one `#` title naming the project, then short bullets. Add `##` headings only when there are several groups. Paths, commands and names in backticks. No intro, no summary.
4. Reread it as a session that knows nothing about this conversation, and cut every word it could do without.
5. Don't commit unless the user asks. Tell them in one line what changed.

## Example

A session created a private repo on the user's second GitHub account and set up a per-repo git login (on the way it made the repo on the wrong account, then deleted it). The result:

```markdown
# Acme bakery site

Repo: https://github.com/jane-work/acme-bakery (private, `main`)

- `git push` works as is. This repo has its own login set up.
- For `gh`, put this in front: `GH_TOKEN=$(gh auth token --user jane-work)`
- Never run `gh auth switch`.
```

The deleted repo isn't mentioned. The one fact a session needs, the right owner, is in the URL.

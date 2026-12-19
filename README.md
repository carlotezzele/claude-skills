# Claude Code skills

My own skills for Claude Code. Put a folder in `~/.claude/skills/` to install it.

- **forget/**: `/forget` closes Claude and moves every trace of the current session
  (transcript, history, file history, pastes, plans, scratchpad) to the Bin, or lists
  and forgets past sessions. Never touches project files.
- **cleanup/**: `/cleanup` scans the home folder (read-only `scan.sh`), then proposes
  folder moves, duplicate removal, cache clearing and big/forgotten files, and applies
  only what you approve, always via the Bin.
- **prompt/**: `/prompt <idea>` runs on Sonnet 5.5 (high effort), interviews you with
  interactive questions, writes a professional `PROMPT.md` for Claude Opus 5.5 in a new
  `~/Code/<area>/<project>` folder, asks for confirmation, then starts an Opus session there
  (desktop app session, or a new Terminal window via `launch.sh`).
- **homework/**: finds a homework document among the files shared on Google Classroom
  (via Google Drive), checks whether the assignment is complete, and writes the answers
  directly into the student's copy of the Google Doc, in a natural student style (Italian).
- **handoff/**: `/handoff` adds what the session did to the project's `CLAUDE.md`, keeping only
  the end state future sessions need (what exists, how to use it, don'ts) and never mistakes or
  undone work.
- **emule/**: `/emule` checks and controls the eMule desktop client on Windows (status, queue,
  transfers, search, add, pause/resume, remove) through its local Web Interface, without exposing
  passwords or changing network or security settings.

## License

MIT, see [LICENSE](LICENSE).

---
name: emule
description: Control the user's eMule desktop client on Windows (status, queue, transfers, preferences, search, add, pause/resume, prioritize, remove), preferably through eMule's local Web Interface. Use when the user types /emule or asks to check or control eMule.
---

# eMule command

When the user invokes `/emule` or asks to control eMule, treat the rest of the message as an eMule client request. This provides the user's familiar `/emule` workflow.

The target is the user's Windows eMule desktop client. Start by checking whether it is running and locating its executable and configuration with a read-only Windows PowerShell command (`powershell.exe -NoProfile -Command ...`). The usual configuration directory is `%APPDATA%\eMule\config`; portable installations may store configuration beside the executable. Do not assume a path or expose stored passwords.

If the shell cannot reach Windows (for example, WSL interop is unavailable), say so plainly and ask the user to reopen the session with Windows integration. Do not claim an action succeeded without confirming it.

Prefer eMule's built-in Web Interface when it is already enabled. Inspect `preferences.ini` for the Web Interface enabled flag, port, and template settings without printing the password/hash. Use only the configured local endpoint; do not expose it to the network or change router/firewall settings.

If the Web Interface is disabled, do not silently enable it or invent a password. Explain that it needs to be enabled in eMule's settings and ask the user to configure a local-only endpoint and password. Never print or store the password in chat, scripts, logs, or this skill. Once configured, use the local interface to inspect status and carry out the requested action.

Read-only requests (status, queue, current transfers, preferences) can be handled directly. Search or add a download only when the user specifies what to search/add; show the selected result before starting an ambiguous download. Pause/resume, prioritize, and remove items only when the target is clear. Confirm destructive removal if it could delete partial or completed files. Do not change shared folders, ports, firewall/router settings, server lists, or security settings unless specifically requested. Report what was actually observed or changed and distinguish unavailable controls from successful actions.

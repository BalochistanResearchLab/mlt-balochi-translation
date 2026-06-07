---
name: Workflow shell paths
description: Correct executable paths for Backend API and Start application workflows in this Replit environment
---

The Replit workflow shell.exec environment does NOT have `python` or `npm` in PATH.

**Correct commands:**
- Backend: `cd backend && /home/runner/workspace/.pythonlibs/bin/python run.py`
- Frontend: `cd frontend && /nix/store/51gywl5jn4nna7al9waj142pw4vfhy0k-nodejs-22.19.0/bin/node node_modules/.bin/vite`

**Why:** The Replit shell.exec task environment uses a minimal PATH. Python is managed by Replit's `.pythonlibs` virtualenv. Node is in the Nix store. The `socket-npm` wrapper is in runtime PATH but `node` itself is not symlinked in `/usr/bin`.

**How to apply:** If workflows fail with "command not found", reconfigure via `configureWorkflow()` in code_execution using these full paths.

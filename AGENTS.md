# Agent Rules - Floating Notes

All AI coding agents operating in this repository must follow these workflow, documentation, verification, and Git rules for every task.

## 1. Architecture & Code Integrity

- **Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, TipTap, Zustand (`localStorage`), NextAuth v4, and MongoDB/Mongoose.
- Keep existing comments and unrelated code intact unless the task requires updating them.
- Never stage or commit `.env`, `.env.local`, `.env*`, credentials, or `node_modules/`.

## 2. Post-Change Documentation & Codebase Map Sync (Mandatory)

After **every** code, schema, API route, UI, or configuration change (before committing and pushing):

1. **Update `docs/backlog.md`:** Mark completed backlog or sprint items `[x]` and add or update pending items `[ ]`. Log small bugfixes in `docs/ChangeLog.md` instead of creating unnecessary micro-sprints.
2. **Update `docs/ChangeLog.md`:** Add a clear entry under `## Unreleased` (or a dated section) summarizing what was added, updated, or fixed.
3. **Update `docs/about_project.md`:** Update problem/solution descriptions, tech stack, architecture diagrams, storage/DB tables, or the repository folder tree whenever features, dependencies, or file layout change.
4. **Regenerate `docs/codebase_map.md`:** Keep the project file tree, Mermaid diagrams, module/file dependency matrix, frontend/backend symbol contracts, execution flows, known issues, and extension guide 100% synchronized with the live codebase so any AI can understand and debug the project from `docs/codebase_map.md` alone.

## 3. Pre-Commit Verification

- When source code or dependencies change and `node_modules/` is present, run verification checks before committing (for example `npm.cmd run lint`, `npx.cmd tsc --noEmit`, or `npm.cmd run build` on Windows PowerShell).
- Report only checks that were actually run and observed passing after the final edit.

## 4. Git Commit & GitHub Push Rules (Strict)

Immediately after completing changes, updating `docs/`, regenerating `docs/codebase_map.md`, and running checks:

1. Verify `git status` shows no `.env*` files or unintended artifacts.
2. Stage, commit, and push changes to GitHub (`git push origin main` or the active branch).
3. **Natural Commit Messages Only (2 to 5 Words):**
   - Every commit message must be a plain, natural human phrase of **2 to 5 words** describing what changed.
   - Good examples:
     - `login and registration`
     - `add note search bar`
     - `fix floating window sync`
     - `add project docs and rules`
   - **NO AI footprints, prefixes, or colons:** NEVER use `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `style:`, `test:`, `build:`, `ci:`, `perf:`, parenthesized scopes like `(api)`, ticket IDs, or any colon `:` in commit messages.

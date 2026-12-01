PORTFOLIO WEBSITE AND EDITOR

WINDOWS 11 x64 SETUP

1. Extract the entire ZIP to a folder and review project.json.
2. Install or enable any missing system prerequisite yourself after reviewing
   its vendor instructions. Setup never elevates, installs system tools,
   edits Windows settings, or changes Codex settings. Keep Git for Windows
   available on PATH. Private repositories require your own GitHub access.
3. Double-click Setup.cmd. The default destination is Documents\Karim Saber
   Projects. For a custom destination, open Command Prompt in the extracted
   folder and run: Setup.cmd -Destination "D:\My Projects"
4. Double-click the new desktop shortcut. If you already have a shortcut with
   the same name pointing elsewhere, Setup preserves it and uses a numbered name.

Use Setup.cmd -Check to check requirements without creating a checkout.
Rerun the same kit if a first install was interrupted. If the folder already
contains an unrelated checkout, choose a new destination. Completed installs
retain their branch, settings, data and dependency directories on rerun.
If you need to repair an installation, use a separate empty destination
and verify it before copying any data. Keep verified backups of your local
data, configuration and uncommitted files. Do not commit backups or secrets.

Only project-level dependencies are downloaded automatically. Setup.cmd runs
its own PowerShell process with a process-only execution policy.

Setup clones an editable main branch tracking origin/main and installs
dependencies. The Edit Karim Saber Portfolio shortcut opens a private
loopback editor on an available local port (usually 4173).
For Next.js development from the checkout use npm run dev -- --hostname
127.0.0.1, with a compatible Node on PATH. For the public static build,
run npm run build then npm run verify:export with review mode disabled.
If Setup downloaded Node, its executable is recorded in the adjacent
.setup-tools/node-path.txt file. Use that Node and its companion npm.

PRIVATE DATA AND RECOVERY
With the old editor stopped, back up .private/owner and .private/review-assets
separately. Transfer approved private files into the matching locations on the
new laptop. Preserve originals and check the local preview before publishing.
The released source may display private video controls in review mode before
you restore the corresponding videos. The editor and the private media are
local only. Never stage .private or the editor's generated local state.
Review git status and the public export before committing and pushing public
changes. GitHub Pages deployment is a separate workflow action.

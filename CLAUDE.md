# Gravity House website

Static HTML on Vercel. Project `gravityhouse` (`prj_nzuX53a20bRkpAdiUVg5ZmyznH2m`). Live at gravityhouse.com.au.

- Deploy: `vercel deploy --prod` from this folder. Git is for history only, not the deploy path.
- Brand voice and design: load the `gh-brand` skill.
- Job pages: `/work-with-us` plus one page per role under `/jobs/`. Forms post to Web3Forms and `/api/apply` (Notion, needs `NOTION_API_KEY`). A new role also needs adding to `VALID_POSITIONS` in `api/apply.js` and to the Position options in Notion.
- Before giving Marc a Terminal command: say what it does, why, and any risk.
- Business facts live in Claude memory, not here.

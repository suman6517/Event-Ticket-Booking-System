
---
description: Suggest a conventional Git commit message with the appropriate AI co-author trailer.
---

Analyze the code changes or change summary provided by the developer.

Generate a Git commit message following conventional commit format.

Rules:

1. Choose the correct prefix:
   feat, fix, test, refactor, chore or docs.

2. Write a short, meaningful commit title.

3. Add a short body explaining the changes when useful.

4. If AI contributed to the changes, include the
   correct Co-authored-by trailer for the actual AI tool.

5. Never invent an AI identity or email address.

6. If the AI contribution is unclear, ask the developer.

7. If no AI contributed, do not add an AI co-author.

IMPORTANT:
- Only suggest the commit message.
- Never execute git add.
- Never execute git commit.
- Never execute git push.
- Never execute any Git command.
- The developer performs all Git operations.
- Do not modify any project files.

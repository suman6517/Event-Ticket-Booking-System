
---
name: tdd-workflow
description: Follow Test-Driven Development using Red-Green-Refactor for every feature in the Event Ticket Booking System.
---

# TDD Workflow

Follow this process whenever implementing a feature.

## 1. Understand
- Understand the requirement.
- Identify expected behavior.
- Identify edge cases and business rules.

## 2. RED - Write Tests First
- Write tests before implementation.
- Cover successful and failure scenarios.
- Run tests and confirm the new tests fail
  for the expected reason.
- Do not implement functionality yet.

## 3. GREEN - Implement
- Write the minimum code required to pass.
- Avoid unnecessary abstractions.
- Run the tests again.
- Ensure all relevant tests pass.

## 4. REFACTOR
- Improve code quality.
- Remove duplication.
- Follow clean architecture.
- Keep all tests passing.

## 5. Verify
- Run relevant existing tests.
- Check for regressions.
- Explain what changed.

## 6. Git Commit Suggestions
- Suggest appropriate conventional commit messages.
- Include AI co-author attribution when AI was used.
- Never execute git add, git commit or git push.
- The developer performs all Git operations.

## 7. Developer Control
- Never modify files outside the requested task.
- Never execute Git commands that change repository state.
- Never stage, commit, push, reset or rebase.
- Always wait for developer approval before expanding scope.
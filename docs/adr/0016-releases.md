# 0016. Automate releases with release-please and a Web Store upload

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Version numbers and changelogs should follow from Conventional Commits, and releases should not be manual.

## Decision

release-please for changelog and versions; an automated Chrome Web Store upload, added at release time (step 9).

## Alternatives considered

Manual releases.

## Consequences

Commit messages must stay Conventional; the commit-msg hook enforces it.

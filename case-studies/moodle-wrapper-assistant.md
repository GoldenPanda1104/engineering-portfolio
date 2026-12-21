# Moodle Wrapper Assistant

Self-hosted assistant that syncs courses, grades and deadlines from Moodle and reports what changed. The [source is public](https://github.com/GoldenPanda1104/moodle-wrapper-assistant) under the AGPL.

**Role:** author. **Stack:** FastAPI, SQLAlchemy, PostgreSQL, Playwright, Angular.

## Decisions

### Browser automation behind an interface

The data comes from rendered pages. Selectors for a given site live in an adapter, so the rest of the system works with courses, modules and grades and not with HTML.

### Change detection as a pure function

Each sync creates a snapshot. Comparing two snapshots yields typed events, such as a module that was unlocked or a grade that changed. This part needs no browser or database.

### Reversible encryption, with its limits stated

Unattended syncs need the user's Moodle password. It is encrypted with AES-GCM under a per-user key, and that key is wrapped separately with a key derived from the user's password and with a server key. Anyone holding both the database and the server key can decrypt it. The design reduces the damage of a database leak and does not claim more than that.

## What I would do differently

Tests concentrate on the ingest endpoint. The snapshot comparison is the easiest part to test and the one where a regression would be least visible, so it should have been covered first.

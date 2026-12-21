# Novara Logistics

Platform for a courier operation between Miami and Panama. It covers customer pre-alerts, warehouse reception, photographic evidence and package tracking.

**Role:** co-founder and main developer. **Stack:** NestJS, Angular, PostgreSQL, Capacitor, Docker.

## The problem

A package passes through several people and two countries. When something goes missing, the useful questions are who had it, when, and what evidence exists.

## Decisions

### Start with the chain of custody

The first release covered reception, evidence and tracking. Payments, last-mile delivery and supplier integrations were left out of it on purpose, since they all depend on trusting the package record.

### A modular monolith

One API with clear module boundaries. Identity and notifications come from shared services through defined contracts. Separate services would have added deployment work without a scaling need to justify it.

### Separate database roles

Migrations run as the schema owner, as an explicit step and never when the API starts. The API connects with a restricted role, which also allows row level security to apply to it.

### One codebase for web and Android

The Android app packages the same Angular application with Capacitor. This gives up some native feel in return for one interface to maintain.

## Delivery

Images are published only when tests pass. Configuration is deployed from the same commit as the image and validated before it replaces the previous version.

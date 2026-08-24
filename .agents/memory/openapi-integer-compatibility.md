---
name: OpenAPI integer compatibility
description: Compatibility constraint between this workspace's Orval output and its installed Zod version.
---

Use `number` for OpenAPI numeric fields when generating the client in this workspace rather than `integer`, because the current generated Zod target does not expose `z.int()`.

**Why:** Code generation succeeds, but the chained library typecheck fails when integer schemas produce `z.int()` against the installed Zod API.

**How to apply:** Keep integer-like semantics in route validation and application logic where needed, while representing the wire type as a number in the OpenAPI contract until the Zod/Orval versions are upgraded together.
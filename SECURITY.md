# Security Policy

## Supported versions

| Version | Supported |
|---------|-----------|
| latest (`main`) | ✅ |

## Reporting a vulnerability

PerfSnap is a fully client-side static application with no backend, no database, and no user accounts. The attack surface is intentionally minimal.

If you discover a security issue (e.g. XSS via malformed URL input, dependency with a known CVE), please **do not open a public GitHub issue**. Instead:

1. Email the maintainer at the address listed on the GitHub profile, **or**
2. Use [GitHub's private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing/privately-reporting-a-security-vulnerability) on this repo.

We aim to respond within 72 hours and will credit you in the release notes unless you prefer to remain anonymous.

## Scope

- **In scope:** XSS, dependency vulnerabilities (run `npm audit`), unsafe URL handling
- **Out of scope:** Issues in third-party sites that PerfSnap analyses (we make no network requests to them)

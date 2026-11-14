---
title: Security & API Architecture Specification
effective: 2025-01-15
---
# Security & API Architecture Specification

## Authentication & Session Tokens
Short-lived JWT access tokens expire after 15 minutes and use Ed25519 signatures. Refresh tokens rotate on every use and expire after 14 days of inactivity.

## Data Encryption
All uploaded documents are encrypted at rest using AES-256-GCM. TLS 1.3 is enforced on all external API endpoints.

## Ingestion Limits
Maximum single document upload size is 25 MB. Concurrent ingestion workers are capped at 4 threads per node to prevent memory spikes during PDF extraction.

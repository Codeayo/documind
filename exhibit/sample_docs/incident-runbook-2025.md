---
title: Incident Response Runbook (2025 Revision)
effective: 2025-02-01
---
# Incident Response Runbook (2025 Revision)

## Severity Classification & Escalation
Critical Sev-1 outages affecting production payment gateways must be acknowledged within 5 minutes by the on-call engineer. Post-mortem drafts are due within 2 business days of incident resolution.

## Error Code Directory
### ERR-4019: Token Signature Mismatch
When webhook consumers report `ERR-4019`, verify that the HMAC-SHA256 signing secret was rotated cleanly and that clock skew does not exceed 300 seconds.

### BL-4011: Rate Limiter Saturation
Error `BL-4011` indicates that the Redis token bucket for an API tenant has exhausted its burst quota. Default retry policy allows 5 attempts with exponential backoff before routing the event to the dead-letter queue.

### ERR-5082: Vector Index Desynchronization
Error `ERR-5082` occurs when the dense embedding store lags behind the SQLite chunk table after an interrupted batch ingest. Run `exhibit reindex --verify` to rebuild both BM25 and dense vectors atomically.

## Availability Targets
The core ingestion API maintains a monthly uptime SLA of 99.95% across all primary regions.

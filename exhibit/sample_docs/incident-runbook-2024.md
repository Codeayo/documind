---
title: Incident Response Runbook (2024 Edition)
effective: 2024-06-01
---
# Incident Response Runbook (2024 Edition)

## Severity Classification & Escalation
Critical Sev-1 outages affecting production payment gateways must be acknowledged within 15 minutes by the on-call engineer. Post-mortem drafts are due within 5 business days of incident resolution.

## Error Code Directory
### ERR-4019: Token Signature Mismatch
When webhook consumers report `ERR-4019`, verify that the HMAC-SHA256 signing secret was rotated cleanly and that clock skew does not exceed 300 seconds.

### BL-4011: Rate Limiter Saturation
Error `BL-4011` indicates that the Redis token bucket for an API tenant has exhausted its burst quota. Default retry policy allows 3 attempts with exponential backoff before routing the event to the dead-letter queue.

## Availability Targets
The core ingestion API maintains a monthly uptime SLA of 99.9% across all primary regions.

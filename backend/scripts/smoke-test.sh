#!/usr/bin/env bash
# Smoke-test BatchPilot API against a running backend (default: test profile on port 18080).
# Prerequisites: curl, python3 (stdlib json only — no jq required).
# Usage:
#   ./scripts/smoke-test.sh
#   BASE_URL=http://localhost:8080 ./scripts/smoke-test.sh

set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:18080}"
FAILURES=0

pass() { printf 'PASS  %s\n' "$1"; }
fail() { printf 'FAIL  %s\n' "$1"; FAILURES=$((FAILURES + 1)); }

curl_json() {
  local method="$1"
  local url="$2"
  local body="${3:-}"
  local tmp
  tmp="$(mktemp)"
  local code
  if [ -n "$body" ]; then
    code="$(curl -sS -o "$tmp" -w '%{http_code}' -X "$method" "$url" \
      -H 'Content-Type: application/json' -d "$body")"
  else
    code="$(curl -sS -o "$tmp" -w '%{http_code}' -X "$method" "$url")"
  fi
  CURL_BODY="$(cat "$tmp")"
  CURL_CODE="$code"
  rm -f "$tmp"
}

assert_http() {
  local label="$1"
  local expected="$2"
  if [ "$CURL_CODE" = "$expected" ]; then
    pass "$label (HTTP $CURL_CODE)"
  else
    fail "$label (expected HTTP $expected, got $CURL_CODE) body=${CURL_BODY}"
  fi
}

assert_python() {
  local label="$1"
  local script="$2"
  if printf '%s' "$CURL_BODY" | python3 -c "$script"; then
    pass "$label"
  else
    fail "$label body=${CURL_BODY}"
  fi
}

echo "BatchPilot smoke test"
echo "Base URL: $BASE_URL"
echo "---"

# GET /health
curl_json GET "$BASE_URL/api/v1/health"
assert_http "GET /api/v1/health" "200"
assert_python "health status UP" \
  "import sys,json; d=json.load(sys.stdin); assert d.get('status')=='UP', d"

# GET /workflows (empty or not)
curl_json GET "$BASE_URL/api/v1/workflows"
assert_http "GET /api/v1/workflows" "200"
assert_python "workflows PageResponse shape" \
  "import sys,json; d=json.load(sys.stdin); assert all(k in d for k in ('content','page','size','totalElements'))"

# POST /workflows
WORKFLOW_PAYLOAD='{
  "name": "smoke-test-workflow",
  "description": "Created by smoke-test.sh",
  "steps": [
    {"id": "step1", "name": "Sample Batch", "type": "BATCH_JOB", "dependsOn": []}
  ]
}'
curl_json POST "$BASE_URL/api/v1/workflows" "$WORKFLOW_PAYLOAD"
assert_http "POST /api/v1/workflows" "201"
WORKFLOW_ID="$(printf '%s' "$CURL_BODY" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")"
pass "workflow created id=$WORKFLOW_ID"

# GET /workflows (at least one)
curl_json GET "$BASE_URL/api/v1/workflows"
assert_http "GET /api/v1/workflows (after create)" "200"
assert_python "workflows list non-empty" \
  "import sys,json; d=json.load(sys.stdin); assert len(d.get('content',[]))>=1, d"

# POST /runs
RUN_PAYLOAD="$(printf '{"workflowId": "%s", "parameters": {}}' "$WORKFLOW_ID")"
curl_json POST "$BASE_URL/api/v1/runs" "$RUN_PAYLOAD"
assert_http "POST /api/v1/runs" "202"
assert_python "run trigger returns status and steps" \
  "import sys,json; d=json.load(sys.stdin); assert d.get('status') in ('COMPLETED','FAILED'), d; assert len(d.get('steps',[]))>=1, d"
if printf '%s' "$CURL_BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); assert 'SQL' not in str(d).upper() and 'grammar' not in str(d).lower()"; then
  pass "run response has no SQL grammar errors"
else
  fail "run response may contain SQL error"
fi

# GET /runs
curl_json GET "$BASE_URL/api/v1/runs"
assert_http "GET /api/v1/runs" "200"
assert_python "runs PageResponse with at least one run" \
  "import sys,json; d=json.load(sys.stdin); assert all(k in d for k in ('content','page','size','totalElements')); assert len(d['content'])>=1, d"

# GET /datasources
curl_json GET "$BASE_URL/api/v1/datasources?page=0&size=20"
assert_http "GET /api/v1/datasources" "200"
assert_python "datasources PageResponse shape" \
  "import sys,json; d=json.load(sys.stdin); assert all(k in d for k in ('content','page','size','totalElements'))"

# GET /jobs
curl_json GET "$BASE_URL/api/v1/jobs?page=0&size=20"
assert_http "GET /api/v1/jobs" "200"
assert_python "jobs PageResponse shape" \
  "import sys,json; d=json.load(sys.stdin); assert 'content' in d"

# GET /mcp/tools
curl_json GET "$BASE_URL/api/v1/mcp/tools"
assert_http "GET /api/v1/mcp/tools" "200"
assert_python "mcp tools list non-empty" \
  "import sys,json; d=json.load(sys.stdin); assert 'tools' in d and len(d['tools'])>=1, d"

# GET /mcp/audit-logs
curl_json GET "$BASE_URL/api/v1/mcp/audit-logs?page=0&size=20"
assert_http "GET /api/v1/mcp/audit-logs" "200"
assert_python "mcp audit-logs PageResponse shape" \
  "import sys,json; d=json.load(sys.stdin); assert all(k in d for k in ('content','page','size','totalElements'))"

echo "---"
if [ "$FAILURES" -gt 0 ]; then
  echo "Smoke test FAILED ($FAILURES check(s))"
  exit 1
fi
echo "Smoke test PASSED"
exit 0

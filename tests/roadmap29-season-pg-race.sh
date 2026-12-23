#!/usr/bin/env bash
# Use only disposable test database created in CI with PG* env.
set -euo pipefail
claim() {
 psql -X -At -v ON_ERROR_STOP=1 -c "set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false); select public.tb_season_rank_claim(floor(extract(epoch from clock_timestamp())/2592000)::bigint-1);" | tail -1
}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
claim > "$tmp/a" & a=$!
claim > "$tmp/b" & b=$!
wait "$a";wait "$b"
cmp "$tmp/a" "$tmp/b"
grep -q season_champion "$tmp/a"
test "$(psql -X -At -c "select count(*) from public.tb_season_awards")" = 2
echo 'Concurrent claims return one identical receipt per account.'

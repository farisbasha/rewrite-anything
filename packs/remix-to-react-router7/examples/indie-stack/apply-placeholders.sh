#!/usr/bin/env bash
# Swaps the 13 pictures the index route hot-links (https://user-images.githubusercontent.com/1500684/<file>: a stage photograph and
# twelve third-party logos) for the committed neutral pictures of placeholders/ (same file name, format and intrinsic size, pinned
# below), so no photograph or third-party logo is captured and no capture reads the network. Used by build-original.sh and, on the
# port's copy of the same route, by build-port.sh: both sides get the same pictures. Layout, size and position are still compared.
# Usage: apply-placeholders.sh <source-file-with-the-urls> <public-dir>
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
file="${1:?source file}"
public="${2:?public dir}"
sha256() { if command -v sha256sum >/dev/null; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi; }
mkdir -p "$public/rwa-placeholders"
n=0
while read -r name hash; do
  test "$(sha256 "$here/placeholders/$name")" = "$hash"
  test "$(grep -c "https://user-images.githubusercontent.com/1500684/$name" "$file")" = 1
  cp "$here/placeholders/$name" "$public/rwa-placeholders/$name"
  n=$((n + 1))
done <<'PINS'
157764276-a516a239-e377-4a20-b44a-0ac7b65c8c14.svg 6511ce5986185cf72916a51a41f75784716b7d0fd66b47cf6053e128e201babd
157764395-137ec949-382c-43bd-a3c0-0cb8cb22e22d.svg 578bda2bbe91d099b50420710b78b160a1da26b975388bf2a628a8f5c7bfc9f0
157764397-ccd8ea10-b8aa-4772-a99b-35de937319e1.svg 8912bfdcca4b8228d6cf58f1a91c57f8f28cd62d75a96bdc14db37e02b9d6945
157764454-48ac8c71-a2a9-4b5e-b19c-edef8b8953d6.svg 5afaae848a2f8efe61a60588fbeeff6f0eca0711dda145f005e5f7f562818beb
157764484-ad64a21a-d7fb-47e3-8669-ec046da20c1f.svg 912688951a4fe5a6b8719b900f80446fc484b4246c619fb62fb1acf5c3f5ec47
157772386-75444196-0604-4340-af28-53b236faa182.svg 9a1d662a9cbd969e376442ccc482801b7e13becbda2ca61fdf17ffb5ea6e74e8
157772447-00fccdce-9d12-46a3-8bb4-fac612cdc949.svg 5d2a68a64f5845fdb883c1aa04d02457c2b5fc60461aa6348976272a0a12790e
157772934-ce0a943d-e9d0-40f8-97f3-f464c0811643.svg 938d1c54d418c25a9bda825f5bf7d1d8c6eee0fecee6b6e46b77a2833f668b48
157772990-3968ff7c-b551-4c55-a25c-046a32709a8e.svg 8589e4d1bd79949431ac1d677b818a1f19a11cb606212eb381e3605dd8dfa150
157773063-20a0ed64-b9f8-4e0b-9d1e-0b65a3d4a6db.svg 579e05c55cb6d22ed77f240999a17c2409956650322427dd62a9ae25457b41cd
158298926-e45dafff-3544-4b69-96d6-d3bcc33fc76a.svg 0513d299f2ac25bbaba84629e98a175f57e59e765330f805718a89f88df31883
157774694-99820c51-8165-4908-a031-34fc371ac0d6.jpg 78e94dd81b344af5835280642e3af7639b49b304d96cd7be9f7b54d764d37da0
157772662-92b0dd3a-453f-4d18-b8be-9fa6efde52cf.png a1e4d9719e777dc0c40fd1c0226858a092fca5a4c51bb12bb5a3ea190900df51
PINS
test "$n" = 13
sed -i.bak 's#https://user-images.githubusercontent.com/1500684/#/rwa-placeholders/#g' "$file" && rm -f "$file.bak"
! grep -q 'user-images.githubusercontent.com' "$file"

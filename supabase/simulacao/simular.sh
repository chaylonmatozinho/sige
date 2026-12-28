#!/usr/bin/env bash
# Projetos fictícios de 2026 e 2027 no Supabase local.
#   supabase/simulacao/simular.sh carregar
#   supabase/simulacao/simular.sh remover
# Entra direto no contêiner do banco local, então não alcança a produção.
set -euo pipefail

banco=supabase_db_sige
pasta="$(cd "$(dirname "$0")" && pwd)"

case "${1:-}" in
  carregar | remover) ;;
  *) echo "Uso: $0 carregar|remover" >&2; exit 1 ;;
esac

if [ -n "${DOCKER_HOST:-}" ] && [[ "$DOCKER_HOST" != unix://* ]]; then
  echo "DOCKER_HOST aponta para outra máquina. Nada foi feito." >&2
  exit 1
fi
if ! docker ps --format '{{.Names}}' | grep -qx "$banco"; then
  echo "O Supabase local não está rodando. Na pasta do sige, rode: npx supabase start" >&2
  exit 1
fi

docker exec -i "$banco" psql -X -U postgres -d postgres -q < "$pasta/$1.sql"

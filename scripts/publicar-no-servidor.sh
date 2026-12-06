#!/usr/bin/env bash
# Publica um build do frontend no servidor, com volta automática.
# O workflow .github/workflows/deploy.yml copia este script e o pacote para /tmp
# do VPS e roda:
#   bash publicar-no-servidor.sh /tmp/frontend-<sha>.tgz index-XXXX.js
#
# 1. Extrai o pacote numa pasta nova, ao lado da publicada.
# 2. Troca as pastas de uma vez (a atual vira ".anterior").
# 3. Confere se o site passou a servir o bundle esperado.
# 4. Se não passou, devolve a pasta anterior e sai com erro.
#
# Variáveis (os padrões são os de produção; mudam só em teste):
#   DESTINO   pasta servida pelo Nginx   (/var/www/mycar_frontend)
#   SITE      endereço público           (https://mycar.joaokirst.com.br)
#   SUDO      comando para elevar        (sudo)
#   DONO      dono dos arquivos          (www-data:www-data)
#   TENTATIVAS / ESPERA                  (6 tentativas, 5 s)
set -euo pipefail

PACOTE="${1:?informe o pacote .tgz}"
ESPERADO="${2:?informe o nome do bundle esperado, ex.: index-AbC123.js}"
DESTINO="${DESTINO:-/var/www/mycar_frontend}"
SITE="${SITE:-https://mycar.joaokirst.com.br}"
SUDO="${SUDO-sudo}"
DONO="${DONO-www-data:www-data}"
TENTATIVAS="${TENTATIVAS:-6}"
ESPERA="${ESPERA:-5}"

NOVO="${DESTINO}.novo"
ANTERIOR="${DESTINO}.anterior"

bundle_servido() {
  curl -fsS --max-time 15 "${SITE%/}/" | grep -o 'assets/index-[^"]*\.js' | head -1 || true
}

echo "Preparando ${NOVO}"
$SUDO rm -rf "$NOVO"
$SUDO mkdir -p "$NOVO"
$SUDO tar -xzf "$PACOTE" -C "$NOVO"

if [ ! -f "$NOVO/index.html" ] || ! grep -q "assets/${ESPERADO}" "$NOVO/index.html"; then
  echo "Pacote inválido: index.html ausente ou sem assets/${ESPERADO}. Nada foi trocado."
  $SUDO rm -rf "$NOVO"
  exit 1
fi

if [ -n "$DONO" ]; then
  $SUDO chown -R "$DONO" "$NOVO"
fi

echo "Trocando a versão publicada"
$SUDO rm -rf "$ANTERIOR"
if [ -d "$DESTINO" ]; then
  $SUDO mv "$DESTINO" "$ANTERIOR"
fi
$SUDO mv "$NOVO" "$DESTINO"

for tentativa in $(seq 1 "$TENTATIVAS"); do
  servido="$(bundle_servido)"
  if [ "$servido" = "assets/${ESPERADO}" ]; then
    echo "Publicado: o site serve assets/${ESPERADO}."
    rm -f "$PACOTE"
    exit 0
  fi
  echo "Tentativa ${tentativa}: o site serve '${servido:-nada}', esperado assets/${ESPERADO}."
  sleep "$ESPERA"
done

echo "FALHA: o site não passou a servir o bundle novo. Voltando a versão anterior."
if [ -d "$ANTERIOR" ]; then
  $SUDO rm -rf "$DESTINO"
  $SUDO mv "$ANTERIOR" "$DESTINO"
  echo "Versão anterior restaurada."
else
  echo "Não havia versão anterior para restaurar."
fi
exit 1

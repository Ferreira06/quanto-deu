# QuantoDeu

Compras de supermercado a partir da NFC-e: histórico de preços, comparação entre mercados e lista de compras.

## Estrutura

    index.html, sw.js, manifest.webmanifest   entrada do app e PWA (precisam ficar na raiz)
    src/        código e estilo
    vendor/     bibliotecas de terceiros (PDF.js, jsQR)
    assets/     ícones
    tests/      testes (node tests/qr.test.mjs)
    firestore.rules   publicar no console do Firebase (inclua seu e-mail antes)

## Commits

Seguem [Conventional Commits](https://www.conventionalcommits.org/pt-br/): `feat`, `fix`, `refactor`, `docs`, `test`, `chore`.

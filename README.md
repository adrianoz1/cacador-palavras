# Caçador de Palavras

PWA simples para ajudar em jogos de formar palavras em tabuleiros 5x5.

## O que ele faz

- Mantem um tabuleiro editavel de 25 letras.
- Aceita upload de print e tenta detectar as letras automaticamente.
- Procura palavras em um dicionario inicial de portugues.
- Mostra o caminho para arrastar o dedo.
- Marca palavras usadas para evitar repeticao.
- Funciona offline depois de carregado, por service worker.

## Limite importante no iPhone

Um app comum no iOS nao consegue ler continuamente a tela de outro app nem desenhar uma camada por cima dele. Isso so seria possivel com APIs privadas, jailbreak, ou um fluxo manual com screenshot.

Por isso esta versao usa o caminho viavel:

1. Tire um print do jogo.
2. Abra o app e toque no botao `+`.
3. Escolha o print.
4. Confira as letras detectadas e toque em "Usar letras".
5. Toque nas palavras sugeridas para ver o caminho.

Exemplo para o tabuleiro do print:

```text
UFZRV MGOTA BIDHM PGMAE ANIJT
```

Tambem da para tocar em uma casa especifica do tabuleiro para corrigir so aquela letra.

O detector de print e propositalmente simples: ele procura os blocos roxos do tabuleiro e compara as letras brancas com modelos A-Z. Se o jogo mudar tema, fonte, inclinacao, ou se o print estiver cortado, pode ser necessario corrigir letras manualmente.

## Rodar localmente

```bash
python3 -m http.server 4173
```

Depois abra:

```text
http://localhost:4173
```

## Instalar no iPhone

Para instalar como app pelo Safari, publique estes arquivos em um endereco HTTPS, por exemplo Vercel, Netlify ou GitHub Pages. No iPhone:

1. Abra a URL no Safari.
2. Toque em Compartilhar.
3. Escolha "Adicionar a Tela de Inicio".

## Proximos passos bons

- Importar um dicionario PT-BR grande em `.txt`.
- Criar OCR de screenshot com uma versao nativa em Swift usando Vision.
- Adicionar configuracao de tamanho do tabuleiro e regras de adjacencia.

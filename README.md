# Versículo do Dia ✨

Página web leve, alegre e 100% otimizada para dispositivos móveis, ideal para ser aberta por um **chaveiro NFC** e hospedada gratuitamente no **GitHub Pages** (apenas HTML, CSS e JavaScript, sem banco de dados).

## Como funciona

- **Data do aparelho:** lê a data e o horário local do celular do usuário (`new Date()`) para exibir a saudação (*Bom dia*, *Boa tarde*, *Boa noite*), a data formatada em português e o versículo correspondente ao dia.
- **Versículos motivacionais e esperançosos:** coleção com **365 versículos** (um para cada dia do ano) selecionados em `verses.js`, acompanhados de tema e uma breve mensagem de encorajamento.
- **Compartilhamento rápido:** usa o compartilhamento nativo do celular (`navigator.share`) com fallback automático para copiar para a área de transferência.

## Como publicar no GitHub Pages

1. Crie um repositório no GitHub e envie os arquivos (`index.html`, `styles.css`, `verses.js`, `app.js`).
2. No repositório, acesse **Settings → Pages**.
3. Em **Build and deployment**, selecione **Deploy from a branch**, escolha a branch `main` e a pasta `/ (root)`.
4. Salve e aguarde alguns segundos para obter a URL (ex.: `https://seu-usuario.github.io/versiculoDia/`).
5. Grave essa URL na tag do seu chaveiro NFC usando um aplicativo como **NFC Tools**.

# Árvore de Natal do Rei 2K26

Aplicação web interativa mobile-first inspirada no formato *Deco My Tree*, onde amigos e familiares penduram enfeites e mensagens privadas em uma árvore de Natal virtual.

## Arquitetura (Serverless / Jamstack)

- **Front-End Estático:** HTML5, CSS3, JavaScript Vanilla (ES6+) e ilustrações vetoriais SVG (`index.html`, `static/`).
- **Back-End Serverless:** Google Apps Script (`backend-apps-script/Code.gs`) publicado como Web App.
- **Banco de Dados:** Planilha Google (`Arvore_Rei_2K26_DB`) com abas `Enfeites` e `Catalogo`.
- **Segurança:**
  - Listagem pública (`GET ?action=listar`) omite `email`, `mensagem` e `data_envio` (Zero Leak).
  - Senha administrativa armazenada em `PropertiesService` (`ADMIN_PASSWORD`) no Apps Script, nunca exposta no código-fonte.
  - Prevenção contra XSS (`textContent`) no front-end e contra *Formula Injection* no back-end.

## Deploy no GitHub + Vercel

1. **Subir para o GitHub:**
   ```bash
   git init
   git add .
   git commit -m "feat: Arvore de Natal do Rei 2K26"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/arvore-rei-natal-2k26.git
   git push -u origin main
   ```
2. **Publicar na Vercel:**
   - Acesse [vercel.com/new](https://vercel.com/new) e importe o repositório `arvore-rei-natal-2k26`.
   - Deixe **Framework Preset** como `Other` (estático, sem comando de build).
   - Clique em **Deploy**.
3. **Alternativa (GitHub Pages):**
   - No repositório do GitHub, acesse **Settings > Pages**, selecione a branch `main` e pasta `/ (root)`, e salve. Todos os caminhos usam `./static/...` e funcionam em subdiretórios.

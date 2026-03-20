# ResuméIA

Currículo adaptado para cada vaga com IA — Next.js + Google Gemini (gratuito).

## Como rodar localmente

```bash
# 1. Instalar dependências
npm install

# 2. Configurar a chave da API
cp .env.local.example .env.local
# Edite .env.local e adicione sua chave: GEMINI_API_KEY=AIzaSy-...
# Chave gratuita em: https://aistudio.google.com/app/apikey

# 3. Rodar em desenvolvimento
npm run dev
# Acesse http://localhost:3000
```

## Deploy na Vercel

### Opção A — Via GitHub (recomendado)

1. Suba o projeto para um repositório no GitHub
2. Acesse [vercel.com](https://vercel.com) → **Add New Project**
3. Importe o repositório
4. Em **Environment Variables**, adicione:
   - `GEMINI_API_KEY` = `AIzaSy-...`
5. Clique em **Deploy** — pronto!

### Opção B — Via CLI

```bash
npm i -g vercel
vercel
# Quando pedir env vars, adicione GEMINI_API_KEY
```

## Por que Gemini?

**100% gratuito** no plano Google AI Studio:
- 1.500 requisições/dia
- 15 requisições/minuto
- 1 milhão de tokens/minuto
- Modelo: `gemini-2.0-flash`

Obtenha sua chave em: https://aistudio.google.com/app/apikey

## Estrutura

```
resumeia/
├── pages/
│   ├── _app.tsx
│   ├── _document.tsx
│   ├── index.tsx             # Interface principal
│   └── api/
│       └── gemini.ts         # Proxy seguro → Google Gemini API
├── lib/
│   ├── claude.ts             # callClaude() → chama /api/gemini
│   └── templates.ts          # 3 templates de currículo HTML
├── .env.local.example
└── package.json
```

## Funcionalidades

- Extração automática de vaga por URL (Google Search grounding)
- Fallback: colar descrição manualmente
- Upload de currículo (.docx, .pdf, .txt)
- Geração em 🇧🇷 Português, 🇺🇸 English, 🇪🇸 Español
- 3 templates: Moderno, Clássico, Profissional
- Preview antes de baixar
- Download em PDF ou DOCX

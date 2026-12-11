# Hoverboard Brasil — código independente

Projeto React, TypeScript, TanStack Start (SSR), Vite, Tailwind CSS e Nitro. O código não contém dependências do editor original. As integrações externas precisam ser configuradas antes da publicação.

## Desenvolvimento local

Node.js 22.12+ (recomendado Node 22 LTS atualizado) e npm.

```sh
cp .env.example .env
npm install
npm run dev
```

## Produção (servidor Node.js)

```sh
npm run build
npm start
```

As rotas de servidor exigem um ambiente Node.js, não apenas hospedagem estática. O arquivo de bloqueio antigo referenciava um registro privado e foi retirado: gere e versione um novo `package-lock.json` após instalar. Instalação e build ainda precisam ser validados em ambiente com acesso ao npm.

## Banco e autenticação

Crie ou vincule um projeto Supabase próprio. Configure `.env` com a URL e a chave pública nos dois pares indicados, e a chave service role somente no servidor. Migre o esquema, políticas RLS, funções, usuários, dados e armazenamento conforme necessário. As migrações existentes em `supabase/migrations` e `drizzle/migrations` foram preservadas; revise se cobrem todo o estado remoto antes de aplicá-las. O ZIP original não continha backup dos dados remotos. Ajuste URLs de autenticação e, se usar um domínio Supabase personalizado, a política CSP. A configuração local usa um identificador novo; o vínculo com o projeto remoto deve ser feito explicitamente. Não publique as chaves privadas.

## Imagens

O arquivo `assets-pendentes.json` contém o inventário de 94 referências do pacote anterior, com caminhos locais e indicação das referências em uso. Os binários originais dessas referências não estavam no ZIP. Copie os arquivos originais para os caminhos listados, especialmente os marcados como `referenced: true`. O favicon usa o ICO que já existia. A imagem social externa foi removida e deve ser substituída por uma imagem própria. Os outros arquivos locais do projeto foram preservados.

## IA

Configure um provedor compatível com a API OpenAI usando `AI_BASE_URL`, `AI_API_KEY` e `AI_CHAT_MODEL`; `AI_CHAT_FALLBACK_MODEL` é opcional. Use modelos que suportem chamadas de ferramentas. O chat depende da configuração e do banco. Não foram fornecidas chaves nem migrados dados externos.

## SEO e integrações

O sitemap foi apontado para `https://hoverboardbrasil.com.br`, domínio já utilizado no código. As integrações Shopify, checkout e rastreamento foram mantidas sem alterações. Revise credenciais e serviços externos existentes e teste as rotas antes do deploy. O arquivo `_headers` é específico de plataformas que o interpretam; em servidor próprio aplique os cabeçalhos no proxy/hospedagem.

## Validação

A revisão estática não substitui instalação, build, testes funcionais, migração de dados e verificação visual. Não publique esta versão sem recuperar os arquivos de mídia e configurar os serviços.

Verificação realizada: análise sintática TypeScript/TSX, resolução estática dos imports internos com alias @ e busca textual por identificadores do editor original. Não foi possível instalar dependências porque o ambiente não consegue resolver o registro npm.

# Tráfego pago e SEO: palavras-chave e configuração

Guia para campanhas de Google Ads e Meta Ads do site da Dra. Letícia Cabeça.

## 1. Ativar a medição (obrigatório antes de anunciar)

Defina as variáveis de ambiente no provedor (Cloudflare/Vercel) e publique de novo:

| Variável | Exemplo | Para quê |
|---|---|---|
| `NEXT_PUBLIC_GA4_ID` | `G-XXXXXXX` | Google Analytics 4 |
| `NEXT_PUBLIC_GOOGLE_ADS_ID` | `AW-1234567890` | Tag do Google Ads |
| `NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL` | `AW-1234567890/AbCdEfGh` | Conversão "Lead" (clique no WhatsApp e início de pagamento) |
| `NEXT_PUBLIC_META_PIXEL_ID` | `1234567890` | Meta Pixel (Facebook/Instagram) |

Sem essas variáveis nada é carregado. A política de segurança (CSP) libera Google e Meta automaticamente só quando elas existem.

Eventos enviados:

| Ação no site | GA4 / Google Ads | Meta |
|---|---|---|
| Clique em qualquer link de WhatsApp | `whatsapp_click` + conversão Lead | `Contact` |
| Clique em botão que leva à inscrição | `plan_click` | `ViewContent` |
| Envio do formulário de pagamento | `begin_checkout` + conversão Lead | `InitiateCheckout` |

As UTMs (`utm_source`, `utm_campaign`, `gclid`, `fbclid`...) da primeira página são guardadas na sessão e enviadas junto com cada evento.

Próximo passo recomendado: disparar `purchase` quando o webhook do Asaas confirmar o pagamento (API de Conversões do Meta e conversões offline do Google), para otimizar por venda e não só por lead.

## 2. Landing pages por intenção

| Intenção da busca | Página de destino | Por quê |
|---|---|---|
| Quer contratar / preço | `/inscricao/?plano=start-nutri` (ou `lc30`, `lc60`) | Plano já vem selecionado; menos cliques até pagar |
| Quer conversar antes | `/contato/` | WhatsApp em destaque |
| Pesquisa sobre a profissional | `/quem-sou-eu/` | Autoridade (doutorado, CRN) |
| Conteúdo / topo de funil | `/materiais/` | Guias gratuitos, bom para remarketing |
| Genérica | `/` | Página principal com planos e FAQ |

Use sempre UTMs, por exemplo: `/inscricao/?plano=lc30&utm_source=google&utm_medium=cpc&utm_campaign=nutri-online-emagrecer`.

## 3. Google Ads: grupos de palavras-chave

Use correspondência de frase `"..."` e exata `[...]`. Evite ampla no início.

**Grupo A, Nutricionista online (principal)**
- "nutricionista online"
- [consulta nutricionista online]
- "consulta com nutricionista online"
- "nutricionista online preço"
- "nutricionista online barato"
- "atendimento nutricional online"
- "acompanhamento nutricional online"

**Grupo B, Emagrecimento**
- "nutricionista para emagrecer"
- "nutricionista online para emagrecer"
- "dieta para emagrecer com nutricionista"
- "reeducação alimentar online"
- "emagrecer sem dieta restritiva"

**Grupo C, Plano alimentar**
- "plano alimentar individualizado"
- "dieta personalizada online"
- "cardápio personalizado nutricionista"
- "montar dieta com nutricionista"

**Grupo D, Local (Belém e Pará)**
- "nutricionista em Belém"
- "nutricionista Belém PA"
- "melhor nutricionista de Belém"
- "nutricionista online Belém"

**Grupo E, Marca (barato e protege o nome)**
- [letícia cabeça nutricionista]
- [dra letícia cabeça]
- "leticia cabeca"

**Palavras negativas (adicione na conta toda)**
grátis, gratuito, curso, faculdade, graduação, concurso, salário, vaga, emprego, estágio, o que faz, como ser, pdf, apostila, livro, SUS, plano de saúde, convênio, veterinário, pet, cachorro, gato, receita de bolo.

Obs.: "grátis" e "pdf" podem ser úteis numa campanha separada para `/materiais/`, então mantenha as negativas só nas campanhas de venda.

## 4. Anúncios responsivos de pesquisa (sugestões)

Títulos (até 30 caracteres):
1. Nutricionista Online
2. Consulta com Nutricionista
3. Planos a partir de R$ 100
4. Doutora em Bioquímica
5. Sem Dieta Restritiva
6. Plano Alimentar Individual
7. Atendimento em Todo o Brasil
8. Suporte pelo WhatsApp
9. Dra. Letícia Cabeça
10. Pague com Pix ou Cartão
11. Comece Hoje Mesmo
12. Nutrição com Base Científica

Descrições (até 90 caracteres):
1. Plano alimentar feito para a sua rotina, sem terrorismo nutricional. Atendimento online.
2. Nutricionista CRN-7 e Doutora em Bioquímica. Escolha seu plano e comece hoje.
3. Start Nutri, LC30 ou LC60: consultas online, app de dieta e suporte no WhatsApp.
4. Exames analisados, metas claras e acompanhamento de perto. Fale comigo agora.

Extensões: sitelinks para Planos, Quem sou eu, Contato e Materiais; frase de destaque "Pix ou cartão", "100% online", "CRN-7 20308"; extensão de preço com os três planos; extensão de chamada/WhatsApp.

## 5. Índice de qualidade (Quality Score)

O que já foi feito neste site:
- Títulos e descrições das páginas agora contêm as palavras dos anúncios ("nutricionista online", "emagrecer", "plano alimentar", preço).
- Dados estruturados com FAQ, preços dos planos (OfferCatalog) e localização (Belém, PA), que reforçam relevância e podem gerar resultados ricos.
- Página de inscrição abre com o plano já escolhido pelo link do anúncio.

O que ainda ajuda (sem mexer no visual):
- Um grupo de anúncios por grupo de palavras acima, com a palavra principal no Título 1.
- Mandar o tráfego "preço/contratar" direto para `/inscricao/?plano=...` e o genérico para `/`.
- Medir velocidade no PageSpeed (celular) depois de publicar; o vídeo/efeitos do redesenho devem ficar abaixo de 2,5 s de LCP.

## 6. Meta Ads (Instagram/Facebook)

- Evento de otimização: `Contact` (WhatsApp) no começo; `InitiateCheckout` quando houver volume (cerca de 50 por semana).
- Públicos: aberto (Advantage+) com idade 25–55, Brasil; remarketing de quem visitou `/inscricao/` e não pagou; semelhante a compradores quando houver lista.
- Interesses de partida: alimentação saudável, emagrecimento, nutrição, academia, bem-estar, receitas fit.
- Criativos: vídeo curto da Dra. falando (Reels), carrossel dos 3 planos, depoimento escrito com autorização.

## 7. Regras de publicidade (atenção)

- Código de Ética do Nutricionista (CFN) proíbe fotos de "antes e depois" de pacientes e promessa de resultado garantido. Não use "perca X kg em Y dias".
- Políticas do Meta para perda de peso: público 18+, sem imagens de corpo em close focando a perda de peso, sem textos que apontem características pessoais ("Você está acima do peso?").
- Google Ads trata saúde como categoria sensível: o texto dos anúncios deve ser informativo, sem alegações médicas.

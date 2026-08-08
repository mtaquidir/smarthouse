# Google Ads — Smart House (setup pelo Cursor)

Este pasta tem o plano da campanha de Pesquisa para Maputo.
O Cursor cria a campanha na tua conta **depois** de teres as credenciais.

## O que precisas de enviar (formulário de secrets)

| Secret | Onde obter |
| --- | --- |
| `GOOGLE_ADS_DEVELOPER_TOKEN` | Google Ads → API Center |
| `GOOGLE_ADS_CLIENT_ID` | Google Cloud → OAuth Desktop |
| `GOOGLE_ADS_CLIENT_SECRET` | Google Cloud → OAuth Desktop |
| `GOOGLE_ADS_CUSTOMER_ID` | ads.google.com (canto superior direito) |
| `GOOGLE_ADS_REFRESH_TOKEN` | opcional — o Cursor pode gerar |
| `GOOGLE_ADS_LOGIN_CUSTOMER_ID` | só se usares conta MCC |

## Também responde na conversa

1. Orçamento diário (ex.: `10 USD/dia` ou valor em MZN)
2. Campanha `PAUSED` (recomendado) ou `ENABLED`

## Ficheiros

- `campaign-plan.json` — palavras-chave, anúncios e estrutura
- `create-campaign.mjs` — script que o Cursor corre após autenticação

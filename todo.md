# Hortas Cariocas — TODO

## Funcionalidades Implementadas

- [x] Configuração do tema verde/natureza (theme.config.js)
- [x] Ícones SF Symbols / Material Icons mapeados
- [x] Componente MetricCard com suporte a tema
- [x] Componente BarChart com suporte a tema
- [x] Componente ThemedText e ThemedView
- [x] Hook use-access-code para autenticação local
- [x] Hook use-theme-color para cores do tema
- [x] Tab bar com 5 abas: Início, Comparar, Mapa, Rankings, Perfil
- [x] Tela de Login com código de acesso e modo demo
- [x] Dashboard (Home) com filtros de ano e tipo
- [x] Dashboard: cards de métricas (produção anual, mensal, trimestral, APs)
- [x] Dashboard: gráfico de barras mensal
- [x] Dashboard: resumo trimestral
- [x] Tela Comparativo com visão anual e trimestral
- [x] Comparativo: gráfico horizontal de barras por AP
- [x] Comparativo: detalhes por AP com estatísticas
- [x] Tela Mapa com SVG do Rio de Janeiro
- [x] Mapa: cores por intensidade de produção
- [x] Mapa: painel de detalhes ao selecionar AP
- [x] Mapa: lista de todas as APs
- [x] Tela Rankings com modo Por AP e Por Horta
- [x] Rankings: medalhas para top 3
- [x] Rankings: barras de progresso proporcionais
- [x] Rankings: navegação para detalhes de horta
- [x] Tela Detalhes de Horta com dados completos
- [x] Detalhes: gráfico mensal e tabela de produção
- [x] Tela Perfil com informações do usuário
- [x] Perfil: logout com confirmação
- [x] Rota /horta/[nome] para detalhes de horta
- [x] Integração com servidor tRPC (endpoints demo e production)
- [x] Integração com Google Sheets (via servidor)
- [x] Suporte a múltiplos anos (2023, 2024, 2025)
- [x] Arquivo design.md com plano de design
- [x] Logo e branding do aplicativo

## Melhorias Futuras

- [ ] Busca de hortas por nome
- [ ] Exportação de dados (CSV/JSON) via expo-sharing
- [ ] Comparativo entre anos (gráfico multi-ano)
- [ ] Notificações de atualização de dados
- [ ] Modo offline com cache local

## Migração para Planilha Única

- [x] Analisar estrutura da nova planilha Google Sheets unificada (abas 2023/2024/2025/2026)
- [x] Reescrever sheets.ts para ler planilha única com abas por ano
- [x] Converter dados de 2023 e 2024 de toneladas para quilos
- [x] Suporte a campo "Data de abertura" (compatibilizar horta com ano/mês)
- [x] Suporte a campo "Código" da horta
- [x] Suporte a campos "Latitude" e "Longitude" para mapa
- [x] Suporte a campo "N° de Multirantes"
- [x] Suporte a campo "Produção Percapta" e ranking por percapta
- [x] Atualizar tela de detalhes da horta com novos campos
- [x] Atualizar tela de mapa com coordenadas reais
- [x] Atualizar rankings com opção de Produção Percapta
- [x] Suporte ao ano 2026 (dados parciais por mês)

## Busca e Filtros

- [x] Campo de busca na tela de Rankings (filtrar por nome, bairro ou AP)
- [x] Filtro rápido por tipo (Escolar / Comunitária / Todas) na tela de Rankings

## Bugs

- [x] Aba de Início não exibe dados (corrigido: endpoints production convertidos para publicProcedure)
- [x] Gráfico de produção mensal exibe apenas 6 meses — corrigido para 12 meses com scroll horizontal
- [x] Gráfico de barras comparativo anual (2023–2026) na tela Comparativo
- [x] Filtros por tipo (Todas / Escolar / Comunitária) na tela Comparativo

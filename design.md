# Hortas Cariocas — Design Document

## App Concept
Dashboard móvel para monitoramento da produção de hortas urbanas no Rio de Janeiro, organizado por Áreas de Planejamento (APs). O app é voltado para gestores e técnicos do programa Hortas Cariocas.

---

## Color Palette

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `primary` | `#2E7D32` | `#4CAF50` | Ações principais, botões, ícones ativos |
| `background` | `#FFFFFF` | `#151718` | Fundo das telas |
| `surface` | `#F1F8E9` | `#1E2022` | Cards, seções |
| `foreground` | `#263238` | `#ECEDEE` | Texto principal |
| `muted` | `#607D8B` | `#9BA1A6` | Texto secundário, ícones inativos |
| `border` | `#E0E0E0` | `#2C2F33` | Bordas, divisores |
| `success` | `#4CAF50` | `#66BB6A` | Estados positivos |
| `warning` | `#FFC107` | `#FFCA28` | Alertas, modo demo |
| `error` | `#E57373` | `#EF9A9A` | Erros, logout |
| `accent` | `#FFC107` | `#FFC107` | Destaques, medalhas |

---

## Screen List

### 1. Login / Splash
- Tela de entrada com logo e campo de código de acesso
- Botão "Ver Demonstração" para acesso sem login
- Validação local via AsyncStorage

### 2. Dashboard (Home)
- Saudação personalizada + ano selecionado
- Filtros: Ano (2023/2024/2025) + Tipo (Todas/Escolar/Comunitária)
- Cards de métricas: Produção Anual, Mês Atual, Trimestre, APs
- Gráfico de barras: Produção Mensal (primeiros 6 meses)
- Resumo trimestral em lista

### 3. Comparativo
- Seletor de ano e modo (Anual/Trimestral)
- Card de total de produção com destaque verde
- Gráfico horizontal de barras por AP com percentuais
- Detalhes por AP: hortas, média por horta
- Visão trimestral com breakdown por AP

### 4. Mapa das APs
- Mapa SVG simplificado do Rio de Janeiro com 5 APs
- Cores por intensidade de produção (verde claro → verde escuro)
- Legenda de cores
- Painel de detalhes ao selecionar AP
- Lista de todas as APs com produção total

### 5. Rankings
- Seletor de ano
- Modo: Por AP / Por Horta
- Filtro de período: Anual / Trimestre / Mensal
- Lista ranqueada com medalhas (ouro/prata/bronze) para top 3
- Barra de progresso proporcional
- Navegação para detalhes de horta

### 6. Detalhes da Horta
- Navegação de volta via botão
- Seletor de ano
- Header com ícone, nome, badges de AP e tipo
- Cards de métricas: Produção Total, Média Mensal, Melhor Mês, Área
- Gráfico de barras mensal
- Tabela mensal com barras de progresso
- Endereço (se disponível)

### 7. Perfil
- Estado: autenticado ou não
- Card de usuário com status ativo
- Estatísticas rápidas (hortas, APs, ano)
- Informações do app (versão, fonte de dados)
- Botão de logout com confirmação

---

## Key User Flows

### Fluxo Principal (Autenticado)
1. Usuário abre o app → tela de login
2. Digita código → acesso liberado → Dashboard
3. Navega pelos tabs: Dashboard → Comparativo → Mapa → Rankings
4. Na aba Rankings, toca em uma horta → Tela de Detalhes
5. Volta via botão "Voltar"

### Fluxo Demo
1. Usuário toca "Ver Demonstração" → Dashboard com banner amarelo
2. Acessa todos os dados públicos (endpoint demo)
3. Pode fazer login a qualquer momento via banner ou aba Perfil

---

## Typography
- Títulos de tela: 28px, bold
- Subtítulos: 14px, muted
- Valores de métricas: 22-28px, bold
- Labels: 12-14px, regular/medium
- Corpo: 14-16px, regular

---

## Component Architecture
- `MetricCard`: Card com ícone, valor, título e tendência
- `BarChart`: Gráfico de barras vertical customizado
- `ThemedText`: Texto com suporte a tema claro/escuro
- `ThemedView`: View com cor de fundo do tema
- `IconSymbol`: Ícones SF Symbols (iOS) / Material Icons (Android/Web)
- `ScreenContainer`: Container com SafeArea

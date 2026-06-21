# ⚠️ REGRAS DO PROJETO — LEITURA OBRIGATÓRIA

> **REGRA 0 (ANTES DE TUDO): OLHAR PARA ESTE FICHEIRO.**
>
> Antes de iniciar qualquer tarefa, qualquer alteração, qualquer commit,
> qualquer resposta ao utilizador — ler este ficheiro completo.
> Em caso de conflito entre esta especificação e qualquer instrução anterior,
> registrada em conversas anteriores, worklog ou memória,
> **esta especificação prevalece**.

---

## 1. IDENTIDADE DA APP

| Campo              | Valor obrigatório                                  |
|--------------------|----------------------------------------------------|
| Nome da App        | **Legado**                                         |
| Login (sob ícone)  | **Legado** + subtitle **Resumo Mensal Médicos**    |
| Copyright rodapé   | **© 2026 3 Kambas — Criado e Desenvolvido por Oliveira Baltazar, MD** |

### Locais onde o nome DEVE aparecer como "Legado":
- `CardTitle` do ecrã de login → `Legado`
- `CardTitle` do card do menu (Mapa Interno) → **mantém "Mapa Interno"** (não alterar para "Legado")
- Header dentro da app (modo OBMC) → `Legado`
- Backup filename prefix: `Legado_Backup_*.json` (mantém-se)

### Locais onde o copyright DEVE aparecer (formato completo):
- Rodapé do ecrã de login
- Rodapé do menu
- Rodapé dentro da app (modos OBMC e Especialista)

Formato exato:
```
© 2026 3 Kambas — Criado e Desenvolvido por Oliveira Baltazar, MD
```

> **PROIBIDO** usar "Médico Interno" em qualquer local visível ao utilizador.
> Pode permanecer apenas em metadados internos não-visíveis (keywords SEO),
> desde que não apareça na UI.

---

## 2. ALTERAÇÕES À UI — PROIBIDAS POR DEFAULT

> **É EXPRESSAMENTE PROIBIDO ALTERAR A UI SEM PEDIDO EXPLÍCITO DO UTILIZADOR.**

Isto inclui (lista não exaustiva):
- Cores, tamanhos, espaçamentos, fontes
- Layout, posicionamento, ordem de elementos
- Textos visíveis (labels, títulos, botões, placeholders, toasts)
- Ícones e logótipos
- Comportamento de navegação
- Estrutura de tabs / secções / dialogs

**Exceção única:** o utilizador pedir explicitamente por escrito.
Quando em dúvida, **perguntar antes**, nunca assumir.

---

## 3. GESTÃO DE ESTADO — COMMITS OBRIGATÓRIOS

Toda e qualquer alteração ao projeto DEVE seguir este fluxo:

1. Ler este ficheiro (`REGRAS.md`) antes de começar. **(Regra 0)**
2. Verificar `git log --oneline -20` e o estado atual dos ficheiros relevantes.
3. Fazer a alteração solicitada **e apenas essa**.
4. Verificar diff (`git diff`) — confirmar que nada fora do escopo foi mexido.
5. **Commit obrigatório** com mensagem descritiva:
   ```
   <tipo>(<escopo>): <descrição curta>

   - O que foi alterado
   - Porque foi alterado
   - Referência ao pedido do utilizador
   ```
6. Atualizar `worklog.md` com a entrada correspondente.

### Tipos de commit permitidos:
- `feat` — nova funcionalidade
- `fix` — correção de bug
- `style` — alteração visual solicitada
- `refactor` — refactor sem mudança de comportamento
- `docs` — documentação
- `chore` — tarefas de manutenção

### PROIBIDO:
- Fazer múltiplas alterações não relacionadas no mesmo commit.
- Apagar ou reverter alterações anteriores sem ver o histórico primeiro.
- Substituir valores previamente definidos pelo utilizador
  (ex.: voltar a por "Médico Interno" quando foi pedido "Legado").
- Empacotar / distribuir (`.zip`, `.html`) sem commit prévio.

---

## 4. TEMPLATES DE REFERÊNCIA

Os ficheiros em `/home/z/my-project/upload/` são a **fonte de verdade** para
a geração de Excel. Qualquer divergência entre o código e estes templates,
os templates ganham.

### 4.1 — MAPA de Internos (OBMC)
- Template: `upload/MAPA tamplate.xlsx`
- Especificação: `upload/MAPA tamplate.json`
- Usado por: motor `src/lib/excel-export.ts` (modo OBMC)

### 4.2 — Relatório Mensal da Especialidade
- Template: `upload/Relatório mensal do mapa especialidade.xlsx`
- Especificação: `upload/Relatório mensal do mapa especialidade.json`
- Usado por: motor `src/lib/excel-export-especialista.ts` (modo Especialista)

### Quando há dúvida sobre formatação Excel:
1. Abrir o `.xlsx` de referência (ou o `.json` com a especificação).
2. Comparar célula a célula / linha a linha / estilo a estilo.
3. Ajustar o motor para corresponder **exatamente**.
4. Validar com script de teste antes de entregar.

---

## 5. RELATÓRIO MENSAL DA ESPECIALIDADE — REGRAS DE FORMATAÇÃO

Aplicam-se a TODAS as folhas do workbook exportado pela função
`exportEspecialistaExcel` (folha Relatório Mensal + folhas categoria + Identificacao + Listas):

### 5.1 Altura das linhas
- **Altura de TODAS as linhas: 14,7** (exato, em todos os sheets, sem exceções).
- Cada `<row>` no XML deve ter `ht="14.7"` e `customHeight="1"`.
- `<sheetFormatPr>` deve ter `defaultRowHeight="14.7"` e `customHeight="1"`.
- `x14ac:dyDescent` deve ser `0.25` (não o default 55 do ExcelJS).

### 5.2 Fonte
- **Fonte: Arial 12pt** em toda a folha Relatório Mensal.
- Calibri 10pt pode manter-se nas folhas categoria auxiliares (Enfermaria,
  Urgencia, etc.) — apenas onde o template original assim o especifica.

### 5.3 Cores de fundo
- **É PROIBIDO usar a cor preta (`#000000`) como fundo de qualquer célula.**
- Cabeçalhos coloridos devem seguir as cores do template (verdes, azuis,
  cinzentos, conforme categoria).
- Fundos pretos para "esconder" texto ou fazer efeitos visuais são proibidos.

---

## 6. MAPA DE INTERNOS (OBMC) — REGRAS DE CONTEÚDO

Aplicam-se ao motor `src/lib/excel-export.ts` (folha OBMC):

### 6.1 Evitar duplicação
- **Não escrever duplicado:** mês, ano, e "Chefe do Serviço".
- Estes valores devem aparecer UMA única vez no documento, no local correto
  definido pelo template `MAPA tamplate.xlsx`.
- Se o template usar fórmulas (`=Identificacao!B5`) para repetir valores,
  manter as fórmulas — nunca escrever o valor literal duplicado.

---

## 7. FLUXO OBRIGATÓRIO ANTES DE QUALQUER TAREFA

```
┌─────────────────────────────────────────────────┐
│  0. Ler REGRAS.md completo (este ficheiro)      │
│  1. git log --oneline -20                       │
│  2. git status                                  │
│  3. Ler worklog.md (últimas 3 entradas)         │
│  4. Confirmar que a tarefa não viola:           │
│     - Regra 1 (identidade "Legado" / "3 Kambas")│
│     - Regra 2 (UI proibida)                     │
│     - Regra 4 (templates)                       │
│     - Regra 5 (Especialidade: 14.7/Arial/preto) │
│     - Regra 6 (OBMC: sem duplicados)            │
│  5. Executar a tarefa pedida e SÓ essa          │
│  6. git diff → validar escopo                   │
│  7. git commit                                  │
│  8. Atualizar worklog.md                        │
│  9. Reportar ao utilizador                      │
└─────────────────────────────────────────────────┘
```

---

## 8. SANÇÕES POR VIOLAÇÃO

Se uma destas regras for violada:
- Reverter imediatamente o commit ofensivo.
- Documentar a violação no `worklog.md`.
- Pedir desculpa ao utilizador (sim, isto é regra).

---

## 9. HISTÓRICO DE ALTERAÇÕES A ESTE FICHEIRO

| Data       | Autor              | Alteração                                       |
|------------|--------------------|-------------------------------------------------|
| 2026-06-21 | Oliveira Baltazar  | Criação inicial (Regra 0 + 8 regras + histórico)|
| 2026-06-21 | Oliveira Baltazar  | Ajuste: CardTitle do menu mantém "Mapa Interno" |

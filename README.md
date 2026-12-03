# Santtoos Nails — Landing Page + Agendamento + Painel Administrativo

Landing page profissional de manicure com agendamento online real, integração
WhatsApp e painel administrativo completo.

## Stack

- **Next.js** (App Router) + **TypeScript**
- **Tailwind CSS v4**
- **PostgreSQL** + **Drizzle ORM**
- **React 19**

## Como rodar

```bash
npm install
cp .env.example .env   # ou mantenha o .env existente com DATABASE_URL
npx drizzle-kit push   # cria/atualiza as tabelas
npm run dev
```

> O app aplica um **seed automático** na primeira execução: configurações,
> serviços, galeria, depoimentos e o usuário administrador.

### Índice anti-conflito (recomendado)

Para garantir no banco a impossibilidade de duplo agendamento (proteção contra
concorrência):

```sql
CREATE UNIQUE INDEX IF NOT EXISTS uq_appointments_active_slot
  ON appointments(date, start_time)
  WHERE status <> 'cancelado';
```

A aplicação também valida disponibilidade no backend a cada criação.

## Acesso administrativo

- URL: `/admin`
- E-mail: `admin@santtoosnails.com.br`
- Senha: `santtoos123`

> **Importante:** troque a senha em produção (tabela `admins`, hash com
> scrypt em `src/lib/auth.ts`).

## Estrutura

| Caminho | Descrição |
| --- | --- |
| `src/app/page.tsx` | Landing page (hero, sobre, serviços, galeria, depoimentos, contato) |
| `src/components/booking/BookingModal.tsx` | Fluxo de agendamento em 4 etapas |
| `src/app/admin/**` | Painel: dashboard, agenda, serviços, clientes, galeria, configurações |
| `src/app/api/**` | Rotas: auth, slots, appointments, blocks, dashboard, clients, services, gallery, testimonials, settings |
| `src/lib/availability.ts` | Regras de horários (expediente, buffer, folgas, conflitos) |
| `src/lib/whatsapp.ts` | Geração de links `wa.me` com mensagem automática |
| `src/db/schema.ts` | Esquema do banco (settings, services, clients, appointments, time_blocks, gallery, testimonials, admins, sessions) |

## Regras de agendamento

1. **Expediente**: abre/fecha e dias de atendimento vêm de `settings`.
2. **Duração do serviço**: o fim do atendimento não pode ultrapassar o horário de fechamento.
3. **Intervalo**: `slotInterval` (padrão 30 min) define o passo dos horários.
4. **Preparação**: `bufferMinutes` (padrão 15 min) após cada atendimento fica indisponível.
5. **Folgas**: dias sem atendimento bloqueiam agendamento; bloqueios manuais na agenda.
6. **Antecedência**: agendamentos para "hoje" exigem `minAdvanceMinutes` (padrão 60 min).
7. **Sem conflito**: agendamentos e bloqueios ocupados nunca aparecem como livres;
   o backend revalida e o índice único impede corrida simultânea.

## WhatsApp

- **Botão flutuante** em todas as páginas do site (oculto no painel).
- **Agendamento pelo site**: registrado no sistema, status *confirmado*,
  origem *site* + botão de envio da mensagem automática de confirmação.
- **Solicitação via WhatsApp**: origem *whatsapp*, criada pela profissional no
  painel com status *pendente* até a confirmação.

## Segurança

- Senha com hash **scrypt** (salt aleatório + comparação em tempo constante).
- Sessão com token aleatório em cookie `httpOnly` (7 dias), revogável.
- Todas as rotas administrativas exigem sessão válida (401 senão).
- A landing page expõe apenas dados públicos (sem informações do painel).


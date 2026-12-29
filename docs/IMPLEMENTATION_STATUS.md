# NumberBridge Marketplace — implementação

## Já presente no repositório
- Frontend React + TypeScript + TanStack Start, Tailwind e componentes UI.
- Autenticação Supabase e rotas autenticadas.
- Páginas de compra, carteira, ativações, conta, notificações e suporte.
- Catálogo servido por funções SQL (países, operadores e ofertas).
- Fluxo de compra server-side com reserva idempotente e débito transacional.
- Contrato de adaptadores independentes de fornecedores; o registo está vazio de propósito até existir um fornecedor real e credenciais.
- Gestão administrativa e depósitos manuais descritos na aplicação e no backend existente.

## Não ativado sem configuração externa
- Nenhum fornecedor de números está registado; compras reais são recusadas até ser instalado um adaptador e adicionadas credenciais reais.
- E-Mola/M-Pesa só podem receber depósitos após configurar os métodos e dados de receção no painel administrativo.
- Aplicar e validar migrações no projeto Supabase ligado antes de produção.
- Configurar URL de produção, SMTP/verificação de e-mail, armazenamento privado de recibos, segredos e políticas de webhook.
- Rever políticas RLS com o esquema efetivamente instalado e executar testes de integração.

## Segurança
- Não colocar chaves secretas de fornecedores no navegador ou no Git.
- Nunca creditar depósitos manuais automaticamente; aprovação administrativa deve ser idempotente.
- Usar apenas casos de verificação permitidos por lei e pelos termos dos serviços envolvidos.

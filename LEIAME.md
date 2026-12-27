# n8n-nodes-ztitusone (em português)

> O `README.md` está em inglês porque o n8n exige documentação só em inglês para verificar o nó. Este ficheiro é a mesma informação em português de Portugal.

Envie e receba mensagens de WhatsApp no [n8n](https://n8n.io) com o [Z·TitusOne](https://z.titusone.pt), a API de WhatsApp compatível com a Z-API: os mesmos caminhos, cabeçalhos, corpos e webhooks, a preço fixo por número e sem custo por mensagem.

O pacote traz dois nós:

- **Z·TitusOne**: envia mensagens (texto, imagem, documento, áudio, vídeo, localização, link, botões de resposta, lista de opções, reação), apaga mensagens, verifica números, lê conversas, gere grupos e configura a instância. Pode ser usado como ferramenta pelo agente de IA do n8n.
- **Z·TitusOne Trigger**: arranca um workflow quando chega uma mensagem, quando uma mensagem sai ou é lida, ou quando o número liga ou desliga.

## Instalação

No n8n instalado no seu servidor:

1. **Settings > Community Nodes**.
2. **Install**.
3. Escreva `n8n-nodes-ztitusone` e confirme.

Os nós aparecem ao procurar «Z·TitusOne» ou «WhatsApp». Guia completo: [instalação de nós da comunidade](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credenciais

Precisa de uma conta Z·TitusOne com um número de WhatsApp ligado (uma **instância**).

1. Crie a conta em [z.titusone.pt](https://z.titusone.pt).
2. No painel, **Instâncias › Nova instância**, e ligue o número com o código de 8 caracteres ou o QR.
3. Abra **Detalhes da instância** e copie as credenciais.
4. No n8n, crie uma credencial **Z·TitusOne API**:

| Campo | Onde está | Obrigatório |
|---|---|---|
| Instance ID | Detalhes da instância | Sim |
| Instance Token | Detalhes da instância | Sim |
| Client Token | Detalhes da instância (vai no cabeçalho `Client-Token`) | Sim |
| Webhook Secret | Painel › Webhooks, se tiver definido um segredo | Não |
| Base URL | Deixe o valor de origem, `https://z.titusone.pt` | Não |

O n8n testa a credencial com `GET /status`. Com um ID, token ou Client-Token errados, o teste falha.

Com o **Webhook Secret** preenchido, o nó de gatilho confirma o cabeçalho `X-ZTitus-Signature` de cada evento (`sha256=` seguido do HMAC-SHA256, em hexadecimal, de `"<X-ZTitus-Timestamp>.<corpo cru>"`) e recusa (401) os eventos sem assinatura, com assinatura errada ou com mais de 5 minutos.

Guarde o token e o Client-Token só para si: quem os tiver controla o número.

## Operações

Os números levam o indicativo do país e só algarismos, por exemplo `351912345678`; o nó tira os `+`, espaços e traços. Os grupos terminam em `-group`.

| Recurso | Operação | Rota da API |
|---|---|---|
| Message | Send Text, Send Image, Send Document, Send Audio, Send Video, Send Location, Send Link, Send Buttons, Send Option List, Send Reaction | `POST /send-…` |
| Message | Delete (para todos ou só para mim) | `DELETE /messages` |
| Contact | Check Number | `GET /phone-exists/{phone}` |
| Contact | Get Profile Picture | `GET /profile-picture` |
| Chat | Get (detalhes de uma conversa) | `GET /chats/{phone}` |
| Chat | Get Many (com Return All ou Limit) | `GET /chats` |
| Group | Create | `POST /create-group` |
| Group | Add Participants (grupo escolhido numa lista ou por ID) | `POST /add-participant` |
| Group | Get Many | `GET /groups` |
| Instance | Get Status | `GET /status` |
| Instance | Set Webhook URL | `PUT /update-every-webhooks` |

Os envios devolvem logo `{ "zaapId", "messageId", "id" }`. A imagem, o documento, o áudio e o vídeo podem vir de um URL, de Base64 ou de um ficheiro binário de um nó anterior. As opções adicionais incluem a espera antes do envio, o tempo a «escrever…», responder a uma mensagem, visualização única, legendas e nome do ficheiro.

**Como ferramenta do agente de IA:** ligue o nó à entrada **Tools** de um nó **AI Agent** e deixe o modelo preencher os campos com `$fromAI()`. Limite a ferramenta à operação de que precisa (por exemplo **Message › Send Text**).

## Gatilho (Z·TitusOne Trigger)

- **Trigger On**: Message Received (`ReceivedCallback`), Message Sent (`DeliveryCallback`), Message Status Changed (`MessageStatusCallback`), Connected, Disconnected e Chat Presence.
- **Opções**: «Ignore Messages Sent by Me» (ligada de origem) e «Ignore Group Messages».

Ao ativar o workflow (ou em **Listen for test event**), o nó chama `PUT /update-every-webhooks` com o endereço do n8n; ao desativar, limpa-o. **Isto substitui o webhook da instância**: outro sistema que recebesse os eventos desta instância deixa de os receber enquanto o gatilho estiver ativo. Use uma instância por gatilho do n8n, ou volte a pôr o endereço no painel depois.

O endereço do webhook tem de ser público e em HTTPS (n8n Cloud, ou n8n próprio com `WEBHOOK_URL` público).

## Exemplos de workflows

1. **Resposta automática:** importe `examples/auto-reply.json` (no n8n, **Workflows › Import from File**), escolha a credencial nos dois nós Z·TitusOne e ative. Gatilho em Message Received → nó **If** (só mensagens de texto) → **Send Text** para `{{ $('Z·TitusOne Trigger').item.json.phone }}`, como resposta à mensagem recebida.
2. **Enviar um PDF:** um nó que dê um ficheiro binário (HTTP Request com resposta em ficheiro, Google Drive › Download…) → **Send Document** com **Input Type** = **Binary File** e **Input Binary Field** = `data`.
3. **Verificar o número antes do primeiro envio:** **Contact › Check Number** → **If** `{{ $json.exists }}` → **Send Text**; se não tiver WhatsApp, envie e-mail ou SMS.
4. **Assistente de WhatsApp com IA:** gatilho → **AI Agent** com memória por `{{ $json.phone }}` e o texto `{{ $json.text.message }}` → **Send Text** com a resposta do agente.
5. **Vindo da Z-API:** os workflows com o nó **HTTP Request** para a Z-API continuam a funcionar trocando `https://api.z-api.io` por `https://z.titusone.pt` e as credenciais pelas da nova instância. Também pode trocar esses nós por este.

## Ligações

- Referência da API: [z.titusone.pt/docs](https://z.titusone.pt/docs) · OpenAPI: [z.titusone.pt/openapi.json](https://z.titusone.pt/openapi.json)
- Suporte: [support@titusone.pt](mailto:support@titusone.pt)

## Licença

[MIT](LICENSE.md)

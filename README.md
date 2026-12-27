# n8n-nodes-ztitusone

Send and receive WhatsApp messages in [n8n](https://n8n.io) with [Z·TitusOne](https://z.titusone.pt), a WhatsApp API that is compatible with Z-API: the same paths, headers, bodies and webhooks, at a fixed price per number with no per-message fees.

This package contains:

- **Z·TitusOne**: an action node to send messages (text, image, document, audio, video, location, link, reply buttons, option lists, reactions), delete messages, check numbers, read chats, manage groups and configure the instance. It can be used as a tool by the n8n AI Agent.
- **Z·TitusOne Trigger**: a webhook trigger that starts a workflow when a message arrives, a message is sent or read, or the number connects or disconnects.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Trigger](#trigger) · [Example workflows](#example-workflows) · [Compatibility](#compatibility) · [Resources](#resources)

## Installation

Follow the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n documentation.

In short, on a self-hosted n8n:

1. Go to **Settings > Community Nodes**.
2. Select **Install**.
3. Enter `n8n-nodes-ztitusone` and confirm.

The nodes then appear in the nodes panel when you search for "Z·TitusOne" or "WhatsApp".

## Credentials

You need a Z·TitusOne account with one connected WhatsApp number (an **instance**).

1. Create an account at [z.titusone.pt](https://z.titusone.pt).
2. In the dashboard, go to **Instances > New instance** and link your number with the 8-character code or the QR code.
3. Open **Instance details** and copy the credentials.
4. In n8n, create a **Z·TitusOne API** credential:

| Field | Where to find it | Required |
|---|---|---|
| Instance ID | Instance details | Yes |
| Instance Token | Instance details | Yes |
| Client Token | Instance details (sent in the `Client-Token` header) | Yes |
| Webhook Secret | Dashboard > Webhooks, if you set a secret | No |
| Base URL | Leave the default, `https://z.titusone.pt` | No |

n8n tests the credential by calling `GET /status` on the instance. A wrong ID, token or client token fails the test.

If you set **Webhook Secret**, the trigger node checks the `X-ZTitus-Signature` header of every event (`sha256=` followed by the hex HMAC-SHA256 of `"<X-ZTitus-Timestamp>.<raw body>"`) and rejects events that are not signed, have a wrong signature or are more than 5 minutes old.

Keep the token and client token private: whoever has them controls the number.

## Operations

All phone numbers use the country code and digits only, for example `351912345678`. The node removes `+`, spaces and dashes for you. Group IDs end in `-group`.

### Message

| Operation | What it does | API route |
|---|---|---|
| Send Text | Sends a text message, optionally as a reply | `POST /send-text` |
| Send Image | Sends an image from a URL, Base64 or an n8n binary file | `POST /send-image` |
| Send Document | Sends a file as a document (PDF, XLSX, DOCX…) | `POST /send-document/{extension}` |
| Send Audio | Sends an audio file or voice note | `POST /send-audio` |
| Send Video | Sends a video | `POST /send-video` |
| Send Location | Sends a location pin | `POST /send-location` |
| Send Link | Sends a link with a preview (title, description, image) | `POST /send-link` |
| Send Buttons | Sends a message with quick reply buttons, optionally with an image | `POST /send-button-list` |
| Send Option List | Sends a message with a button that opens a list of options | `POST /send-option-list` |
| Send Reaction | Reacts to a message with an emoji | `POST /send-reaction` |
| Delete | Deletes a message for everyone or only for you | `DELETE /messages` |

Send operations return the identifiers straight away: `{ "zaapId": "…", "messageId": "…", "id": "…" }`. Keep `messageId` to reply, react or delete later. Messages leave the instance queue with a human-like pace; the final result arrives on the trigger as **Message Sent** (`DeliveryCallback`).

Additional options include the delay before sending, the "typing…" time, replying to a message, view once, captions and file names.

### Contact

| Operation | What it does | API route |
|---|---|---|
| Check Number | Checks whether a number has a WhatsApp account | `GET /phone-exists/{phone}` |
| Get Profile Picture | Gets the URL of a contact's profile picture | `GET /profile-picture` |

### Chat

| Operation | What it does | API route |
|---|---|---|
| Get | Gets the details of a chat (unread count, last activity, notes) | `GET /chats/{phone}` |
| Get Many | Lists the chats of the instance, with **Return All** or **Limit** | `GET /chats` |

### Group

| Operation | What it does | API route |
|---|---|---|
| Create | Creates a group with the given participants | `POST /create-group` |
| Add Participants | Adds people to a group (pick the group from a list or enter its ID) | `POST /add-participant` |
| Get Many | Lists the groups the number belongs to | `GET /groups` |

### Instance

| Operation | What it does | API route |
|---|---|---|
| Get Status | Checks whether the number is connected | `GET /status` |
| Set Webhook URL | Points every webhook of the instance to one URL | `PUT /update-every-webhooks` |

### Using the node as an AI tool

The action node has `usableAsTool` enabled. Connect it to the **Tools** input of an **AI Agent** node and let the model fill the fields with `$fromAI()`, for example to send a WhatsApp message or check a number when a user asks for it. Restrict the tool to the operation you need (for example **Message > Send Text**) and describe in the tool description when it may be used.

## Trigger

The **Z·TitusOne Trigger** node receives the events of the instance.

- **Trigger On**: choose one or more events:
  - **Message Received** (`ReceivedCallback`): a message arrived (text, media, button reply, reaction and more).
  - **Message Sent** (`DeliveryCallback`): one of your messages left the queue, or failed with `error`.
  - **Message Status Changed** (`MessageStatusCallback`): `SENT`, `RECEIVED`, `READ` or `PLAYED`.
  - **Connected** (`ConnectedCallback`) and **Disconnected** (`DisconnectedCallback`).
  - **Chat Presence** (`PresenceChatCallback`): someone is typing or came online.
- **Options**:
  - **Ignore Messages Sent by Me** (on by default): skips received-message events for messages sent from your own number.
  - **Ignore Group Messages**: skips events from groups.

When you activate the workflow (or select **Listen for test event**), the node calls `PUT /update-every-webhooks` with its n8n URL. When you deactivate it, the node clears the URL. **This replaces the webhook URL of the instance**: any other system that received this instance's events stops receiving them while the trigger is active. Use one instance per n8n trigger, or set the URL back in the dashboard afterwards.

The webhook URL must be reachable from the internet over HTTPS (n8n Cloud, or a self-hosted n8n with a public address in `WEBHOOK_URL`).

A received text message looks like this (abridged):

```json
{
  "type": "ReceivedCallback",
  "instanceId": "A20DA9C0183A2D35A260F53F5D2B9244",
  "messageId": "3EB0A9F1C2D3E4F5A6B7",
  "phone": "351912345678",
  "fromMe": false,
  "momment": 1767000000000,
  "senderName": "Ana Silva",
  "isGroup": false,
  "text": { "message": "Hi! Is the flat still available?" }
}
```

## Example workflows

### Auto-reply to new messages

Import [`examples/auto-reply.json`](examples/auto-reply.json) (in n8n: **Workflows > Import from File**), select your credential in both Z·TitusOne nodes and activate the workflow.

1. **Z·TitusOne Trigger** on **Message Received**, ignoring your own messages and groups.
2. **If** node: continue only when `{{ $json.text?.message }}` is not empty.
3. **Z·TitusOne > Message > Send Text** with:
   - Phone Number: `{{ $('Z·TitusOne Trigger').item.json.phone }}`
   - Text: `Hi {{ $('Z·TitusOne Trigger').item.json.senderName }}, thanks for your message!`

### Send a PDF from another node

1. Any node that outputs a binary file, for example **HTTP Request** (response format: file) or **Google Drive > Download**.
2. **Z·TitusOne > Message > Send Document**, with **Input Type** set to **Binary File** and **Input Binary Field** set to `data`. The file name and extension come from the binary file.

### Check a number before the first message

1. **Z·TitusOne > Contact > Check Number** with the number from your CRM.
2. **If** `{{ $json.exists }}` is true, **Z·TitusOne > Message > Send Text**; otherwise send an email or an SMS.

### WhatsApp assistant with the AI Agent

1. **Z·TitusOne Trigger** on **Message Received**.
2. **AI Agent** with a chat model and a memory keyed by `{{ $json.phone }}`, with the prompt `{{ $json.text.message }}`.
3. **Z·TitusOne > Message > Send Text** with the agent output, to `{{ $('Z·TitusOne Trigger').item.json.phone }}`.

### Migrating from Z-API

Workflows that call Z-API with the **HTTP Request** node keep working on Z·TitusOne if you change the base URL from `https://api.z-api.io` to `https://z.titusone.pt` and use the new instance credentials. You can also replace those HTTP Request nodes with this node.

## Compatibility

- Built with `@n8n/node-cli` 1.7 and `n8n-workflow` (n8n Nodes API version 1).
- Requires an n8n version that supports community nodes (n8n 1.x or later).
- No runtime dependencies.

## Resources

- [Z·TitusOne API reference](https://z.titusone.pt/docs) and [OpenAPI specification](https://z.titusone.pt/openapi.json)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- Support: [support@titusone.pt](mailto:support@titusone.pt)

## License

[MIT](LICENSE.md)

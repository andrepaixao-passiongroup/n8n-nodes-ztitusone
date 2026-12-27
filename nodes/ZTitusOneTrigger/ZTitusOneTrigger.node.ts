import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

import { CREDENTIAL_NAME, zTitusOneApiRequest } from '../ZTitusOne/GenericFunctions';
import { isValidSignature } from './signature';

export class ZTitusOneTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Z·TitusOne Trigger',
		name: 'zTitusOneTrigger',
		icon: { light: 'file:../../icons/ztitusone.svg', dark: 'file:../../icons/ztitusone.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description: 'Starts the workflow when Z·TitusOne sends a WhatsApp event',
		defaults: {
			name: 'Z·TitusOne Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'zTitusOneApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName:
					'When this workflow is activated (or listening for a test event), every webhook URL of the instance is pointed to n8n. Other systems that receive this instance\'s events will stop receiving them until you change the URL back.',
				name: 'webhookNotice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Trigger On',
				name: 'events',
				type: 'multiOptions',
				required: true,
				default: ['ReceivedCallback'],
				description: 'The events that start the workflow',
				options: [
					{
						name: 'Chat Presence',
						value: 'PresenceChatCallback',
						description: 'Someone is typing, recording or came online',
					},
					{
						name: 'Connected',
						value: 'ConnectedCallback',
						description: 'The WhatsApp number connected to the instance',
					},
					{
						name: 'Disconnected',
						value: 'DisconnectedCallback',
						description: 'The WhatsApp number disconnected from the instance',
					},
					{
						name: 'Message Received',
						value: 'ReceivedCallback',
						description: 'A message arrived (text, media, button reply, reaction and more)',
					},
					{
						name: 'Message Sent',
						value: 'DeliveryCallback',
						description: 'One of your messages left the queue, or failed with an error',
					},
					{
						name: 'Message Status Changed',
						value: 'MessageStatusCallback',
						description: 'One of your messages was delivered, read or played',
					},
				],
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Ignore Group Messages',
						name: 'ignoreGroups',
						type: 'boolean',
						default: false,
						description: 'Whether to ignore events that come from groups',
					},
					{
						displayName: 'Ignore Messages Sent by Me',
						name: 'ignoreFromMe',
						type: 'boolean',
						default: true,
						description:
							'Whether to ignore received-message events for messages sent from this number (from the phone or the API)',
					},
				],
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				// The API has no route to read the current webhook URL, so the URL is always
				// (re)registered on activation. Registering is idempotent.
				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const options = this.getNodeParameter('options', {}) as IDataObject;
				const notifySentByMe = options.ignoreFromMe === false;
				await zTitusOneApiRequest.call(this, 'PUT', '/update-every-webhooks', {
					value: webhookUrl,
					notifySentByMe,
				});
				const webhookData = this.getWorkflowStaticData('node');
				webhookData.webhookUrl = webhookUrl;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const webhookData = this.getWorkflowStaticData('node');
				try {
					await zTitusOneApiRequest.call(this, 'PUT', '/update-every-webhooks', {
						value: '',
						notifySentByMe: false,
					});
				} catch (error) {
					this.logger.warn('Could not clear the Z·TitusOne webhook URL', {
						error: (error as Error).message,
					});
					return false;
				}
				delete webhookData.webhookUrl;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const credentials = await this.getCredentials(CREDENTIAL_NAME);
		const secret = String(credentials.webhookSecret ?? '').trim();
		const headers = this.getHeaderData();
		const req = this.getRequestObject();

		if (secret) {
			const rawBody = req.rawBody
				? req.rawBody.toString('utf8')
				: JSON.stringify(this.getBodyData());
			const timestamp = String(headers['x-ztitus-timestamp'] ?? '');
			const signature = String(headers['x-ztitus-signature'] ?? '');
			if (!isValidSignature(secret, timestamp, rawBody, signature)) {
				const res = this.getResponseObject();
				res.status(401).json({ error: 'Invalid or missing X-ZTitus-Signature' });
				return { noWebhookResponse: true };
			}
		}

		const body = this.getBodyData();
		const events = this.getNodeParameter('events', []) as string[];
		const options = this.getNodeParameter('options', {}) as IDataObject;
		const type = String(body.type ?? '');

		if (events.length && !events.includes(type)) return {};
		if (options.ignoreFromMe !== false && type === 'ReceivedCallback' && body.fromMe === true) {
			return {};
		}
		if (options.ignoreGroups === true && body.isGroup === true) return {};

		return {
			workflowData: [this.helpers.returnJsonArray(body)],
		};
	}
}

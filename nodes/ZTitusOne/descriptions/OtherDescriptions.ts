import type { INodeProperties } from 'n8n-workflow';

const phoneField = (resource: string, operation: string[], description: string): INodeProperties => ({
	displayName: 'Phone Number',
	name: 'phone',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'e.g. 351912345678',
	displayOptions: { show: { resource: [resource], operation } },
	description,
});

const returnAllAndLimit = (resource: string): INodeProperties[] => [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: { show: { resource: [resource], operation: ['getAll'] } },
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		default: 50,
		typeOptions: { minValue: 1 },
		displayOptions: { show: { resource: [resource], operation: ['getAll'], returnAll: [false] } },
		description: 'Max number of results to return',
	},
];

// ----------------------------------
//             contact
// ----------------------------------

export const contactOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['contact'] } },
		options: [
			{
				name: 'Check Number',
				value: 'checkExists',
				description: 'Check whether a phone number has a WhatsApp account',
				action: 'Check whether a contact number exists',
			},
			{
				name: 'Get Profile Picture',
				value: 'getProfilePicture',
				description: 'Get the URL of the profile picture of a contact',
				action: 'Get the profile picture of a contact',
			},
		],
		default: 'checkExists',
	},
];

export const contactFields: INodeProperties[] = [
	phoneField(
		'contact',
		['checkExists', 'getProfilePicture'],
		'The number with country code, digits only (e.g. 351912345678)',
	),
];

// ----------------------------------
//               chat
// ----------------------------------

export const chatOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['chat'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get the details of a chat: unread count, last activity, notes and more',
				action: 'Get a chat',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'List the chats of the instance, most recent first',
				action: 'Get many chats',
			},
		],
		default: 'getAll',
	},
];

export const chatFields: INodeProperties[] = [
	phoneField(
		'chat',
		['get'],
		"The chat: a number with country code, digits only (e.g. 351912345678), or a group ID ending in '-group'",
	),
	...returnAllAndLimit('chat'),
];

// ----------------------------------
//               group
// ----------------------------------

export const groupOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['group'] } },
		options: [
			{
				name: 'Add Participants',
				value: 'addParticipant',
				description: 'Add one or more people to a group',
				action: 'Add participants to a group',
			},
			{
				name: 'Create',
				value: 'create',
				description: 'Create a group with the given participants',
				action: 'Create a group',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'List the groups this number belongs to',
				action: 'Get many groups',
			},
		],
		default: 'getAll',
	},
];

export const groupFields: INodeProperties[] = [
	{
		displayName: 'Group',
		name: 'groupId',
		type: 'resourceLocator',
		required: true,
		default: { mode: 'list', value: '' },
		displayOptions: { show: { resource: ['group'], operation: ['addParticipant'] } },
		description: 'The group to add the participants to',
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				placeholder: 'Select a group...',
				typeOptions: { searchListMethod: 'searchGroups', searchable: true },
			},
			{
				displayName: 'ID',
				name: 'id',
				type: 'string',
				placeholder: 'e.g. 120363019502650977-group',
				validation: [
					{
						type: 'regex',
						properties: {
							regex: '^[0-9]+-group$',
							errorMessage: "Group IDs are digits followed by '-group'",
						},
					},
				],
			},
		],
	},
	{
		displayName: 'Group Name',
		name: 'groupName',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Sales Team',
		displayOptions: { show: { resource: ['group'], operation: ['create'] } },
		description: 'The name of the new group',
	},
	{
		displayName: 'Participants',
		name: 'phones',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 351912345678, 351934567890',
		displayOptions: { show: { resource: ['group'], operation: ['create', 'addParticipant'] } },
		description: 'Phone numbers with country code, digits only, separated by commas',
	},
	{
		displayName: 'Additional Options',
		name: 'additionalOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: { resource: ['group'], operation: ['create', 'addParticipant'] } },
		options: [
			{
				displayName: 'Invite If Adding Fails',
				name: 'autoInvite',
				type: 'boolean',
				default: true,
				description:
					'Whether to send the group invitation link in a private message to people who cannot be added directly',
			},
		],
	},
	...returnAllAndLimit('group'),
];

// ----------------------------------
//             instance
// ----------------------------------

export const instanceOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['instance'] } },
		options: [
			{
				name: 'Get Status',
				value: 'getStatus',
				description: 'Check whether the WhatsApp number is connected',
				action: 'Get the status of the instance',
			},
			{
				name: 'Set Webhook URL',
				value: 'setWebhook',
				description: 'Send all events of the instance to one URL',
				action: 'Set the webhook URL of the instance',
			},
		],
		default: 'getStatus',
	},
];

export const instanceFields: INodeProperties[] = [
	{
		displayName:
			"This replaces the URL of every webhook of the instance (on receive, on send, status, connected, disconnected and presence). To receive events in n8n, the 'Z·TitusOne Trigger' node does this for you.",
		name: 'setWebhookNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { resource: ['instance'], operation: ['setWebhook'] } },
	},
	{
		displayName: 'Webhook URL',
		name: 'webhookUrl',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. https://example.com/webhooks/whatsapp',
		displayOptions: { show: { resource: ['instance'], operation: ['setWebhook'] } },
		description:
			'The public HTTPS address that receives the events as JSON POST requests',
	},
	{
		displayName: 'Additional Options',
		name: 'additionalOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: { resource: ['instance'], operation: ['setWebhook'] } },
		options: [
			{
				displayName: 'Notify Messages Sent by Me',
				name: 'notifySentByMe',
				type: 'boolean',
				default: false,
				description:
					"Whether the 'on receive' webhook also delivers the messages sent from this number",
			},
		],
	},
];

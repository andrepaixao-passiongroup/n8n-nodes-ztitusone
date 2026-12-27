import type { INodeProperties } from 'n8n-workflow';

const showFor = (operation: string[]) => ({
	show: { resource: ['message'], operation },
});

const MEDIA_OPERATIONS: Array<{ operation: string; label: string; placeholder: string }> = [
	{ operation: 'sendImage', label: 'Image', placeholder: 'e.g. https://example.com/photo.jpg' },
	{ operation: 'sendDocument', label: 'Document', placeholder: 'e.g. https://example.com/invoice.pdf' },
	{ operation: 'sendAudio', label: 'Audio', placeholder: 'e.g. https://example.com/voice-note.mp3' },
	{ operation: 'sendVideo', label: 'Video', placeholder: 'e.g. https://example.com/tour.mp4' },
];

export const messageOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['message'] } },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a message for everyone or only for you',
				action: 'Delete a message',
			},
			{
				name: 'Send Audio',
				value: 'sendAudio',
				description: 'Send an audio file or voice note to a contact or group',
				action: 'Send an audio message',
			},
			{
				name: 'Send Buttons',
				value: 'sendButtonList',
				description: 'Send a message with quick reply buttons',
				action: 'Send a message with reply buttons',
			},
			{
				name: 'Send Document',
				value: 'sendDocument',
				description: 'Send a file (PDF, spreadsheet, etc.) as a document',
				action: 'Send a document message',
			},
			{
				name: 'Send Image',
				value: 'sendImage',
				description: 'Send an image with an optional caption',
				action: 'Send an image message',
			},
			{
				name: 'Send Link',
				value: 'sendLink',
				description: 'Send a link with a rich preview',
				action: 'Send a link message',
			},
			{
				name: 'Send Location',
				value: 'sendLocation',
				description: 'Send a fixed location pin',
				action: 'Send a location message',
			},
			{
				name: 'Send Option List',
				value: 'sendOptionList',
				description: 'Send a message with a button that opens a list of options',
				action: 'Send a message with an option list',
			},
			{
				name: 'Send Reaction',
				value: 'sendReaction',
				description: 'React to a message with an emoji',
				action: 'React to a message',
			},
			{
				name: 'Send Text',
				value: 'sendText',
				description: 'Send a text message to a contact or group',
				action: 'Send a text message',
			},
			{
				name: 'Send Video',
				value: 'sendVideo',
				description: 'Send a video with an optional caption',
				action: 'Send a video message',
			},
		],
		default: 'sendText',
	},
];

const mediaFields: INodeProperties[] = MEDIA_OPERATIONS.flatMap(({ operation, label, placeholder }) => [
	{
		displayName: 'Input Type',
		name: 'source',
		type: 'options',
		required: true,
		displayOptions: showFor([operation]),
		options: [
			{
				name: 'URL or Base64',
				value: 'url',
				description: `A public URL of the ${label.toLowerCase()}, or its content as a Base64 data URI`,
			},
			{
				name: 'Binary File',
				value: 'binary',
				description: `A ${label.toLowerCase()} file from a previous node`,
			},
		],
		default: 'url',
	} as INodeProperties,
	{
		displayName: `${label} URL or Base64`,
		name: 'media',
		type: 'string',
		required: true,
		default: '',
		placeholder,
		displayOptions: { show: { resource: ['message'], operation: [operation], source: ['url'] } },
		description: `Public URL of the ${label.toLowerCase()}, or a Base64 data URI (e.g. data:...;base64,...)`,
	} as INodeProperties,
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		default: 'data',
		hint: 'The name of the input binary field containing the file',
		displayOptions: { show: { resource: ['message'], operation: [operation], source: ['binary'] } },
	} as INodeProperties,
]);

export const messageFields: INodeProperties[] = [
	// ----------------------------------
	//         message: shared
	// ----------------------------------
	{
		displayName: 'Phone Number',
		name: 'phone',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 351912345678',
		displayOptions: { show: { resource: ['message'] } },
		description:
			"The chat: a number with country code, digits only (e.g. 351912345678), or a group ID ending in '-group'",
	},

	// ----------------------------------
	//         message: sendText
	// ----------------------------------
	{
		displayName: 'Text',
		name: 'message',
		type: 'string',
		required: true,
		default: '',
		typeOptions: { rows: 4 },
		placeholder: 'e.g. Hi Ana, your visit is confirmed for tomorrow at 10:00.',
		displayOptions: showFor(['sendText']),
		description: 'The text of the message. WhatsApp formatting such as *bold* and _italic_ is supported.',
	},

	// ----------------------------------
	//         message: media
	// ----------------------------------
	...mediaFields,
	{
		displayName: 'File Extension',
		name: 'extension',
		type: 'string',
		required: true,
		default: 'pdf',
		placeholder: 'e.g. pdf',
		displayOptions: { show: { resource: ['message'], operation: ['sendDocument'], source: ['url'] } },
		description: 'The extension of the file, without the dot (e.g. pdf, xlsx, docx)',
	},

	// ----------------------------------
	//         message: sendLocation
	// ----------------------------------
	{
		displayName: 'Place Name',
		name: 'title',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Lisbon Office',
		displayOptions: showFor(['sendLocation']),
		description: 'The name of the place shown above the map',
	},
	{
		displayName: 'Address',
		name: 'address',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Avenida da Liberdade 110, 1250-146 Lisboa',
		displayOptions: showFor(['sendLocation']),
		description: 'The full address shown under the place name',
	},
	{
		displayName: 'Latitude',
		name: 'latitude',
		type: 'number',
		required: true,
		default: 0,
		typeOptions: { numberPrecision: 7, minValue: -90, maxValue: 90 },
		displayOptions: showFor(['sendLocation']),
		description: 'Latitude of the place in decimal degrees (e.g. 38.7197)',
	},
	{
		displayName: 'Longitude',
		name: 'longitude',
		type: 'number',
		required: true,
		default: 0,
		typeOptions: { numberPrecision: 7, minValue: -180, maxValue: 180 },
		displayOptions: showFor(['sendLocation']),
		description: 'Longitude of the place in decimal degrees (e.g. -9.1459)',
	},

	// ----------------------------------
	//         message: sendLink
	// ----------------------------------
	{
		displayName: 'Text',
		name: 'message',
		type: 'string',
		required: true,
		default: '',
		typeOptions: { rows: 3 },
		placeholder: 'e.g. See the full property details',
		displayOptions: showFor(['sendLink']),
		description:
			"The text sent with the link. WhatsApp requires it to end with the link, so the 'Link URL' is added at the end if it is missing.",
	},
	{
		displayName: 'Link URL',
		name: 'linkUrl',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. https://example.com/listing/123',
		displayOptions: showFor(['sendLink']),
		description: 'The address the link opens',
	},
	{
		displayName: 'Preview Title',
		name: 'title',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. T3 apartment with river view',
		displayOptions: showFor(['sendLink']),
		description: 'The title shown in the link preview',
	},
	{
		displayName: 'Preview Description',
		name: 'linkDescription',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 3 bedrooms, 2 bathrooms, garage',
		displayOptions: showFor(['sendLink']),
		description: 'The description shown in the link preview',
	},
	{
		displayName: 'Preview Image URL',
		name: 'image',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. https://example.com/listing/123/cover.jpg',
		displayOptions: showFor(['sendLink']),
		description: 'Public URL of the image shown in the link preview',
	},

	// ----------------------------------
	//         message: sendButtonList
	// ----------------------------------
	{
		displayName: 'Text',
		name: 'message',
		type: 'string',
		required: true,
		default: '',
		typeOptions: { rows: 3 },
		placeholder: 'e.g. Would you like to book a visit?',
		displayOptions: showFor(['sendButtonList', 'sendOptionList']),
		description: 'The text of the message shown above the buttons or the list',
	},
	{
		displayName: 'Buttons',
		name: 'buttons',
		type: 'fixedCollection',
		required: true,
		typeOptions: { multipleValues: true },
		placeholder: 'Add Button',
		default: {},
		displayOptions: showFor(['sendButtonList']),
		description: 'The quick reply buttons. WhatsApp shows up to 3.',
		options: [
			{
				displayName: 'Button',
				name: 'button',
				values: [
					{
						displayName: 'Label',
						name: 'label',
						type: 'string',
						default: '',
						placeholder: 'e.g. Yes, book it',
						description: 'The text written on the button',
					},
					{
						displayName: 'Button ID',
						name: 'id',
						type: 'string',
						default: '',
						placeholder: 'e.g. book_yes',
						description: 'Your own ID for the button, returned in the reply webhook',
					},
				],
			},
		],
	},

	// ----------------------------------
	//         message: sendOptionList
	// ----------------------------------
	{
		displayName: 'List Title',
		name: 'listTitle',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Available times',
		displayOptions: showFor(['sendOptionList']),
		description: 'The heading shown at the top of the list',
	},
	{
		displayName: 'Button Label',
		name: 'buttonLabel',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. See times',
		displayOptions: showFor(['sendOptionList']),
		description: 'The text of the button that opens the list',
	},
	{
		displayName: 'Options',
		name: 'listOptions',
		type: 'fixedCollection',
		required: true,
		typeOptions: { multipleValues: true },
		placeholder: 'Add Option',
		default: {},
		displayOptions: showFor(['sendOptionList']),
		description: 'The options the recipient can choose from',
		options: [
			{
				displayName: 'Option',
				name: 'option',
				values: [
					{
						displayName: 'Title',
						name: 'title',
						type: 'string',
						default: '',
						placeholder: 'e.g. Monday, 10:00',
						description: 'The name of the option',
					},
					{
						displayName: 'Description',
						name: 'description',
						type: 'string',
						default: '',
						placeholder: 'e.g. Visit with the agent',
						description: 'A short explanation shown under the option',
					},
					{
						displayName: 'Option ID',
						name: 'id',
						type: 'string',
						default: '',
						placeholder: 'e.g. slot_mon_10',
						description: 'Your own ID for the option, returned in the reply webhook',
					},
				],
			},
		],
	},

	// ----------------------------------
	//     message: sendReaction / delete
	// ----------------------------------
	{
		displayName: 'Message ID',
		name: 'messageId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 3EB0A9F1C2D3E4F5A6B7',
		displayOptions: showFor(['sendReaction', 'delete']),
		description:
			"The 'messageId' of the message, as returned when it was sent or received in a webhook",
	},
	{
		displayName: 'Reaction',
		name: 'reaction',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 👍',
		displayOptions: showFor(['sendReaction']),
		description: 'The emoji to react with',
	},
	{
		displayName: 'Sent by Me',
		name: 'owner',
		type: 'boolean',
		required: true,
		default: true,
		displayOptions: showFor(['delete']),
		description: 'Whether the message was sent by this number. Turn off for a message you received.',
	},

	// ----------------------------------
	//     message: additional options
	// ----------------------------------
	{
		displayName: 'Additional Options',
		name: 'additionalOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: { resource: ['message'] } },
		options: [
			{
				displayName: 'Buttons Image URL',
				name: 'buttonsImage',
				type: 'string',
				default: '',
				placeholder: 'e.g. https://example.com/banner.jpg',
				displayOptions: { show: { '/operation': ['sendButtonList'] } },
				description: 'Public URL of an image shown above the text and the buttons',
			},
			{
				displayName: 'Caption',
				name: 'caption',
				type: 'string',
				default: '',
				typeOptions: { rows: 2 },
				displayOptions: { show: { '/operation': ['sendImage', 'sendVideo', 'sendDocument'] } },
				description: 'The text sent with the file',
			},
			{
				displayName: 'Delay Before Sending (Seconds)',
				name: 'delayMessage',
				type: 'number',
				default: 2,
				typeOptions: { minValue: 1, maxValue: 15 },
				displayOptions: { hide: { '/operation': ['delete'] } },
				description:
					'How many seconds to wait before sending (1 to 15). Without it, the wait is random between 1 and 3 seconds.',
			},
			{
				displayName: 'Delete Only for Me',
				name: 'deleteForMe',
				type: 'boolean',
				default: false,
				displayOptions: { show: { '/operation': ['delete'] } },
				description:
					'Whether to delete the message only on this number. When off, it is deleted for everyone.',
			},
			{
				displayName: 'File Extension',
				name: 'extension',
				type: 'string',
				default: '',
				placeholder: 'e.g. pdf',
				displayOptions: { show: { '/operation': ['sendDocument'], '/source': ['binary'] } },
				description:
					'The extension of the file, without the dot. Leave empty to take it from the binary file.',
			},
			{
				displayName: 'File Name',
				name: 'fileName',
				type: 'string',
				default: '',
				placeholder: 'e.g. Invoice 2026-001',
				displayOptions: { show: { '/operation': ['sendDocument'] } },
				description: 'The name shown for the document in the chat',
			},
			{
				displayName: 'Preview Size',
				name: 'linkType',
				type: 'options',
				default: 'SMALL',
				displayOptions: { show: { '/operation': ['sendLink'] } },
				options: [
					{ name: 'Small', value: 'SMALL' },
					{ name: 'Medium', value: 'MEDIUM' },
					{ name: 'Large', value: 'LARGE' },
				],
				description: 'The size of the link preview',
			},
			{
				displayName: 'Reply to Message ID',
				name: 'replyToMessageId',
				type: 'string',
				default: '',
				placeholder: 'e.g. 3EB0A9F1C2D3E4F5A6B7',
				displayOptions: { hide: { '/operation': ['delete', 'sendReaction'] } },
				description: "The 'messageId' of a message in the chat to quote and reply to",
			},
			{
				displayName: 'Typing Time (Seconds)',
				name: 'delayTyping',
				type: 'number',
				default: 2,
				typeOptions: { minValue: 1, maxValue: 15 },
				displayOptions: { show: { '/operation': ['sendText', 'sendAudio', 'sendLink'] } },
				description: "How many seconds the recipient sees 'typing…' before the message arrives (1 to 15)",
			},
			{
				displayName: 'View Once',
				name: 'viewOnce',
				type: 'boolean',
				default: false,
				displayOptions: { show: { '/operation': ['sendImage', 'sendAudio', 'sendVideo'] } },
				description: 'Whether the recipient can open the file only once',
			},
			{
				displayName: 'Waveform',
				name: 'waveform',
				type: 'boolean',
				default: true,
				displayOptions: { show: { '/operation': ['sendAudio'] } },
				description: 'Whether to show the audio as a voice note with a waveform',
			},
		],
	},
];

import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodeListSearchResult,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { messageFields, messageOperations } from './descriptions/MessageDescription';
import {
	chatFields,
	chatOperations,
	contactFields,
	contactOperations,
	groupFields,
	groupOperations,
	instanceFields,
	instanceOperations,
} from './descriptions/OtherDescriptions';
import {
	toPhoneList,
	zTitusOneApiRequest,
	zTitusOneApiRequestAllItems,
} from './GenericFunctions';

const SEND_ROUTES: Record<string, string> = {
	sendText: '/send-text',
	sendImage: '/send-image',
	sendAudio: '/send-audio',
	sendVideo: '/send-video',
	sendLocation: '/send-location',
	sendLink: '/send-link',
	sendButtonList: '/send-button-list',
	sendOptionList: '/send-option-list',
	sendReaction: '/send-reaction',
};

const MEDIA_FIELD: Record<string, string> = {
	sendImage: 'image',
	sendDocument: 'document',
	sendAudio: 'audio',
	sendVideo: 'video',
};

export class ZTitusOne implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Z·TitusOne',
		name: 'zTitusOne',
		icon: { light: 'file:../../icons/ztitusone.svg', dark: 'file:../../icons/ztitusone.dark.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Send WhatsApp messages and manage chats, contacts and groups with Z·TitusOne',
		defaults: {
			name: 'Z·TitusOne',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'zTitusOneApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Chat', value: 'chat' },
					{ name: 'Contact', value: 'contact' },
					{ name: 'Group', value: 'group' },
					{ name: 'Instance', value: 'instance' },
					{ name: 'Message', value: 'message' },
				],
				default: 'message',
			},
			...messageOperations,
			...messageFields,
			...contactOperations,
			...contactFields,
			...chatOperations,
			...chatFields,
			...groupOperations,
			...groupFields,
			...instanceOperations,
			...instanceFields,
		],
	};

	methods = {
		listSearch: {
			async searchGroups(
				this: ILoadOptionsFunctions,
				filter?: string,
			): Promise<INodeListSearchResult> {
				const groups = await zTitusOneApiRequestAllItems.call(this, '/groups', false, 500);
				const term = (filter ?? '').toLowerCase();
				return {
					results: groups
						.filter((group) => {
							const name = String(group.name ?? '').toLowerCase();
							return !term || name.includes(term) || String(group.phone).includes(term);
						})
						.map((group) => ({
							name: String(group.name || group.phone),
							value: String(group.phone),
						})),
				};
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;

		for (let i = 0; i < items.length; i++) {
			try {
				let response: IDataObject | IDataObject[] = {};

				if (resource === 'message') {
					response = await executeMessage.call(this, operation, i);
				} else if (resource === 'contact') {
					const phone = digits(this.getNodeParameter('phone', i) as string);
					if (operation === 'checkExists') {
						const result = await zTitusOneApiRequest.call(
							this,
							'GET',
							`/phone-exists/${encodeURIComponent(phone)}`,
							undefined,
							undefined,
							i,
						);
						response = Array.isArray(result) ? (result[0] ?? { exists: false, phone }) : result;
					} else if (operation === 'getProfilePicture') {
						response = await zTitusOneApiRequest.call(
							this,
							'GET',
							'/profile-picture',
							undefined,
							{ phone },
							i,
						);
					}
				} else if (resource === 'chat') {
					if (operation === 'getAll') {
						response = await getMany.call(this, '/chats', i);
					} else if (operation === 'get') {
						const phone = (this.getNodeParameter('phone', i) as string).trim();
						response = await zTitusOneApiRequest.call(
							this,
							'GET',
							`/chats/${encodeURIComponent(phone)}`,
							undefined,
							undefined,
							i,
						);
					}
				} else if (resource === 'group') {
					if (operation === 'getAll') {
						response = await getMany.call(this, '/groups', i);
					} else {
						const phones = toPhoneList(this.getNodeParameter('phones', i));
						if (phones.length === 0) {
							throw new NodeOperationError(this.getNode(), "'Participants' is empty", {
								itemIndex: i,
								description: 'Enter at least one phone number with country code, digits only.',
							});
						}
						const options = this.getNodeParameter('additionalOptions', i, {}) as IDataObject;
						const autoInvite = options.autoInvite !== false;
						if (operation === 'create') {
							response = await zTitusOneApiRequest.call(
								this,
								'POST',
								'/create-group',
								{ groupName: this.getNodeParameter('groupName', i) as string, phones, autoInvite },
								undefined,
								i,
							);
						} else if (operation === 'addParticipant') {
							const groupId = this.getNodeParameter('groupId', i, '', {
								extractValue: true,
							}) as string;
							response = await zTitusOneApiRequest.call(
								this,
								'POST',
								'/add-participant',
								{ groupId, phones, autoInvite },
								undefined,
								i,
							);
						}
					}
				} else if (resource === 'instance') {
					if (operation === 'getStatus') {
						response = await zTitusOneApiRequest.call(
							this,
							'GET',
							'/status',
							undefined,
							undefined,
							i,
						);
					} else if (operation === 'setWebhook') {
						const options = this.getNodeParameter('additionalOptions', i, {}) as IDataObject;
						const value = (this.getNodeParameter('webhookUrl', i) as string).trim();
						response = await zTitusOneApiRequest.call(
							this,
							'PUT',
							'/update-every-webhooks',
							{ value, notifySentByMe: options.notifySentByMe === true },
							undefined,
							i,
						);
					}
				}

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(response),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [returnData];
	}
}

function digits(value: string): string {
	return String(value ?? '').replace(/[^0-9]/g, '');
}

/** Keeps group IDs (…-group) and other WhatsApp IDs as they are; strips "+", spaces and dashes from numbers. */
function normalizeChat(value: string): string {
	const chat = String(value ?? '').trim();
	return /[a-z@]/i.test(chat) ? chat : digits(chat);
}

async function getMany(this: IExecuteFunctions, route: string, i: number): Promise<IDataObject[]> {
	const returnAll = this.getNodeParameter('returnAll', i) as boolean;
	const limit = returnAll ? 0 : (this.getNodeParameter('limit', i) as number);
	return await zTitusOneApiRequestAllItems.call(this, route, returnAll, limit, i);
}

async function getMediaValue(
	this: IExecuteFunctions,
	i: number,
): Promise<{ value: string; fileName?: string; extension?: string }> {
	const source = this.getNodeParameter('source', i) as string;
	if (source === 'binary') {
		const binaryPropertyName = this.getNodeParameter('binaryPropertyName', i) as string;
		const binaryData = this.helpers.assertBinaryData(i, binaryPropertyName);
		const buffer = await this.helpers.getBinaryDataBuffer(i, binaryPropertyName);
		const mimeType = binaryData.mimeType || 'application/octet-stream';
		return {
			value: `data:${mimeType};base64,${buffer.toString('base64')}`,
			fileName: binaryData.fileName,
			extension: binaryData.fileExtension || binaryData.fileName?.split('.').pop(),
		};
	}
	const value = (this.getNodeParameter('media', i) as string).trim();
	if (!value) {
		throw new NodeOperationError(this.getNode(), 'The file URL or Base64 is empty', {
			itemIndex: i,
			description: 'Enter a public URL of the file or a Base64 data URI.',
		});
	}
	return { value };
}

async function executeMessage(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject> {
	const phone = normalizeChat(this.getNodeParameter('phone', i) as string);
	const options = this.getNodeParameter('additionalOptions', i, {}) as IDataObject;

	if (operation === 'delete') {
		const messageId = (this.getNodeParameter('messageId', i) as string).trim();
		const owner = this.getNodeParameter('owner', i) as boolean;
		const deleteForMe = options.deleteForMe === true;
		await zTitusOneApiRequest.call(
			this,
			'DELETE',
			'/messages',
			undefined,
			{ messageId, phone, owner, deleteForMe },
			i,
		);
		return { deleted: true, messageId, phone, deleteForMe };
	}

	const body: IDataObject = { phone };
	if (options.delayMessage) body.delayMessage = options.delayMessage;
	if (options.delayTyping) body.delayTyping = options.delayTyping;
	if (options.replyToMessageId) body.messageId = options.replyToMessageId;
	if (options.viewOnce !== undefined) body.viewOnce = options.viewOnce;
	if (options.caption) body.caption = options.caption;

	let route = SEND_ROUTES[operation];

	switch (operation) {
		case 'sendText':
			body.message = this.getNodeParameter('message', i) as string;
			break;

		case 'sendImage':
		case 'sendAudio':
		case 'sendVideo':
		case 'sendDocument': {
			const media = await getMediaValue.call(this, i);
			body[MEDIA_FIELD[operation]] = media.value;
			if (operation === 'sendAudio' && options.waveform !== undefined) {
				body.waveform = options.waveform;
			}
			if (operation === 'sendDocument') {
				const source = this.getNodeParameter('source', i) as string;
				const extension = String(
					source === 'url'
						? this.getNodeParameter('extension', i)
						: options.extension || media.extension || '',
				)
					.trim()
					.replace(/^\./, '')
					.toLowerCase();
				if (!extension) {
					throw new NodeOperationError(this.getNode(), 'The file extension is missing', {
						itemIndex: i,
						description:
							"Set 'File Extension' in 'Additional Options' (e.g. pdf), or use a binary file that has a file name.",
					});
				}
				const fileName = (options.fileName as string) || media.fileName;
				if (fileName) body.fileName = fileName;
				route = `/send-document/${encodeURIComponent(extension)}`;
			}
			break;
		}

		case 'sendLocation':
			body.title = this.getNodeParameter('title', i) as string;
			body.address = this.getNodeParameter('address', i) as string;
			body.latitude = String(this.getNodeParameter('latitude', i));
			body.longitude = String(this.getNodeParameter('longitude', i));
			break;

		case 'sendLink': {
			const linkUrl = (this.getNodeParameter('linkUrl', i) as string).trim();
			let message = (this.getNodeParameter('message', i) as string).trim();
			if (!message.endsWith(linkUrl)) message = message ? `${message} ${linkUrl}` : linkUrl;
			body.message = message;
			body.linkUrl = linkUrl;
			body.title = this.getNodeParameter('title', i) as string;
			body.linkDescription = this.getNodeParameter('linkDescription', i) as string;
			body.image = this.getNodeParameter('image', i) as string;
			if (options.linkType) body.linkType = options.linkType;
			break;
		}

		case 'sendButtonList': {
			const buttons = (
				(this.getNodeParameter('buttons', i, {}) as IDataObject).button as IDataObject[] | undefined
			)?.filter((button) => String(button.label ?? '').trim() !== '');
			if (!buttons?.length) {
				throw new NodeOperationError(this.getNode(), "'Buttons' has no button with a label", {
					itemIndex: i,
					description: "Add at least one button and fill in its 'Label'.",
				});
			}
			const buttonList: IDataObject = {
				buttons: buttons.map((button, index) => ({
					id: String(button.id || index + 1),
					label: String(button.label),
				})),
			};
			if (options.buttonsImage) buttonList.image = options.buttonsImage;
			body.message = this.getNodeParameter('message', i) as string;
			body.buttonList = buttonList;
			break;
		}

		case 'sendOptionList': {
			const listOptions = (
				(this.getNodeParameter('listOptions', i, {}) as IDataObject).option as
					| IDataObject[]
					| undefined
			)?.filter((option) => String(option.title ?? '').trim() !== '');
			if (!listOptions?.length) {
				throw new NodeOperationError(this.getNode(), "'Options' has no option with a title", {
					itemIndex: i,
					description: "Add at least one option and fill in its 'Title'.",
				});
			}
			body.message = this.getNodeParameter('message', i) as string;
			body.optionList = {
				title: this.getNodeParameter('listTitle', i) as string,
				buttonLabel: this.getNodeParameter('buttonLabel', i) as string,
				options: listOptions.map((option, index) => ({
					id: String(option.id || index + 1),
					title: String(option.title),
					...(option.description ? { description: String(option.description) } : {}),
				})),
			};
			break;
		}

		case 'sendReaction':
			body.messageId = (this.getNodeParameter('messageId', i) as string).trim();
			body.reaction = this.getNodeParameter('reaction', i) as string;
			break;

		default:
			throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
				itemIndex: i,
			});
	}

	return (await zTitusOneApiRequest.call(this, 'POST', route, body, undefined, i)) as IDataObject;
}

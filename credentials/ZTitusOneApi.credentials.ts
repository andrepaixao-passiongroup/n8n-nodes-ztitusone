import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class ZTitusOneApi implements ICredentialType {
	name = 'zTitusOneApi';

	displayName = 'Z·TitusOne API';

	icon: Icon = { light: 'file:../icons/ztitusone.svg', dark: 'file:../icons/ztitusone.dark.svg' };

	documentationUrl = 'https://github.com/andrepaixao-passiongroup/n8n-nodes-ztitusone?tab=readme-ov-file#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'Instance ID',
			name: 'instanceId',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'e.g. A20DA9C0183A2D35A260F53F5D2B9244',
			description:
				"The ID of the WhatsApp instance. Find it in the Z·TitusOne dashboard under 'Instances' > 'Instance details'.",
		},
		{
			displayName: 'Instance Token',
			name: 'token',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description: "The token of the instance, shown next to the instance ID in 'Instance details'",
		},
		{
			displayName: 'Client Token',
			name: 'clientToken',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description: "The account security token, sent in the 'Client-Token' header of every request",
		},
		{
			displayName: 'Webhook Secret',
			name: 'webhookSecret',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			description:
				"Optional. If you set a webhook secret in the dashboard ('Webhooks'), paste it here so the trigger node rejects events without a valid signature.",
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://z.titusone.pt',
			description: 'The address of the Z·TitusOne API. Only change it if you were given a different address.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'Client-Token': '={{$credentials.clientToken}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL:
				'={{($credentials.baseUrl || "https://z.titusone.pt").replace(/\\/+$/, "")}}/instances/{{$credentials.instanceId}}/token/{{$credentials.token}}',
			url: '/status',
			method: 'GET',
		},
	};
}

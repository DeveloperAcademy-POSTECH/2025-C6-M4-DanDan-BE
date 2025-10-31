{
	"identities": [
		{
			"name": "anonymous",
			"actions": [
				"Read"
			]
		},
		{
			"name": "${SEAWEED_IAM_USER}",
			"credentials": [
				{
					"accessKey": "${STORAGE_ACCESS_KEY}",
					"secretKey": "${STORAGE_SECRET_KEY}"
				}
			],
			"actions": ["Admin", "Read", "Write", "List"]
		}
	]
}

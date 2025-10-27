{
	"identities": [
		{
			"name": "${SEAWEED_IAM_USER:-app}",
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

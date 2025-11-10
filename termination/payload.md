========================================
TERMINATION NOTIFICATION RECEIVED!
========================================
Event ID: 2C6811FD-5B16-4F44-9965-300960E84967
Event Type: Terminate
Resource Type: VirtualMachine
Resources: [ 'vmss-isaru66-test-001_919b3276' ]
Not Before: Mon, 10 Nov 2025 16:13:01 GMT
Event Status: Scheduled
========================================

Sending termination notification to webhook...
Payload: {
  "timestamp": "2025-11-10T16:06:11.101Z",
  "eventType": "TerminateNotification",
  "vmData": {
    "documentIncarnation": 1,
    "events": [
      {
        "EventId": "2C6811FD-5B16-4F44-9965-300960E84967",
        "EventStatus": "Scheduled",
        "EventType": "Terminate",
        "ResourceType": "VirtualMachine",
        "Resources": [
          "vmss-isaru66-test-001_919b3276"
        ],
        "NotBefore": "Mon, 10 Nov 2025 16:13:01 GMT",
        "Description": "",
        "EventSource": "Platform",
        "DurationInSeconds": -1,
        "DocumentIncarnation": 1
      }
    ]
  },
  "hostname": "vmss-isarUMOXHM"
}
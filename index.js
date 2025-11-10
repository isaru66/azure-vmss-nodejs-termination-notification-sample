require('dotenv').config();
const axios = require('axios');

const METADATA_ENDPOINT = 'http://169.254.169.254/metadata/scheduledevents';
const API_VERSION = '2020-07-01';
const POLL_INTERVAL = process.env.POLL_INTERVAL || 5000; // Default 5 seconds
const WEBHOOK_URL = process.env.WEBHOOK_URL || 'https://your-webhook-url.com/endpoint';

let isShuttingDown = false;

/**
 * Get scheduled events from Azure Metadata Service
 */
async function getScheduledEvents() {
  try {
    const response = await axios.get(`${METADATA_ENDPOINT}?api-version=${API_VERSION}`, {
      headers: {
        'Metadata': 'true'
      },
      timeout: 5000
    });
    return response.data;
  } catch (error) {
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      console.warn('Not running in Azure VM - Metadata service unavailable');
      return null;
    }
    console.error('Error fetching scheduled events:', error.message);
    return null;
  }
}

/**
 * Acknowledge a scheduled event
 */
async function acknowledgeEvent(eventId) {
  try {
    await axios.post(
      `${METADATA_ENDPOINT}?api-version=${API_VERSION}`,
      {
        StartRequests: [
          {
            EventId: eventId
          }
        ]
      },
      {
        headers: {
          'Metadata': 'true',
          'Content-Type': 'application/json'
        },
        timeout: 5000
      }
    );
    console.log(`Acknowledged event: ${eventId}`);
  } catch (error) {
    console.error('Error acknowledging event:', error.message);
  }
}

/**
 * Send termination notification data to external webhook
 */
async function sendToWebhook(eventData) {
  try {
    const payload = {
      timestamp: new Date().toISOString(),
      eventType: 'TerminateNotification',
      vmData: {
        documentIncarnation: eventData.DocumentIncarnation,
        events: eventData.Events
      },
      hostname: process.env.COMPUTERNAME || require('os').hostname()
    };

    console.log('Sending termination notification to webhook...');
    console.log('Payload:', JSON.stringify(payload, null, 2));

    const response = await axios.post(WEBHOOK_URL, payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    console.log('Webhook response:', response.status, response.statusText);
    return true;
  } catch (error) {
    console.error('Error sending to webhook:', error.message);
    return false;
  }
}

/**
 * Handle termination notification
 */
async function handleTerminateNotification(event) {
  console.log('\n========================================');
  console.log('TERMINATION NOTIFICATION RECEIVED!');
  console.log('========================================');
  console.log('Event ID:', event.EventId);
  console.log('Event Type:', event.EventType);
  console.log('Resource Type:', event.ResourceType);
  console.log('Resources:', event.Resources);
  console.log('Not Before:', event.NotBefore);
  console.log('Event Status:', event.EventStatus);
  console.log('========================================\n');

  isShuttingDown = true;

  // Send notification to webhook
  const webhookSent = await sendToWebhook({
    DocumentIncarnation: event.DocumentIncarnation,
    Events: [event]
  });

  if (webhookSent) {
    console.log('Successfully sent termination notification to webhook');
  }

  // Perform cleanup operations here
  await performCleanup();

  // Acknowledge the event to allow Azure to proceed
  await acknowledgeEvent(event.EventId);

  console.log('Cleanup complete. Ready for termination.');
}

/**
 * Perform cleanup operations before shutdown
 */
async function performCleanup() {
  console.log('Performing cleanup operations...');
  
  // Add your cleanup logic here:
  // - Close database connections
  // - Drain active connections
  // - Save application state
  // - Upload logs or data
  // - etc.
  
  console.log('Simulating cleanup with a 60 second delay...');

  return new Promise(resolve => {
    setTimeout(() => {
      console.log('Cleanup operations completed');
      resolve();
    }, 60000);
  });
}

/**
 * Monitor scheduled events
 */
async function monitorScheduledEvents() {
  console.log(`Starting VMSS Termination Notification Monitor...`);
  console.log(`Webhook URL: ${WEBHOOK_URL}`);
  console.log(`Poll Interval: ${POLL_INTERVAL}ms`);
  console.log(`Monitoring for termination events...\n`);

  const pollEvents = async () => {
    if (isShuttingDown) {
      console.log('Shutdown in progress, stopping monitoring');
      return;
    }

    const scheduledEvents = await getScheduledEvents();

    if (scheduledEvents && scheduledEvents.Events && scheduledEvents.Events.length > 0) {
      console.log(`Found ${scheduledEvents.Events.length} scheduled event(s)`);

      for (const event of scheduledEvents.Events) {
        if (event.EventType === 'Terminate') {
          await handleTerminateNotification({
            ...event,
            DocumentIncarnation: scheduledEvents.DocumentIncarnation
          });
        } else {
          console.log(`Ignoring non-terminate event: ${event.EventType}`);
        }
      }
    }
    else {
      console.log(`No scheduled events at this time - ${new Date().toISOString()}`);
    }

    if (!isShuttingDown) {
      setTimeout(pollEvents, POLL_INTERVAL);
    }
  };

  pollEvents();
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('\nReceived SIGTERM signal. Shutting down gracefully...');
  isShuttingDown = true;
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\nReceived SIGINT signal. Shutting down gracefully...');
  isShuttingDown = true;
  process.exit(0);
});

// Start monitoring
monitorScheduledEvents();

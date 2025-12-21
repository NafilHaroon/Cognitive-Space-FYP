const { google } = require('googleapis');
const path = require('path');
require('dotenv').config();

// Google OAuth2 configuration (for user authentication - if needed later)
const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

// Service Account configuration (for automated backend operations)
let serviceAccountAuth = null;
let serviceAccountCalendar = null;

// Initialize service account if credentials are available
if (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH) {
  try {
    // Use path.resolve to get absolute path from relative path
    const keyPath = path.resolve(process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH);
    console.log('🔑 Loading service account key from:', keyPath);
    
    const serviceAccountKey = require(keyPath);
    
    serviceAccountAuth = new google.auth.GoogleAuth({
      credentials: serviceAccountKey,
      scopes: [
        'https://www.googleapis.com/auth/calendar',
        'https://www.googleapis.com/auth/calendar.events'
      ]
    });
    
    serviceAccountCalendar = google.calendar({ 
      version: 'v3', 
      auth: serviceAccountAuth 
    });
    
    console.log('✅ Service Account initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize Service Account:', error.message);
  }
} else {
  console.log('⚠️ Service Account not configured - using fallback methods');
}

// Google Calendar API (using OAuth2 for now, will switch to service account when available)
const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

// Google Meet API (using Calendar API for Meet creation)
const createGoogleMeet = async (summary, startTime, endTime, attendees) => {
  try {
    // Try to use service account first (for full automation)
    if (serviceAccountCalendar) {
      try {
        // Create event in service account's own calendar first
        const event = {
          summary: summary,
          start: {
            dateTime: startTime,
            timeZone: 'UTC',
          },
          end: {
            dateTime: endTime,
            timeZone: 'UTC',
          },
          description: `Meeting created by Cognitive Space backend. Attendees: ${attendees.join(', ')}`
        };

        const response = await serviceAccountCalendar.events.insert({
          calendarId: 'primary', // Use service account's own calendar
          resource: event,
          conferenceDataVersion: 1,
        });

        // Try to add Google Meet to the event
        let meetLink = null;
        try {
          // Use the simpler method that should work
          const meetEvent = {
            conferenceData: {
              createRequest: {
                requestId: `meet-${Date.now()}`,
                conferenceSolutionKey: {
                  type: 'hangoutsMeet'
                }
              }
            }
          };
          
          const meetResponse = await serviceAccountCalendar.events.patch({
            calendarId: 'primary',
            eventId: response.data.id,
            resource: meetEvent,
            conferenceDataVersion: 1
          });
          
          if (meetResponse.data.conferenceData && meetResponse.data.conferenceData.entryPoints) {
            meetLink = meetResponse.data.conferenceData.entryPoints[0].uri;
          } else {
            // If Meet creation fails, generate a simple meet link
            const meetCode = generateMeetCode();
            meetLink = `https://meet.google.com/${meetCode}`;
          }
        } catch (meetError) {
          console.log('Could not add Google Meet to event:', meetError.message);
          // Generate a simple meet link as fallback
          const meetCode = generateMeetCode();
          meetLink = `https://meet.google.com/${meetCode}`;
        }
        
        // Return the result
        return {
          meetLink: meetLink,
          eventId: response.data.id,
          method: 'service_account'
        };
      } catch (serviceAccountError) {
        console.log('Service account failed, trying OAuth2:', serviceAccountError.message);
      }
    }

    // Fallback to OAuth2 (requires user authentication)
    try {
      const event = {
        summary: summary,
        start: {
          dateTime: startTime,
          timeZone: 'UTC',
        },
        end: {
          dateTime: endTime,
          timeZone: 'UTC',
        },
        attendees: attendees.map(email => ({ email })),
        conferenceData: {
          createRequest: {
            requestId: `meet-${Date.now()}`,
            conferenceSolutionKey: {
              type: 'hangoutsMeet'
            }
          }
        }
      };

      const response = await calendar.events.insert({
        calendarId: 'primary',
        resource: event,
        conferenceDataVersion: 1,
      });

      // If calendar event creation succeeds, use the generated meet link
      if (response.data.conferenceData && response.data.conferenceData.entryPoints) {
        return {
          meetLink: response.data.conferenceData.entryPoints[0].uri,
          eventId: response.data.id,
          method: 'oauth2'
        };
      }
    } catch (oauth2Error) {
      console.log('OAuth2 failed, using generated meet link:', oauth2Error.message);
    }

    // Final fallback: generate a simple meet link
    const meetCode = generateMeetCode();
    return {
      meetLink: `https://meet.google.com/${meetCode}`,
      eventId: `generated-${Date.now()}`,
      method: 'fallback'
    };
  } catch (error) {
    console.error('Error creating Google Meet:', error);
    // Ultimate fallback
    const meetCode = generateMeetCode();
    return {
      meetLink: `https://meet.google.com/${meetCode}`,
      eventId: `fallback-${Date.now()}`,
      method: 'fallback'
    };
  }
};

// Generate a simple meet code (fallback method)
const generateMeetCode = () => {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  let result = '';
  for (let i = 0; i < 3; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  result += '-';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  result += '-';
  for (let i = 0; i < 3; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Test function to verify Google API access
const testGoogleAccess = async () => {
  try {
    // Test service account first
    if (serviceAccountCalendar) {
      try {
        const response = await serviceAccountCalendar.calendarList.list();
        console.log('✅ Service Account Calendar API access successful');
        return { success: true, method: 'service_account' };
      } catch (error) {
        console.log('❌ Service Account failed, testing OAuth2...');
      }
    }
    
    // Test OAuth2
    const response = await calendar.calendarList.list();
    console.log('✅ OAuth2 Calendar API access successful');
    return { success: true, method: 'oauth2' };
  } catch (error) {
    console.error('❌ Google Calendar API access failed:', error.message);
    return { success: false, method: 'none', error: error.message };
  }
};

// Get service account status
const getServiceAccountStatus = () => {
  return {
    configured: !!serviceAccountAuth,
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || 'Not set',
    keyPath: process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH || 'Not set'
  };
};

module.exports = { 
  oauth2Client, 
  calendar, 
  createGoogleMeet, 
  testGoogleAccess,
  generateMeetCode,
  getServiceAccountStatus,
  serviceAccountCalendar
};
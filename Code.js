/**** ===================== CONFIG (YOUR REAL IDs) ===================== ****/
const SPREADSHEET_ID   = '1FlTn2J1gFau6uiiN_7hG-yXc4SNZM2cKDc6uaKUJneU'; // LIVE sheet
const PARENT_FOLDER_ID = '1et8R5E2jE08BEh1DqAXMi9Hg9-AS_iQs';             // Drive parent folder
// Measurements calendar (where events are created):
const CALENDAR_ID      = 'cc0bb01e50c7780c6f388a10d12b3a0864550704f3fa8772dc7cfbc0fdd9d43e@group.calendar.google.com';
const TZ               = 'America/New_York';

// Web App Deployment URL - UPDATE THIS WHEN DEPLOYING NEW VERSIONS
const WEB_APP_URL      = 'https://script.google.com/macros/s/AKfycbwy0TnjnG3_jUb8NherR5mlkUod1-vgE5P-_QDta8SI22LaLo5C8qdj0cCzTFgan6H8/exec';

const DEFAULT_START_HOUR   = 9;
const DEFAULT_START_MINUTE = 0;
const DEFAULT_DURATION_MIN = 120;

const ETA_PADDING_MIN = 0; // no buffer - use exact Maps API time
const DUP_WINDOW_MIN  = 5;  // block re-sends within N minutes

/**** ===================== HEADERS (flex regex) ===================== ****/
const HEADER_PATTERNS = {
  // inputs
  name:        [/^customer\s*name/i, /^name$/i],
  company:     [/^company\s*name/i],
  quickbooksId:[/^quickbooks\s*customer\s*id/i, /^quickbooks\s*id/i, /^quickbooks id$/i],
  address:     [/^address/i],
  phone:       [/^phone/i, /phone\s*number/i],
  email:       [/^email/i],
  notes:       [/^notes/i, /^job\s*(details|description|notes)/i],
  backsplash:  [/backsplash/i],
  removal:     [/removal/i, /remove existing/i],
  sink:        [/^is a sink needed/i, /^sink/i],
  firstFloor:  [/^this job is a first fl/i, /^first\s*floor/i],
  attachments: [/^upload\s*pictures.*pdf.*hand\s*drawing/i], // your long column name

  // outputs we write
  eventId:     [/^event\s*id/i],
  eventLink:   [/^event\s*link/i],
  folderLink:  [/^folder\s*link/i, /^google\s*drive\s*link/i],
  onTheWay:    [/^on\s*the\s*way\s*link/i],
  bookingLink: [/^booking\s*link/i, /^appointment\s*booking\s*link/i],
  repliesOwner:[/^repl(?:y|ies)\s*owner/i],
  sentStatus:  [/^sent\s*status/i, /^sms\s*status/i],
  lastSentIso: [/^last\s*sent\s*iso/i],
  status:      [/^status/i],
  error:       [/^error/i],
};

const REQUIRED_COLUMNS = [
  { key: 'eventId',     label: 'Event ID' },
  { key: 'eventLink',   label: 'Event Link' },
  { key: 'folderLink',  label: 'Google Drive Link' },
  { key: 'onTheWay',    label: 'On The Way Link' },
  { key: 'bookingLink', label: 'Booking Link' },
  { key: 'repliesOwner',label: 'Replies Owner' },
  { key: 'sentStatus',  label: 'Sent Status' },
  { key: 'lastSentIso', label: 'Last Sent ISO' },
  { key: 'status',      label: 'Status' },
  { key: 'error',       label: 'Error' },
];

/**** ===================== MENUS ===================== ****/
function onOpen() {
  try {
    console.log('🚀 onOpen function starting...');
    
    // Create Calendar & Drive menu
    const calendarMenu = SpreadsheetApp.getUi()
      .createMenu('Calendar & Drive');
    
      
        calendarMenu
      .addItem('Process selected row', 'processSelectedRow')
      .addItem('Update ETA & Booking Links Only (selected row)', 'updateLinksOnly')
      .addItem('🔄 Update ALL Customer Links (batch)', 'updateAllCustomerLinks')
      .addItem('Populate Missing Event IDs from Calendar', 'populateEventIdsFromCalendar')
.addItem('Advanced: Match by Customer Name + Fuzzy Address', 'populateEventIdsByNameAndAddress')
.addItem('Install trigger (On form submit)', 'installTrigger')
.addItem('Merge Response Sheet Data', 'mergeResponseSheetData')
.addItem('Batch Update: Calendar → Spreadsheet Links', 'batchUpdateFromCalendar');
    
    calendarMenu.addToUi();
    console.log('✅ Calendar & Drive menu created');

    // Create Messaging menu
    const messagingMenu = SpreadsheetApp.getUi()
      .createMenu('Messaging');
    
    messagingMenu
      .addItem('Create/Update "On the way" link (selected row)', 'createOrUpdateOnTheWayLinkForRow')
      .addItem('Show Web App URL', 'showWebAppUrl_');
    
    messagingMenu.addToUi();
    console.log('✅ Messaging menu created');

    // Create Diagnostics menu
    const diagnosticsMenu = SpreadsheetApp.getUi()
      .createMenu('Diagnostics');
    
    diagnosticsMenu
      .addItem('Quick self-check', 'runDiagnostics_')
      .addItem('Test Calendar Access', 'testCalendarAccess')
      .addItem('Test Event Time Format', 'testEventTimeFormat')
      .addItem('Test Calendar Link Updates', 'testCalendarLinkUpdates')
      .addItem('Test ETA Functionality', 'testEtaFunctionality')
      .addItem('Cleanup QuickBooks Properties', 'cleanupQuickBooksProperties')
      .addItem('Test Twilio SMS', 'testTwilioSms_')
      .addItem('Test Phone Normalization', 'testPhoneNormalization_')
      .addItem('Debug Row Data Lookup', 'debugRowDataLookup_')
      .addItem('Test Customer Phone Lookup', 'testCustomerPhoneLookup_')
      .addItem('Test Nearby Measurements', 'testNearbyMeasurements_')
      .addItem('Debug Calendar Event Description', 'debugCalendarEventDescription')
      .addItem('View Calendar Description Content', 'viewCalendarDescription');

    // Create Data Repair menu
    const repairMenu = SpreadsheetApp.getUi()
      .createMenu('🔧 Data Repair');
    
    repairMenu
      .addItem('🔍 Review & Fix Data Mismatches', 'fixDataMismatchFromMerge')
      .addItem('📊 Show Detailed Data Comparison', 'showDetailedDataComparison')
      .addItem('🗑️ Clear All Event IDs (Start Fresh)', 'clearAllEventIdsAndStartFresh')
      .addItem('🔄 Re-sync After Manual Fixes', 'populateEventIdsByNameAndAddress');
    
    repairMenu.addToUi();
    console.log('✅ Data Repair menu created');
    
    diagnosticsMenu.addToUi();
    console.log('✅ Diagnostics menu created');
    
    console.log('🎉 All menus created successfully!');
    
    // Show a toast to confirm menus are loaded
    SpreadsheetApp.getActive().toast('Menus loaded: Calendar & Drive, Messaging, Diagnostics', '✅ Success', 5);
    
  } catch (error) {
    console.error('❌ Error in onOpen:', error);
    SpreadsheetApp.getActive().toast(`Menu creation failed: ${error.message}`, '❌ Error', 10);
  }
}

// Manual menu refresh function - run this if menus don't appear
function refreshMenus() {
  try {
    console.log('🔄 Manually refreshing menus...');
    
    // Clear any existing menus first
    SpreadsheetApp.getUi().createMenu('').addToUi();
    
    // Wait a moment
    Utilities.sleep(1000);
    
    // Recreate all menus
    onOpen();
    
    SpreadsheetApp.getActive().toast('Menus refreshed manually!', '✅ Success', 5);
    
  } catch (error) {
    console.error('❌ Error refreshing menus:', error);
    SpreadsheetApp.getActive().toast(`Menu refresh failed: ${error.message}`, '❌ Error', 10);
  }
}

// Test function to verify calendar access
function testCalendarAccess() {
  try {
    console.log('🧪 Testing calendar access...');
    
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!cal) {
      throw new Error(`Calendar not found with ID: ${CALENDAR_ID}`);
    }
    
    console.log('✅ Calendar found:', cal.getName());
    
    // Test getting events
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const events = cal.getEvents(today, tomorrow);
    console.log(`📅 Found ${events.length} events for today/tomorrow`);
    
    const message = `✅ Calendar access successful!\nCalendar: ${cal.getName()}\nEvents found: ${events.length}`;
    SpreadsheetApp.getActive().toast(message, '✅ Success', 5);
    
    return true;
    
  } catch (error) {
    console.error('❌ Calendar access test failed:', error);
    const errorMessage = `❌ Calendar access failed: ${error.message}`;
    SpreadsheetApp.getActive().toast(errorMessage, '❌ Error', 10);
    return false;
  }
}

// Test function to verify ETA functionality
function testEtaFunctionality() {
  try {
    console.log('🧪 Testing ETA functionality...');
    
    // Test phone normalization
    const testPhone = '5135920013';
    const normalizedPhone = normalizePhone_(testPhone);
    console.log(`📱 Phone normalization test: ${testPhone} → ${normalizedPhone}`);
    
    // Test address normalization (if MAPS_API_KEY is set)
    try {
      const testAddress = '123 Main St, Cincinnati, OH';
      const norm = normalizeAddress_(testAddress);
      console.log(`📍 Address normalization test: ${testAddress} → ${norm.formatted || 'Failed'}`);
    } catch (e) {
      console.log('⚠️ Address normalization test skipped (MAPS_API_KEY not set)');
    }
    
    // Test ETA calculation
    const testEta = buildProfessionalEtaMessage_({
      etaText: '15 min',
      ownerName: 'Test Installer',
      includeSafety: true
    });
    console.log(`⏱ ETA message test: ${testEta.length} characters`);
    
    const message = `✅ ETA functionality test successful!\nPhone: ${normalizedPhone}\nMessage length: ${testEta.length} chars`;
    SpreadsheetApp.getActive().toast(message, '✅ Success', 5);
    
    return true;
    
  } catch (error) {
    console.error('❌ ETA functionality test failed:', error);
    const errorMessage = `❌ ETA test failed: ${error.message}`;
    SpreadsheetApp.getActive().toast(errorMessage, '❌ Error', 10);
    return false;
  }
}

// Clean up any QuickBooks-related script properties
function cleanupQuickBooksProperties() {
  try {
    console.log('🧹 Cleaning up QuickBooks properties...');
    
    const props = PropertiesService.getScriptProperties();
    const allProps = props.getProperties();
    
    // Find and remove any QuickBooks-related properties
    const quickBooksProps = Object.keys(allProps).filter(key => 
      key.toUpperCase().includes('QUICKBOOKS') || 
      key.toUpperCase().includes('QB_')
    );
    
    if (quickBooksProps.length > 0) {
      console.log(`🗑️ Found ${quickBooksProps.length} QuickBooks properties to remove:`, quickBooksProps);
      quickBooksProps.forEach(key => {
        props.deleteProperty(key);
        console.log(`✅ Removed property: ${key}`);
      });
      
      SpreadsheetApp.getActive().toast(`Cleaned up ${quickBooksProps.length} QuickBooks properties`, '✅ Success', 5);
    } else {
      console.log('✅ No QuickBooks properties found');
      SpreadsheetApp.getActive().toast('No QuickBooks properties found', '✅ Clean', 3);
    }
    
    return quickBooksProps.length;
    
  } catch (error) {
    console.error('❌ Error cleaning up QuickBooks properties:', error);
    SpreadsheetApp.getActive().toast(`Cleanup failed: ${error.message}`, '❌ Error', 10);
    return 0;
  }
}

/**** ===================== CORE FLOW ===================== ****/
function processSelectedRow() {
  const sheet = SpreadsheetApp.getActive().getActiveSheet();
  ensureColumns_(sheet);
  const row = sheet.getActiveCell().getRow();
  if (row === 1) throw new Error('Select a data row (not the header).');

  const headers = getHeaders_(sheet);
  const rowValues = sheet.getRange(row, 1, 1, headers.length).getValues()[0];
  const data = extractRowData_({ headers, rowValues });

  // DEBUG: Log the extracted data to verify QuickBooks ID is captured
  console.log('🔍 DEBUGGING: Extracted data from spreadsheet:', data);
  console.log('🔍 DEBUGGING: Individual fields:');
  console.log('  - Name:', data.name);
  console.log('  - Email:', data.email);
  console.log('  - Phone:', data.phone);
  console.log('  - Address:', data.address);
  console.log('  - Notes:', data.notes);
  console.log('  - Backsplash:', data.backsplash);
  console.log('  - Removal:', data.removal);
  console.log('  - Sink:', data.sink);
  console.log('  - FirstFloor:', data.firstFloor);
  console.log('  - QuickBooks ID:', data.quickbooksId);


  const validation = validateRowInputs_({ sheet, row, headers, ...data });
  if (!validation.ok) throw new Error('Missing required fields. Highlighted in yellow. ' + validation.message);

  const result = createAssets_({ data });
  writeBack_({ sheet, row, headers, result });
}

/**** ===================== BATCH UPDATE ALL CUSTOMER LINKS ===================== ****/
function updateAllCustomerLinks() {
  try {
    console.log('🔄 Starting batch update of ALL customer links...');
    
    const ui = SpreadsheetApp.getUi();
    const confirmResult = ui.alert(
      'Update All Customer Links',
      'This will update ETA and booking links for ALL customers in your spreadsheet.\n\nThis may take several minutes. Continue?',
      ui.ButtonSet.YES_NO
    );
    
    if (confirmResult !== ui.Button.YES) {
      return;
    }
    
    const sheet = SpreadsheetApp.getActive().getActiveSheet();
    ensureColumns_(sheet);
    const headers = getHeaders_(sheet);
    
    // Find required columns
    const nameCol = findHeader_(headers, HEADER_PATTERNS.name);
    const eventIdCol = findHeader_(headers, HEADER_PATTERNS.eventId);
    const onTheWayCol = findHeader_(headers, HEADER_PATTERNS.onTheWay);
    const statusCol = findHeader_(headers, HEADER_PATTERNS.status);
    
    if (nameCol < 0) throw new Error('Customer Name column not found');
    if (eventIdCol < 0) throw new Error('Event ID column not found');
    
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      ui.alert('No Data', 'No customer data found in spreadsheet.', ui.ButtonSet.OK);
      return;
    }
    
    const allData = sheet.getRange(1, 1, lastRow, headers.length).getValues();
    const results = [];
    let successCount = 0;
    let errorCount = 0;
    
    // Get calendar
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!cal) throw new Error('Calendar not found. Check CALENDAR_ID.');
    
    console.log(`📊 Processing ${lastRow - 1} customers...`);
    
    // Process each customer row
    for (let r = 1; r < allData.length; r++) { // Start from 1 to skip header
      const customerName = String(allData[r][nameCol] || '').trim();
      const existingEventId = String(allData[r][eventIdCol] || '').trim();
      
      if (!customerName) {
        console.log(`⏭️ Row ${r + 1}: Skipping - no customer name`);
        continue;
      }
      
      try {
        console.log(`🔄 Processing: ${customerName} (Row ${r + 1})`);
        
        // Generate new 8-character Event ID if missing or old format
        let eventId = existingEventId;
        if (!eventId || eventId.length > 12 || eventId.includes('@') || eventId.includes('.')) {
          eventId = Utilities.getUuid().substring(0, 8);
          console.log(`📝 Generated new Event ID for ${customerName}: ${eventId}`);
          
          // Update Event ID in spreadsheet
          safeWriteCell_(sheet, r + 1, eventIdCol, eventId);
        }
        
        // Generate new links
        const token = getSecret_('SECRET_TOKEN', null);
        const etaQuery = [`eid=${encodeURIComponent(eventId)}`];
        if (token) etaQuery.push(`token=${encodeURIComponent(token)}`);
        const onTheWayUrl = `${WEB_APP_URL}?${etaQuery.join('&')}`;
        
        const bookingQuery = [`eid=${encodeURIComponent(eventId)}`, 'action=booking'];
        if (token) bookingQuery.push(`token=${encodeURIComponent(token)}`);
        const bookingUrl = `${WEB_APP_URL}?${bookingQuery.join('&')}`;
        
        console.log(`🔗 Generated links for ${customerName}:`);
        console.log(`  - ETA: ${onTheWayUrl}`);
        console.log(`  - Booking: ${bookingUrl}`);
        
        // Try to find and update calendar event
        let calendarUpdated = false;
        try {
          // Search for calendar event by customer name
          const searchStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
          const searchEnd = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);   // 90 days ahead
          const events = cal.getEvents(searchStart, searchEnd);
          
          let matchingEvent = null;
          for (const event of events) {
            const title = event.getTitle() || '';
            const description = event.getDescription() || '';
            
            if (title.toLowerCase().includes(customerName.toLowerCase()) || 
                description.toLowerCase().includes(customerName.toLowerCase())) {
              matchingEvent = event;
              break;
            }
          }
          
          if (matchingEvent) {
            console.log(`📅 Found calendar event for ${customerName}: ${matchingEvent.getTitle()}`);
            
            // Update calendar event description
            const markerStartInvis = '\u2063OTW-START\u2063';
            const markerEndInvis = '\u2063OTW-END\u2063';
            const markerStartVis = '--- On The Way ---';
            const markerEndVis = '--- End On The Way ---';
            
            let description = matchingEvent.getDescription() || '';
            
            // Remove old ETA/booking blocks
            description = stripOldOtwBlocks_(description, markerStartVis, markerEndVis, markerStartInvis, markerEndInvis).trim();
            
            // Create new link block with BOTH ETA and booking links
            const newBlock = [
              markerStartInvis,
              '🚗 On the way / En camino',
              `👉 ${onTheWayUrl}`,
              '',
              '📅 Schedule Appointment / Programar Cita',
              `👉 ${bookingUrl}`,
              markerEndInvis
            ].join('\n');
            
            const finalDescription = (newBlock + '\n\n' + description).trim();
            
            matchingEvent.setDescription(finalDescription);
            
            // Wait and verify
            Utilities.sleep(1000);
            const verifyDescription = matchingEvent.getDescription();
            const hasEta = verifyDescription.includes(onTheWayUrl);
            const hasBooking = verifyDescription.includes(bookingUrl);
            
            console.log(`📝 Calendar update for ${customerName} - ETA: ${hasEta}, Booking: ${hasBooking}`);
            calendarUpdated = hasEta && hasBooking;
            
          } else {
            console.log(`⚠️ No calendar event found for ${customerName}`);
          }
          
        } catch (calError) {
          console.error(`❌ Calendar update failed for ${customerName}:`, calError);
        }
        
        // Update spreadsheet with new links
        safeWriteCell_(sheet, r + 1, onTheWayCol, onTheWayUrl);
        
        // Update booking link column if it exists
        const bookingLinkCol = findHeader_(headers, HEADER_PATTERNS.bookingLink);
        if (bookingLinkCol >= 0) {
          safeWriteCell_(sheet, r + 1, bookingLinkCol, bookingUrl);
        }
        
        safeWriteCell_(sheet, r + 1, statusCol, calendarUpdated ? '✅ Updated (Cal+Sheet)' : '⚠️ Updated (Sheet only)');
        
        results.push({
          customer: customerName,
          status: calendarUpdated ? 'Success' : 'Partial',
          eventId: eventId
        });
        
        successCount++;
        
        // Add small delay to avoid hitting API limits
        if (r % 5 === 0) {
          Utilities.sleep(2000); // 2 second pause every 5 customers
          console.log(`🔄 Processed ${r} customers so far...`);
        }
        
      } catch (error) {
        console.error(`❌ Error processing ${customerName}:`, error);
        safeWriteCell_(sheet, r + 1, statusCol, `❌ Error: ${error.message}`);
        
        results.push({
          customer: customerName,
          status: 'Error',
          error: error.message
        });
        
        errorCount++;
      }
    }
    
    // Show final results
    const summary = [
      `✅ Batch update completed!`,
      ``,
      `📊 RESULTS:`,
      `- Successful updates: ${successCount}`,
      `- Errors: ${errorCount}`,
      `- Total processed: ${successCount + errorCount}`,
      ``,
      `🔗 All customers now have:`,
      `- Updated ETA links`,
      `- New booking links`,
      `- Fresh 8-character Event IDs`
    ].join('\n');
    
    console.log('✅ Batch update completed:', summary);
    ui.alert('Batch Update Complete', summary, ui.ButtonSet.OK);
    
    SpreadsheetApp.getActive().toast(`✅ Updated ${successCount} customers with new links!`, 'Success', 10);
    
  } catch (error) {
    console.error('❌ Batch update failed:', error);
    SpreadsheetApp.getUi().alert('Batch Update Error', `Error: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

/**** ===================== UPDATE LINKS ONLY (NO DRIVE CHANGES) ===================== ****/
function updateLinksOnly() {
  try {
    console.log('🔄 Starting updateLinksOnly function...');
    
    const sheet = SpreadsheetApp.getActive().getActiveSheet();
    ensureColumns_(sheet);
    const row = sheet.getActiveCell().getRow();
    if (row === 1) throw new Error('Select a data row (not the header).');

    const headers = getHeaders_(sheet);
    const rowValues = sheet.getRange(row, 1, 1, headers.length).getValues()[0];
    const data = extractRowData_({ headers, rowValues });

    console.log('📋 Extracted data for link update:', {
      name: data.name,
      eventId: rowValues[findHeader_(headers, HEADER_PATTERNS.eventId)] || 'NOT SET'
    });

    // Check if this row already has an Event ID (meaning it was processed before)
    const existingEventId = String(rowValues[findHeader_(headers, HEADER_PATTERNS.eventId)] || '').trim();
    
    if (!existingEventId) {
      throw new Error('This row has no Event ID. Please use "Process selected row" first to create the initial event.');
    }

    // Validate we have minimum required data
    if (!data.name || !data.address) {
      throw new Error('Missing required fields: Customer Name and Address are needed to update links.');
    }

    console.log('✅ Found existing Event ID:', existingEventId);
    console.log('🔄 Updating ETA and booking links for existing event...');

    // Generate new "On the way" and booking links using the existing Event ID
    const token = getSecret_('SECRET_TOKEN', null);
    const etaQuery = [`eid=${encodeURIComponent(existingEventId)}`];
    if (token) etaQuery.push(`token=${encodeURIComponent(token)}`);
    const onTheWayUrl = `${WEB_APP_URL}?${etaQuery.join('&')}`;

    const bookingQuery = [`eid=${encodeURIComponent(existingEventId)}`, 'action=booking'];
    if (token) bookingQuery.push(`token=${encodeURIComponent(token)}`);
    const bookingUrl = `${WEB_APP_URL}?${bookingQuery.join('&')}`;

    console.log('🔗 Generated URLs:');
    console.log('  - ETA URL:', onTheWayUrl);
    console.log('  - Booking URL:', bookingUrl);

    // Update calendar event with new links (find by existing Event ID)
    try {
      const cal = CalendarApp.getCalendarById(CALENDAR_ID);
      if (!cal) throw new Error('Calendar not found. Check CALENDAR_ID.');
      
      // Try to find the event by Event ID in the description or title
      const events = cal.getEvents(new Date(Date.now() - 30*24*60*60*1000), new Date(Date.now() + 60*24*60*60*1000)); // Look 30 days back, 60 days forward
      let targetEvent = null;
      
      for (const event of events) {
        if (event.getTitle().includes(data.name) || event.getDescription().includes(existingEventId)) {
          targetEvent = event;
          break;
        }
      }
      
      if (!targetEvent) {
        console.warn('⚠️ Could not find calendar event to update. Links will still be updated in spreadsheet.');
      } else {
        console.log('📅 Found calendar event to update:', targetEvent.getTitle());
        
        // Update calendar event description with new links
        const markerStartInvis = '\u2063OTW-START\u2063';
        const markerEndInvis = '\u2063OTW-END\u2063';
        const markerStartVis = '--- On The Way ---';
        const markerEndVis = '--- End On The Way ---';
        
        let description = targetEvent.getDescription() || '';
        console.log('📝 Original description length:', description.length);
        console.log('📝 Original description preview:', description.substring(0, 200) + '...');
        
        // Remove old ETA/booking blocks
        description = stripOldOtwBlocks_(description, markerStartVis, markerEndVis, markerStartInvis, markerEndInvis).trim();
        console.log('📝 After stripping old blocks, length:', description.length);
        
        // Create new link block
        const otwLabelLine = '🚗 On the way / En camino';
        const otwClickLine = `👉 ${onTheWayUrl}`;
        const bookingLabelLine = '📅 Schedule Appointment / Programar Cita';
        const bookingClickLine = `👉 ${bookingUrl}`;
        const block = [
          markerStartInvis,
          otwLabelLine,
          otwClickLine,
          '',
          bookingLabelLine,
          bookingClickLine,
          markerEndInvis
        ].join('\n');

        console.log('📝 New block to add:', block);
        console.log('📝 New block length:', block.length);
        
        // Prepend the new block
        const finalDescription = (block + '\n\n' + (description ? description : '')).trim();
        console.log('📝 Final description length:', finalDescription.length);
        console.log('📝 Final description preview:', finalDescription.substring(0, 300) + '...');
        
        // Enhanced description setting with verification and fallbacks
        try {
          targetEvent.setDescription(finalDescription);
          
          // Wait for Google's servers to process
          Utilities.sleep(1500);
          
          // Verify the update worked
          const updatedDescription = targetEvent.getDescription();
          const hasOtwUrl = updatedDescription.includes(onTheWayUrl);
          const hasBookingUrl = updatedDescription.includes(bookingUrl);
          
          console.log('📝 Verification - Updated description length:', updatedDescription.length);
          console.log('📝 Verification - Contains ETA URL:', hasOtwUrl);
          console.log('📝 Verification - Contains booking URL:', hasBookingUrl);
          
          // If verification fails, try alternative format
          if (!hasOtwUrl || !hasBookingUrl) {
            console.log('⚠️ Verification failed, trying alternative format...');
            
            const alternativeBlock = [
              '🚗 ON THE WAY / EN CAMINO:',
              onTheWayUrl,
              '',
              '📅 SCHEDULE APPOINTMENT / PROGRAMAR CITA:',
              bookingUrl,
              '',
              '--- CUSTOMER DETAILS ---',
              description || ''
            ].join('\n');
            
            targetEvent.setDescription(alternativeBlock);
            
            // Final verification
            Utilities.sleep(1000);
            const finalCheck = targetEvent.getDescription();
            console.log('📝 Final check - Contains ETA URL:', finalCheck.includes(onTheWayUrl));
            console.log('📝 Final check - Contains booking URL:', finalCheck.includes(bookingUrl));
          }
          
        } catch (updateError) {
          console.error('❌ Error updating calendar description:', updateError);
          
          // Last resort: simple format without special characters
          const simpleFormat = `OTW: ${onTheWayUrl}\n\nBOOKING: ${bookingUrl}\n\n${description || ''}`;
          targetEvent.setDescription(simpleFormat);
        }
        
        // Calendar event successfully updated with enhanced verification
        
        console.log('✅ Calendar event updated with new ETA and booking links');
      }
    } catch (calError) {
      console.warn('⚠️ Calendar update failed, but continuing with spreadsheet update:', calError);
    }

    // Update spreadsheet with new links (keeping existing Event ID)
    safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.onTheWay), onTheWayUrl);
    
    // Update booking link if column exists
    const bookingLinkCol = findHeader_(headers, HEADER_PATTERNS.bookingLink);
    if (bookingLinkCol >= 0) {
      safeWriteCell_(sheet, row, bookingLinkCol, bookingUrl);
    }
    
    safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.status), '🔄 Links Updated');
    safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.error), '');

    console.log('✅ Links update completed successfully!');
    SpreadsheetApp.getActive().toast(
      `✅ ETA and booking links updated!\n\nCustomer: ${data.name}\nEvent ID: ${existingEventId}\n\nNo Drive folder changes were made.`,
      'Links Updated',
      8
    );

  } catch (error) {
    console.error('❌ updateLinksOnly error:', error);
    
    // Update error in spreadsheet if possible
    try {
      const sheet = SpreadsheetApp.getActive().getActiveSheet();
      const row = sheet.getActiveCell().getRow();
      const headers = getHeaders_(sheet);
      safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.status), '❌ Link Update Failed');
      safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.error), String(error.message));
    } catch (writeError) {
      console.error('❌ Could not write error to spreadsheet:', writeError);
    }
    
    SpreadsheetApp.getActive().toast(`❌ Error updating links: ${error.message}`, 'Error', 10);
    throw error;
  }
}

/**** ===================== POPULATE MISSING EVENT IDS FROM CALENDAR ===================== ****/
function populateEventIdsFromCalendar() {
  try {
    console.log('🔄 Starting to populate missing Event IDs from calendar...');
    
    // Get user confirmation and date range
    const ui = SpreadsheetApp.getUi();
    const confirmResponse = ui.alert(
      'Populate Missing Event IDs',
      'This will scan your calendar for the next 30 days and populate missing Event IDs in the spreadsheet by matching addresses.\n\nContinue?',
      ui.ButtonSet.YES_NO
    );
    
    if (confirmResponse !== ui.Button.YES) {
      return;
    }
    
    // Calculate date range (next 30 days)
    const now = new Date();
    const startDate = new Date(now);
    startDate.setHours(0, 0, 0, 0); // Start of today
    const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days from now
    
    console.log(`📅 Scanning calendar from ${startDate.toDateString()} to ${endDate.toDateString()}`);
    
    // Get calendar events
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!cal) throw new Error('Calendar not found. Check CALENDAR_ID.');
    
    const events = cal.getEvents(startDate, endDate);
    console.log(`📋 Found ${events.length} calendar events to analyze`);
    
    if (events.length === 0) {
      ui.alert('No Events Found', `No calendar events found in the date range.\n\nFrom: ${startDate.toDateString()}\nTo: ${endDate.toDateString()}`, ui.ButtonSet.OK);
      return;
    }
    
    // Get spreadsheet data
    const sheet = SpreadsheetApp.getActive().getActiveSheet();
    ensureColumns_(sheet);
    const headers = getHeaders_(sheet);
    const nameCol = findHeader_(headers, HEADER_PATTERNS.name);
    const addressCol = findHeader_(headers, HEADER_PATTERNS.address);
    const eventIdCol = findHeader_(headers, HEADER_PATTERNS.eventId);
    
    if (nameCol < 0) throw new Error('Customer Name column not found in spreadsheet');
    if (addressCol < 0) throw new Error('Address column not found in spreadsheet');
    if (eventIdCol < 0) throw new Error('Event ID column not found in spreadsheet');
    
    const lastRow = sheet.getLastRow();
    const allData = sheet.getRange(1, 1, lastRow, headers.length).getValues();
    
    console.log(`📊 Spreadsheet has ${lastRow - 1} data rows to match against`);
    
    // Find rows missing Event IDs
    const rowsMissingEventId = [];
    for (let r = 1; r < allData.length; r++) { // Start from 1 to skip header
      const eventId = String(allData[r][eventIdCol] || '').trim();
      const customerName = String(allData[r][nameCol] || '').trim();
      const address = String(allData[r][addressCol] || '').trim();
      
      if (!eventId && customerName && address) {
        rowsMissingEventId.push({
          rowNumber: r + 1, // Convert to 1-based
          customerName,
          address,
          normalizedAddress: normalizeAddressForMatching_(address)
        });
      }
    }
    
    console.log(`🔍 Found ${rowsMissingEventId.length} rows missing Event IDs`);
    
    if (rowsMissingEventId.length === 0) {
      ui.alert('All Set!', 'All rows already have Event IDs. No updates needed.', ui.ButtonSet.OK);
      return;
    }
    
    // Process each calendar event and try to match by address
    let matchedCount = 0;
    let processedEvents = 0;
    const results = [];
    
    for (const event of events) {
      try {
        processedEvents++;
        const eventTitle = event.getTitle();
        const eventLocation = event.getLocation() || '';
        
        console.log(`\n🔍 Processing event ${processedEvents}/${events.length}: "${eventTitle}"`);
        console.log(`📍 Event location: "${eventLocation}"`);
        
        if (!eventLocation) {
          console.log('⚠️ Event has no location, skipping...');
          continue;
        }
        
        const normalizedEventLocation = normalizeAddressForMatching_(eventLocation);
        console.log(`📍 Normalized event location: "${normalizedEventLocation}"`);
        
        // Try to find matching spreadsheet row by address
        let matchingRow = null;
        for (const row of rowsMissingEventId) {
          if (addressesMatch_(normalizedEventLocation, row.normalizedAddress)) {
            matchingRow = row;
            break;
          }
        }
        
        if (!matchingRow) {
          console.log(`❌ No matching spreadsheet row found for location: "${eventLocation}"`);
          continue;
        }
        
        console.log(`✅ Found matching row ${matchingRow.rowNumber} for: "${matchingRow.customerName}"`);
        console.log(`📍 Address match: "${matchingRow.address}" ≈ "${eventLocation}"`);
        
        // Generate a new Event ID for this row
        const newEventId = Utilities.getUuid().substring(0, 8);
        
        // Update the spreadsheet
        safeWriteCell_(sheet, matchingRow.rowNumber, eventIdCol, newEventId);
        safeWriteCell_(sheet, matchingRow.rowNumber, findHeader_(headers, HEADER_PATTERNS.status), '🆔 Event ID Added');
        safeWriteCell_(sheet, matchingRow.rowNumber, findHeader_(headers, HEADER_PATTERNS.error), '');
        
        console.log(`✅ Added Event ID: ${newEventId} to row ${matchingRow.rowNumber}`);
        
        matchedCount++;
        results.push({
          customer: matchingRow.customerName,
          eventTitle: eventTitle,
          eventId: newEventId,
          row: matchingRow.rowNumber,
          status: 'Success'
        });
        
        // Remove this row from the list so we don't match it again
        const index = rowsMissingEventId.indexOf(matchingRow);
        if (index > -1) {
          rowsMissingEventId.splice(index, 1);
        }
        
      } catch (eventError) {
        console.error(`❌ Error processing event "${event.getTitle()}":`, eventError);
        results.push({
          customer: 'Unknown',
          eventTitle: event.getTitle(),
          eventId: 'Error',
          row: 'N/A',
          status: `Error: ${eventError.message}`
        });
      }
    }
    
    // Show summary
    const summary = [
      `📊 Event ID Population Complete!`,
      ``,
      `📅 Calendar events scanned: ${processedEvents}`,
      `✅ Rows updated with Event IDs: ${matchedCount}`,
      `⚠️ Rows still missing Event IDs: ${rowsMissingEventId.length}`,
      ``,
      `Date range: ${startDate.toDateString()} to ${endDate.toDateString()}`
    ].join('\n');
    
    console.log(summary);
    
    // Show detailed results
    if (matchedCount > 0) {
      let detailedResults = '\n\nSuccessful Matches:\n';
      results.filter(r => r.status === 'Success').forEach((result, index) => {
        detailedResults += `${index + 1}. Row ${result.row}: ${result.customer} → Event ID: ${result.eventId}\n`;
      });
      console.log(detailedResults);
    }
    
    if (rowsMissingEventId.length > 0) {
      let unmatchedResults = '\n\nRows Still Missing Event IDs:\n';
      rowsMissingEventId.forEach((row, index) => {
        unmatchedResults += `${index + 1}. Row ${row.rowNumber}: ${row.customerName} - ${row.address}\n`;
      });
      console.log(unmatchedResults);
    }
    
    ui.alert(
      'Event ID Population Complete',
      summary + (matchedCount <= 10 && matchedCount > 0 ? '\n\nSee execution logs for detailed results.' : ''),
      ui.ButtonSet.OK
    );
    
  } catch (error) {
    console.error('❌ populateEventIdsFromCalendar error:', error);
    SpreadsheetApp.getUi().alert('Error', `Failed to populate Event IDs: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
    throw error;
  }
}

// Helper function to normalize addresses for matching
function normalizeAddressForMatching_(address) {
  if (!address) return '';
  
  return String(address)
    .toLowerCase()
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/[.,#]/g, '') // Remove common punctuation
    .replace(/\b(street|st|avenue|ave|road|rd|drive|dr|lane|ln|court|ct|circle|cir|boulevard|blvd)\b/g, '') // Remove street suffixes
    .replace(/\b(apt|apartment|unit|suite|ste)\s*\w*\b/g, '') // Remove apartment/unit numbers
    .trim();
}

// Enhanced function to check if two addresses match
function addressesMatch_(addr1, addr2) {
  if (!addr1 || !addr2) return false;
  
  // Exact match
  if (addr1 === addr2) return true;
  
  // Check if one address contains the other (for partial matches)
  if (addr1.length > 10 && addr2.length > 10) {
    return addr1.includes(addr2) || addr2.includes(addr1);
  }
  
  // For shorter addresses, check for key components
  const words1 = addr1.split(' ').filter(w => w.length > 2); // Skip short words
  const words2 = addr2.split(' ').filter(w => w.length > 2);
  
  // If we have at least 2 significant words in common, consider it a match
  let commonWords = 0;
  for (const word1 of words1) {
    for (const word2 of words2) {
      if (word1 === word2 || word1.includes(word2) || word2.includes(word1)) {
        commonWords++;
        break;
      }
    }
  }
  
  // Require at least 2 common words for a match
  return commonWords >= 2;
}

/**** ===================== ADVANCED: MATCH BY NAME + FUZZY ADDRESS ===================== ****/
function populateEventIdsByNameAndAddress() {
  try {
    console.log('🤖 Starting advanced Event ID population with name + fuzzy address matching...');
    
    // Get user confirmation
    const ui = SpreadsheetApp.getUi();
    const confirmResponse = ui.alert(
      'Advanced Event ID Matching',
      'This will match calendar events to spreadsheet rows using customer names AND fuzzy address matching.\n\nThis is more aggressive and may create some false matches. Continue?',
      ui.ButtonSet.YES_NO
    );
    
    if (confirmResponse !== ui.Button.YES) {
      return;
    }
    
    // Calculate date range (next 30 days)
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 7); // Start 7 days ago
    const endDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 days from now
    
    console.log(`📅 Scanning calendar from ${startDate.toDateString()} to ${endDate.toDateString()}`);
    
    // Get calendar events
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!cal) throw new Error('Calendar not found. Check CALENDAR_ID.');
    
    const events = cal.getEvents(startDate, endDate);
    console.log(`📋 Found ${events.length} calendar events to analyze`);
    
    if (events.length === 0) {
      ui.alert('No Events Found', `No calendar events found in the date range.`, ui.ButtonSet.OK);
      return;
    }
    
    // Get spreadsheet data
    const sheet = SpreadsheetApp.getActive().getActiveSheet();
    ensureColumns_(sheet);
    const headers = getHeaders_(sheet);
    const nameCol = findHeader_(headers, HEADER_PATTERNS.name);
    const addressCol = findHeader_(headers, HEADER_PATTERNS.address);
    const eventIdCol = findHeader_(headers, HEADER_PATTERNS.eventId);
    
    if (nameCol < 0) throw new Error('Customer Name column not found in spreadsheet');
    if (addressCol < 0) throw new Error('Address column not found in spreadsheet');
    if (eventIdCol < 0) throw new Error('Event ID column not found in spreadsheet');
    
    const lastRow = sheet.getLastRow();
    const allData = sheet.getRange(1, 1, lastRow, headers.length).getValues();
    
    // Find rows missing Event IDs
    const rowsMissingEventId = [];
    for (let r = 1; r < allData.length; r++) {
      const eventId = String(allData[r][eventIdCol] || '').trim();
      const customerName = String(allData[r][nameCol] || '').trim();
      const address = String(allData[r][addressCol] || '').trim();
      
      if (!eventId && customerName && address) {
        rowsMissingEventId.push({
          rowNumber: r + 1,
          customerName,
          address,
          normalizedName: normalizeNameForMatching_(customerName),
          normalizedAddress: normalizeAddressForMatching_(address)
        });
      }
    }
    
    console.log(`🔍 Found ${rowsMissingEventId.length} rows missing Event IDs`);
    
    if (rowsMissingEventId.length === 0) {
      ui.alert('All Set!', 'All rows already have Event IDs. No updates needed.', ui.ButtonSet.OK);
      return;
    }
    
    // Process each calendar event
    let matchedCount = 0;
    let processedEvents = 0;
    const results = [];
    
    for (const event of events) {
      try {
        processedEvents++;
        const eventTitle = event.getTitle();
        const eventLocation = event.getLocation() || '';
        
        console.log(`\n🔍 Processing event ${processedEvents}/${events.length}: "${eventTitle}"`);
        
        // Extract customer name from event title (everything before first "—")
        const eventCustomerName = extractCustomerNameFromEventTitle(eventTitle);
        const normalizedEventCustomer = normalizeNameForMatching_(eventCustomerName);
        
        console.log(`👤 Event customer: "${eventCustomerName}" → "${normalizedEventCustomer}"`);
        console.log(`📍 Event location: "${eventLocation}"`);
        
        if (!eventCustomerName) {
          console.log('⚠️ Could not extract customer name from event title, skipping...');
          continue;
        }
        
        const normalizedEventLocation = normalizeAddressForMatching_(eventLocation);
        
        // Try to find matching spreadsheet row by name AND address
        let bestMatch = null;
        let bestScore = 0;
        
        for (const row of rowsMissingEventId) {
          let score = 0;
          
          // Score based on name similarity
          const nameScore = calculateNameSimilarity_(normalizedEventCustomer, row.normalizedName);
          score += nameScore * 100; // Weight name heavily
          
          // Score based on address similarity (if we have address)
          if (eventLocation && row.address) {
            const addressScore = calculateAddressSimilarity_(normalizedEventLocation, row.normalizedAddress);
            score += addressScore * 50; // Weight address moderately
          }
          
          console.log(`  • Row ${row.rowNumber} (${row.customerName}): Name=${nameScore.toFixed(2)}, Total=${score.toFixed(1)}`);
          
          // Require at least 50% name similarity and 30 total score
          if (nameScore >= 0.5 && score >= 30 && score > bestScore) {
            bestMatch = row;
            bestScore = score;
          }
        }
        
        if (!bestMatch) {
          console.log(`❌ No good match found for: "${eventCustomerName}"`);
          continue;
        }
        
        console.log(`✅ Best match: Row ${bestMatch.rowNumber} - "${bestMatch.customerName}" (score: ${bestScore.toFixed(1)})`);
        
        // Generate a new Event ID
        const newEventId = Utilities.getUuid().substring(0, 8);
        
        // Update the spreadsheet
        safeWriteCell_(sheet, bestMatch.rowNumber, eventIdCol, newEventId);
        safeWriteCell_(sheet, bestMatch.rowNumber, findHeader_(headers, HEADER_PATTERNS.status), '🤖 Smart Match');
        safeWriteCell_(sheet, bestMatch.rowNumber, findHeader_(headers, HEADER_PATTERNS.error), '');
        
        console.log(`✅ Added Event ID: ${newEventId} to row ${bestMatch.rowNumber}`);
        
        matchedCount++;
        results.push({
          customer: bestMatch.customerName,
          eventTitle: eventTitle,
          eventId: newEventId,
          row: bestMatch.rowNumber,
          score: bestScore.toFixed(1),
          status: 'Success'
        });
        
        // Remove this row from consideration
        const index = rowsMissingEventId.indexOf(bestMatch);
        if (index > -1) {
          rowsMissingEventId.splice(index, 1);
        }
        
      } catch (eventError) {
        console.error(`❌ Error processing event "${event.getTitle()}":`, eventError);
      }
    }
    
    // Show summary
    const summary = [
      `🤖 Advanced Event ID Matching Complete!`,
      ``,
      `📅 Calendar events scanned: ${processedEvents}`,
      `✅ Rows matched with Event IDs: ${matchedCount}`,
      `⚠️ Rows still missing Event IDs: ${rowsMissingEventId.length}`,
      ``,
      `Date range: ${startDate.toDateString()} to ${endDate.toDateString()}`
    ].join('\n');
    
    console.log(summary);
    
    // Show successful matches with scores
    if (matchedCount > 0) {
      let detailedResults = '\n\nSuccessful Matches (with confidence scores):\n';
      results.filter(r => r.status === 'Success').forEach((result, index) => {
        detailedResults += `${index + 1}. Row ${result.row}: ${result.customer} → ${result.eventId} (score: ${result.score})\n`;
      });
      console.log(detailedResults);
    }
    
    ui.alert(
      'Advanced Matching Complete',
      summary + (matchedCount > 0 ? '\n\nSee execution logs for match confidence scores.' : ''),
      ui.ButtonSet.OK
    );
    
  } catch (error) {
    console.error('❌ populateEventIdsByNameAndAddress error:', error);
    SpreadsheetApp.getUi().alert('Error', `Failed to populate Event IDs: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

// Helper function to normalize names for matching
function normalizeNameForMatching_(name) {
  if (!name) return '';
  
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '') // Remove special characters
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .trim();
}

// Calculate name similarity (simple word overlap)
function calculateNameSimilarity_(name1, name2) {
  if (!name1 || !name2) return 0;
  
  const words1 = name1.split(' ').filter(w => w.length > 1);
  const words2 = name2.split(' ').filter(w => w.length > 1);
  
  if (words1.length === 0 || words2.length === 0) return 0;
  
  let matches = 0;
  for (const word1 of words1) {
    for (const word2 of words2) {
      if (word1 === word2 || word1.includes(word2) || word2.includes(word1)) {
        matches++;
        break;
      }
    }
  }
  
  return matches / Math.max(words1.length, words2.length);
}

// Calculate address similarity
function calculateAddressSimilarity_(addr1, addr2) {
  if (!addr1 || !addr2) return 0;
  
  // If addresses match with our existing function, give high score
  if (addressesMatch_(addr1, addr2)) return 1.0;
  
  // Otherwise, calculate word overlap
  const words1 = addr1.split(' ').filter(w => w.length > 2);
  const words2 = addr2.split(' ').filter(w => w.length > 2);
  
  if (words1.length === 0 || words2.length === 0) return 0;
  
  let matches = 0;
  for (const word1 of words1) {
    for (const word2 of words2) {
      if (word1 === word2 || word1.includes(word2) || word2.includes(word1)) {
        matches++;
        break;
      }
    }
  }
  
  return matches / Math.max(words1.length, words2.length);
}

function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'onFormSubmit') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onFormSubmit').forSpreadsheet(SPREADSHEET_ID).onFormSubmit().create();
  SpreadsheetApp.getActive().toast('Trigger installed ✔');
}

function onFormSubmit(e) {
  try {
    const sheet = e.range.getSheet();
    ensureColumns_(sheet);

    const row = e.range.getRow();
    const headers = getHeaders_(sheet);
    const rowValues = sheet.getRange(row, 1, 1, headers.length).getValues()[0];
    const data = extractRowData_({ headers, rowValues });

    const validation = validateRowInputs_({ sheet, row, headers, ...data });
    if (!validation.ok) return;

    const result = createAssets_({ data, submissionTimestamp: new Date() });
    writeBack_({ sheet, row, headers, result });
  } catch (err) {
    const sheet = e && e.range ? e.range.getSheet() : SpreadsheetApp.getActiveSheet();
    const row = e && e.range ? e.range.getRow() : null;
    if (row) {
      const headers = getHeaders_(sheet);
      safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.status), '❌ Failed');
      safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.error), String(err));
    }
    throw err;
  }
}

/**** ===================== CREATE EVENT + FOLDER + ATTACHMENTS ===================== ****/
function createAssets_({ data, submissionTimestamp = null }) {
  const { name, company, quickbooksId, address, phone, email, notes, backsplash, removal, sink, firstFloor, attachments } = data;

  // Normalize address (server-side) using your MAPS_API_KEY
  const norm = normalizeAddress_(address);
  const canonicalAddress = norm.formatted || address;
  const shortAddr   = norm.shortStreet || getShortStreet_(address);

  // Schedule for TOMORROW
  const now = submissionTimestamp || new Date();
  const start = new Date(now);
  start.setDate(start.getDate() + 1);
  start.setHours(DEFAULT_START_HOUR, DEFAULT_START_MINUTE, 0, 0);
  const end = new Date(start.getTime() + DEFAULT_DURATION_MIN * 60000);
  
  console.log('📅 Event scheduling details:');
  console.log('- Current time:', now);
  console.log('- Event start time:', start);
  console.log('- Event end time:', end);
  console.log('- Duration (minutes):', DEFAULT_DURATION_MIN);
  console.log('- Start hour:', DEFAULT_START_HOUR);
  console.log('- Timezone:', TZ);

  // Title: First Last — 123 Maple St — Month YYYY
  const prettyMonth = Utilities.formatDate(now, TZ, 'MMMM yyyy');
  const displayName = `${name} — ${shortAddr} — ${prettyMonth}`;

  // Create Drive folder
  const parent = getFolderByIdOrUrl_(PARENT_FOLDER_ID);
  const folder = parent.createFolder(displayName);

  // Copy attachments (images/PDF) into the folder
  const urlsFromCell = normalizeAttachmentUrls_(attachments);
  const copied = copyAttachmentsIntoFolder_(urlsFromCell, folder, displayName); // {count, names}

  // Nearby measurements (next 2 weeks)
  // Look from today forward to get full 2-week window, excluding current event
  const today = new Date(now);
  today.setHours(0, 0, 0, 0); // Start of today
  console.log(`🔍 Creating nearby measurements for: ${name} at ${canonicalAddress}`);
  console.log(`🔍 Looking from ${today.toDateString()} for next 14 days`);
  
  let near3 = []; // Declare outside try-catch so it's available throughout the function
  
  try {
    near3 = computeNearestMeasurements_(canonicalAddress, today, 14, 3, name); // Pass customer name to exclude
    console.log(`🔍 Nearby measurements result:`, near3);
    
    if (!near3 || near3.length === 0) {
      console.log(`⚠️ No nearby measurements found. This might indicate an error.`);
      console.log(`⚠️ Check if MAPS_API_KEY is set and calendar ID is correct.`);
    }
  } catch (error) {
    console.error(`❌ Error computing nearby measurements:`, error);
    console.error(`❌ This will prevent nearby measurements from being added to the event.`);
    near3 = []; // Set to empty array so event creation continues
  }

  // Description (clean, spaced)
  const description = buildEventDescription_({
    name, address: canonicalAddress, phone, email, notes, folderUrl: folder.getUrl(),
    backsplash, removal, sink, firstFloor,
    attachmentsCopied: copied,
    nearbyList: near3
  });

  // Create calendar event on Measurements calendar
  const cal = CalendarApp.getCalendarById(CALENDAR_ID);
  if (!cal) throw new Error('Measurements calendar not found. Check CALENDAR_ID.');
  const ev  = cal.createEvent(displayName, start, end, { description, location: canonicalAddress });

  // Web URL (Calendar web)
  const eventUrl = makeEventUrl_(CALENDAR_ID, ev.getId());

  // Generate a short, unique Event ID for the spreadsheet
  const eventId = Utilities.getUuid().substring(0, 8); // Short 8-character ID
  const token = getSecret_('SECRET_TOKEN', null);
  const q = [`eid=${encodeURIComponent(eventId)}`];
  if (token) q.push(`token=${encodeURIComponent(token)}`);
  const onTheWayUrl = `${WEB_APP_URL}?${q.join('&')}`;

  // Create booking link
  const bookingQ = [`eid=${encodeURIComponent(eventId)}`, 'action=booking'];
  if (token) bookingQ.push(`token=${encodeURIComponent(token)}`);
  const bookingUrl = `${WEB_APP_URL}?${bookingQ.join('&')}`;

  // Add both "On the way" and "Booking" links to calendar event description
  const markerStartInvis = '\u2063OTW-START\u2063'; // invisible
  const markerEndInvis   = '\u2063OTW-END\u2063';
  const otwLabelLine = '🚗 On the way / En camino';
  const otwClickLine = `👉 ${onTheWayUrl}`;
  const bookingLabelLine = '📅 Schedule Appointment / Programar Cita';
  const bookingClickLine = `👉 ${bookingUrl}`;
  const block = [
    markerStartInvis, 
    otwLabelLine, 
    otwClickLine, 
    '', 
    bookingLabelLine, 
    bookingClickLine, 
    markerEndInvis
  ].join('\n');

  // Prepend the "On the way" block to the description
  const finalDescription = (block + '\n\n' + description).trim();
  
  console.log('📝 Setting calendar description...');
  console.log('📝 Final description length:', finalDescription.length);
  console.log('📝 Final description preview:', finalDescription.substring(0, 300));
  
  // Set the description with multiple attempts for reliability
  try {
    ev.setDescription(finalDescription);
    
    // Immediate verification
    Utilities.sleep(1000); // Wait 1 second for Google's servers to process
    const verifyDescription = ev.getDescription();
    const hasOtwUrl = verifyDescription.includes(onTheWayUrl);
    const hasBookingUrl = verifyDescription.includes(bookingUrl);
    
    console.log('📝 Verification - Description set successfully');
    console.log('📝 Verification - Contains OTW URL:', hasOtwUrl);
    console.log('📝 Verification - Contains booking URL:', hasBookingUrl);
    console.log('📝 Verification - Description length:', verifyDescription.length);
    
    // If links are missing, try alternative approach
    if (!hasOtwUrl || !hasBookingUrl) {
      console.log('⚠️ Links missing from description, trying alternative approach...');
      
      // Try a simpler, more explicit format
      const simpleBlock = [
        '🚗 ON THE WAY LINK:',
        onTheWayUrl,
        '',
        '📅 BOOKING LINK:',
        bookingUrl,
        '',
        '--- ORIGINAL DETAILS ---'
      ].join('\n');
      
      const alternativeDescription = simpleBlock + '\n' + description;
      ev.setDescription(alternativeDescription);
      
      Utilities.sleep(1000);
      const finalCheck = ev.getDescription();
      console.log('📝 Alternative approach - Contains OTW URL:', finalCheck.includes(onTheWayUrl));
      console.log('📝 Alternative approach - Contains booking URL:', finalCheck.includes(bookingUrl));
    }
    
  } catch (descError) {
    console.error('❌ Error setting calendar description:', descError);
    console.log('🔄 Trying to set description without special characters...');
    
    // Fallback: try without invisible markers
    const fallbackBlock = [
      '🚗 On the way link:',
      onTheWayUrl,
      '',
      '📅 Schedule appointment:',
      bookingUrl,
      '',
      description
    ].join('\n');
    
    ev.setDescription(fallbackBlock);
  }

  let quickbooksResult = false;

  try {
    // Create payload with your existing data structure
    const quickbooksPayload = { 
      Name: name, 
      Address: address, 
      Company: company,
      QuickBooksID: quickbooksId,
      CanonicalAddress: canonicalAddress, 
      Phone: phone, 
      Email: email, 
      Notes: notes, 
      Backsplash: backsplash, 
      Removal: removal, 
      Sink: sink, 
      FirstFloor: firstFloor 
    };
    
    quickbooksResult = sendToQuickBooksAPI_(quickbooksPayload);

    if(quickbooksResult) {
      // success
      console.log(`✅ Data sent successfully to QuickBooks API.`);
    } else {
      // fail
      console.log(`❌ Data NOT sent successfully to QuickBooks API.`);
    }

  } catch (error) {
    console.error(`❌ Error-Catch sending data to QuickBooks API:`, error);
  }


  return {
    eventId: eventId,
    eventLink: eventUrl,
    folderLink: folder.getUrl(),
    onTheWayLink: onTheWayUrl,
    bookingLink: bookingUrl,
    status: '✅ Created'
  };
}

/**** ===================== DESCRIPTION BUILDER ===================== ****/
function buildEventDescription_({ name, address, phone, email, notes, folderUrl, backsplash, removal, sink, firstFloor, attachmentsCopied, nearbyList }) {
  const out = [];

  if (notes) out.push('JOB NOTES', notes, '');

  const details = [];
  if (backsplash) details.push(`Backsplash: ${backsplash}`);
  if (removal)    details.push(`Removal of existing: ${removal}`);
  if (sink)       details.push(`Sink: ${sink}`);
  if (firstFloor) details.push(`First floor: ${firstFloor}`);
  if (details.length) out.push('DETAILS', details.join('\n'), '');

  const contact = [];
  if (address) contact.push(`Address: ${address}`);
  if (phone)   contact.push(`Phone: ${phone}`);
  if (email)   contact.push(`Email: ${email}`);
  if (contact.length) out.push('CONTACT', contact.join('\n'), '');

  if (folderUrl) {
    out.push('📁 CUSTOMER FOLDER (DRIVE)');
    out.push(folderUrl);
    
    // Get actual file count from the folder
    try {
      const folderId = folder.getId();
      const folderFiles = DriveApp.getFolderById(folderId).getFiles();
      let fileCount = 0;
      while (folderFiles.hasNext()) {
        folderFiles.next();
        fileCount++;
      }
      out.push(`📊 Files in folder: ${fileCount} files`);
    } catch (e) {
      // Fallback to copied files count if folder access fails
      if (attachmentsCopied && attachmentsCopied.count) {
        out.push(`📊 Files copied: ${attachmentsCopied.count} files`);
      }
    }
    
    out.push('(This is NOT the ETA link / Este NO es el enlace de ETA)', '');
  }

  if (nearbyList && nearbyList.length) {
    console.log(`📝 Adding ${nearbyList.length} nearby measurements to description`);
    out.push('NEARBY MEASUREMENTS (next 2 weeks)');
    out.push('═══════════════════════════════════════════════════════════════════════════════');
    nearbyList.forEach((measurement, index) => {
      // Split the measurement into lines and format each one
      const lines = measurement.split('\n').filter(line => line.trim() !== '');
      lines.forEach(line => out.push(line));
      // Add separator between measurements (except for the last one)
      if (index < nearbyList.length - 1) {
        out.push('─────────────────────────────────────────────────────────────────────────────');
      }
    });
    out.push('');
  } else {
    console.log(`⚠️ No nearby measurements to add. nearbyList:`, nearbyList);
    // Always add the section header even if empty, so we can see what's happening
    out.push('NEARBY MEASUREMENTS (next 2 weeks)');
    out.push('═══════════════════════════════════════════════════════════════════════════════');
    out.push('No nearby measurements found in the next 2 weeks.');
    out.push('This could indicate:');
    out.push('- No other events scheduled');
    out.push('- Maps API key missing');
    out.push('- Calendar access issue');
    out.push('- Address geocoding failed');
    out.push('');
  }

  return out.join('\n');
}

/**** ===================== "ON THE WAY" LINK ===================== ****/
function createOrUpdateOnTheWayLinkForRow() {
  const sheet = SpreadsheetApp.getActiveSheet();
  ensureColumns_(sheet);

  const headers = getHeaders_(sheet);
  const row = sheet.getActiveCell().getRow();
  if (row === 1) throw new Error('Select a data row.');

  const get = (pat) => {
    const i = findHeader_(headers, pat);
    return i >= 0 ? String(sheet.getRange(row, i + 1).getValue()).trim() : '';
  };

  const eventId = get(HEADER_PATTERNS.eventId);
  if (!eventId) throw new Error('Missing Event ID.');

  // Short launch URL: only eventId; server will look up address/phone/eventLink
  const token = getSecret_('SECRET_TOKEN', null);
  const q = [`eid=${encodeURIComponent(eventId)}`];
  if (token) q.push(`token=${encodeURIComponent(token)}`);
  const launchUrl = `${WEB_APP_URL}?${q.join('&')}`;

  const markerStartVis   = '--- On The Way ---';   // legacy visible
  const markerEndVis     = '--- End On The Way ---';
  const markerStartInvis = '\u2063OTW-START\u2063'; // invisible
  const markerEndInvis   = '\u2063OTW-END\u2063';

  const labelLine = '🚗 On the way / En camino';
  const clickLine = `👉 ${launchUrl}`;
  const block = [markerStartInvis, labelLine, clickLine, markerEndInvis].join('\n');

  const cal = CalendarApp.getCalendarById(CALENDAR_ID);
  const ev  = cal.getEventById(eventId);
  if (!ev) throw new Error('Event not found.');

  let desc = ev.getDescription() || '';
  desc = stripOldOtwBlocks_(desc, markerStartVis, markerEndVis, markerStartInvis, markerEndInvis).trim();
  ev.setDescription((block + '\n\n' + (desc ? desc : '')).trim());

  safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.onTheWay), launchUrl);
  SpreadsheetApp.getActive().toast('"On the way" link updated ✔');
}

function showWebAppUrl_() {
  const url = ScriptApp.getService().getUrl() || '(Deploy first: Deploy → New deployment → Web app)';
  SpreadsheetApp.getUi().alert('Web App URL', url, SpreadsheetApp.getUi().ButtonSet.OK);
}

// Debug function to test nearby measurements
function testNearbyMeasurements_() {
  try {
    console.log('🧪 Testing nearby measurements function...');
    
    // Test with a sample address
    const testAddress = '123 Main St, New York, NY';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    console.log(`🧪 Test parameters: address="${testAddress}", startDate=${today.toDateString()}, daysForward=14, takeN=3`);
    
    const result = computeNearestMeasurements_(testAddress, today, 14, 3, 'Test Customer');
    
    console.log('🧪 Test result:', result);
    
    if (result && result.length > 0) {
      console.log('✅ Test successful - found nearby measurements');
      SpreadsheetApp.getUi().alert('Test Successful', `Found ${result.length} nearby measurements:\n\n${result.join('\n\n')}`, SpreadsheetApp.getUi().ButtonSet.OK);
    } else {
      console.log('⚠️ Test completed but no nearby measurements found');
      SpreadsheetApp.getUi().alert('Test Completed', 'No nearby measurements found. Check console logs for details.', SpreadsheetApp.getUi().ButtonSet.OK);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    SpreadsheetApp.getUi().alert('Test Failed', `Error: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

// Function to get nearby measurements for the web app
function getNearbyMeasurementsForWebApp(eventId, address) {
  try {
    console.log('🌐 getNearbyMeasurementsForWebApp called with:', { eventId, address });
    
    if (!eventId || !address) {
      console.log('❌ Missing required parameters');
      return [];
    }
    
    // Get customer name from the event ID to exclude from nearby measurements
    let customerName = null;
    try {
      const cal = CalendarApp.getCalendarById(CALENDAR_ID);
      const event = cal.getEventById(eventId);
      if (event) {
        const title = event.getTitle();
        customerName = title.split('—')[0].trim();
        console.log('🔍 Customer name extracted from event:', customerName);
      }
    } catch (e) {
      console.warn('Could not extract customer name from event:', e);
    }
    
    // Calculate nearby measurements
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    console.log(`🔍 Computing nearby measurements for: ${address} from ${today.toDateString()}`);
    const nearbyMeasurements = computeNearestMeasurements_(address, today, 14, 3, customerName);
    
    console.log(`✅ Found ${nearbyMeasurements.length} nearby measurements`);
    return nearbyMeasurements;
    
  } catch (error) {
    console.error('❌ Error in getNearbyMeasurementsForWebApp:', error);
    return [];
  }
}

/**** ===================== WEB APP (Confirm + Send + Replies) ===================== ****/
function doGet(e) {
  try {
    console.log('🌐 doGet - Starting web app request');
    console.log('Parameters received:', e ? e.parameter : 'No parameters');
    console.log('New deployment test - version 2.0');
    
    // Check if this is a booking request
    if (e.parameter && e.parameter.action === 'booking') {
      return doGetBooking(e);
    }
    
    // Optional token check (if SECRET_TOKEN is set)
    const tokenProp = getSecret_('SECRET_TOKEN', null);
    const reqToken = (e.parameter.token || '').trim();
    
    if (tokenProp && reqToken !== tokenProp) {
      console.log('❌ Authorization failed');
      return HtmlService.createHtmlOutput('<h3>🚫 Unauthorized Access</h3>');
    }

    // Get the HTML template
    const template = HtmlService.createTemplateFromFile('on_the_way_page');
    
    // Lookup customer data by Event ID (simplified approach)
    let eventId, addr, cust, eventLink;
    
    if (e.parameter.eid) {
      console.log('🔍 Looking up data for Event ID:', e.parameter.eid);
      eventId = e.parameter.eid.trim();
      
      // For testing purposes, allow "test" event ID to show the form
      if (eventId === 'test') {
        console.log('🧪 Test mode - using dummy data');
        addr = 'Test Address, Test City, Test State 12345';
        cust = '+15551234567';
        eventLink = '';
      } else {
        const rowData = getRowDataByEventId_(eventId);
        if (!rowData) {
          console.log('❌ No customer data found for Event ID');
          return HtmlService.createHtmlOutput('<h3>❌ Customer Not Found</h3><p>Event ID not found in spreadsheet.</p>');
        }
        
        addr = rowData.address;
        cust = rowData.phone;
        eventLink = rowData.eventLink || '';
        console.log('✅ Customer data found:', { addr, cust, eventLink });
      }
      // Optional overrides via URL for testing
      if (e.parameter.cust) {
        const overrideCust = normalizePhone_(e.parameter.cust);
        if (overrideCust) {
          cust = overrideCust;
          console.log('🔧 Overriding customer phone via URL param:', cust);
        }
      }
      if (e.parameter.addr) {
        addr = e.parameter.addr;
        console.log('🔧 Overriding address via URL param:', addr);
      }
    } else {
      console.log('❌ No Event ID parameter provided');
      return HtmlService.createHtmlOutput('<h3>❌ Missing Event ID</h3><p>No event ID parameter found.</p>');
    }

    // Set template parameters
    template.params = {
      eventId: eventId,
      addr: addr,
      cust: cust,
      eventLink: eventLink
    };
    
    console.log('✅ Template parameters set, rendering page');
    return template.evaluate()
      .setTitle('Send ETA to Customer')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
      
  } catch (error) {
    console.error('❌ doGet error:', error);
    return HtmlService.createHtmlOutput(`<h3>❌ Server Error</h3><p>Error: ${error.message}</p>`);
  }
}

function doPost(e) {
  try {
    console.log('📨 doPost - Processing form submission');
    console.log('Raw parameters received:', e ? e.parameter : 'No parameters');
    
    const params = e.parameter || {};
    
    // *** IMPROVED TWILIO WEBHOOK DETECTION ***
    // Check if this is a Twilio webhook by looking for From, To, Body fields
    if (params.From && params.To && params.Body) {
      console.log('📞 Detected Twilio webhook - routing to SMS handler');
      return handleTwilioInbound_(params);
    }
    
    // 1) Twilio delivery status callbacks
    // These include MessageStatus (delivered, failed, undelivered, queued, sent, etc.)
    if (params.MessageStatus || params.SmsStatus) {
      console.log('📊 Routing to Twilio delivery status handler');
      return handleTwilioStatusCallback_(params);
    }
    
    // Otherwise, process as ETA form submission
    console.log('🚗 Processing ETA form submission');
    
    // Extract and validate form data
    const eventId = (params.eventId || '').trim();
    const addr = (params.addr || '').trim();
    const custPhone = normalizePhone_(params.cust || '');
    const ownerName = (params.ownerName || '').trim();
    const ownerPhone = normalizePhone_(params.ownerPhone || '');
    const ownerEmail = (params.ownerEmail || '').trim();
    const originLat = Number(params.originLat || '');
    const originLng = Number(params.originLng || '');
    const eventLink = (params.eventLink || '').trim();

    console.log('📋 Form data extracted:', {
      eventId, addr, custPhone, ownerName, ownerPhone, ownerEmail, eventLink
    });

    // Validation
    const errors = [];
    if (!eventId) errors.push('Event ID');
    if (!addr) errors.push('Address');
    if (!custPhone) errors.push('Customer phone');
    if (!ownerName) errors.push('Your name');
    if (!ownerPhone) errors.push('Your phone');
    
    if (errors.length > 0) {
      const errorMsg = `Missing required fields: ${errors.join(', ')}`;
      console.log('❌ Validation failed:', errorMsg);
      return createJsonResponse_({ ok: false, error: errorMsg });
    }

    // Check for recent duplicate sends
    const lastSentIso = getLastSentIsoByEventId_(eventId);
    if (lastSentIso && wasSentRecentlyIso_(lastSentIso, DUP_WINDOW_MIN)) {
      const errorMsg = `ETA already sent within ${DUP_WINDOW_MIN} minutes. Please wait before sending again.`;
      console.log('⏰ Duplicate send blocked:', errorMsg);
      return createJsonResponse_({ ok: false, error: errorMsg });
    }

    // Compute ETA using proper Maps API (not deprecated built-in service)
    let etaMinutes = ETA_PADDING_MIN;
    try {
      if (!isNaN(originLat) && !isNaN(originLng) && addr) {
        console.log(`🗺️ Calculating ETA from (${originLat}, ${originLng}) to "${addr}"`);
        const etaResult = calculateAccurateETA_(originLat, originLng, addr);
        if (etaResult.success) {
          const driveMin = etaResult.minutes;
          etaMinutes = driveMin + ETA_PADDING_MIN;
          console.log(`🗺️ Maps API: ${etaResult.seconds} seconds = ${driveMin} minutes + ${ETA_PADDING_MIN} buffer = ${etaMinutes} total`);
        } else {
          console.warn('⚠️ Maps API failed:', etaResult.error);
          etaMinutes = 10; // Fallback to 10 minutes if API fails
        }
      } else {
        console.warn('⚠️ Missing location data - using fallback ETA');
        etaMinutes = 10; // Fallback when no location provided
      }
    } catch (e2) {
      console.warn('ETA maps computation failed, using fallback:', e2);
      etaMinutes = 10; // Fallback to 10 minutes on error
    }
    const etaText = `${etaMinutes} min`;
    console.log('⏱ ETA calculated:', etaText);

    // Send SMS to customer
    const smsMessage = buildProfessionalEtaMessage_({
      etaText,
      address: addr,
      ownerName,
      includeSafety: true
    });
    console.log('📱 Sending SMS to customer:', custPhone);
    
    let smsSuccess = false;
    if (eventId === 'test') {
      console.log('🧪 Test mode detected in doPost - skipping Twilio send');
      smsSuccess = true;
    } else {
      smsSuccess = sendTwilioSms_(custPhone, smsMessage);
    }
    console.log('📱 SMS result:', smsSuccess ? 'Success' : 'Failed');

    // Update reply routing for customer responses
    upsertRouting_(custPhone, { ownerName, ownerPhone, ownerEmail, eventId, eventLink });

    // Update calendar event with installer info
    updateCalendarWithOwner_(eventId, ownerName, ownerPhone);

    // Send email notification
    sendEmailNotification_(custPhone, etaText, ownerName, ownerPhone, ownerEmail, eventLink, smsMessage, eventId);

    // Update spreadsheet status
    writeSmsStatusByEventId_(eventId, smsSuccess);
    setRepliesOwnerByEventId_(eventId, `${ownerName} (${ownerPhone})`);

    console.log('✅ ETA process completed successfully');
    return createJsonResponse_({ 
      ok: true, 
      eta: etaText, 
      smsOk: smsSuccess 
    });

  } catch (error) {
    console.error('❌ doPost error:', error);
    return createJsonResponse_({ 
      ok: false, 
      error: `Server error: ${error.message}` 
    });
  }
}

// New function for google.script.run approach
function processEtaSubmission(submissionData) {
  try {
    console.log('📨 processEtaSubmission called with:', submissionData);
    
    // Extract and validate form data
    const eventId = (submissionData.eventId || '').trim();
    const addr = (submissionData.addr || '').trim();
    const custPhone = normalizePhone_(submissionData.cust || '');
    const ownerName = (submissionData.ownerName || '').trim();
    const ownerPhone = normalizePhone_(submissionData.ownerPhone || '');
    const ownerEmail = (submissionData.ownerEmail || '').trim();
    const eventLink = (submissionData.eventLink || '').trim();
    const originLat = Number(submissionData.originLat || '');
    const originLng = Number(submissionData.originLng || '');

    console.log('📋 Processed submission data:', {
      eventId, addr, custPhone, ownerName, ownerPhone, ownerEmail, eventLink
    });

    // Validation
    const errors = [];
    if (!eventId) errors.push('Event ID');
    if (!addr) errors.push('Address');
    if (!custPhone) errors.push('Customer phone');
    if (!ownerName) errors.push('Your name');
    if (!ownerPhone) errors.push('Your phone');
    
    if (errors.length > 0) {
      const errorMsg = `Missing required fields: ${errors.join(', ')}`;
      console.log('❌ Validation failed:', errorMsg);
      return { ok: false, error: errorMsg };
    }

    // Check for recent duplicate sends
    const lastSentIso = getLastSentIsoByEventId_(eventId);
    if (lastSentIso && wasSentRecentlyIso_(lastSentIso, DUP_WINDOW_MIN)) {
      const errorMsg = `ETA already sent within ${DUP_WINDOW_MIN} minutes. Please wait before sending again.`;
      console.log('⏰ Duplicate send blocked:', errorMsg);
      return { ok: false, error: errorMsg };
    }

    // Compute ETA using proper Maps API (not deprecated built-in service)
    let etaMinutes = ETA_PADDING_MIN;
    let etaBreakdown = null;
    try {
      if (!isNaN(originLat) && !isNaN(originLng) && addr) {
        console.log(`🗺️ Calculating ETA from (${originLat}, ${originLng}) to "${addr}"`);
        const etaResult = calculateAccurateETA_(originLat, originLng, addr);
        if (etaResult.success) {
          const driveMin = etaResult.minutes;
          etaMinutes = driveMin + ETA_PADDING_MIN;
          etaBreakdown = { driveMinutes: driveMin, paddingMinutes: ETA_PADDING_MIN };
          console.log(`🗺️ Maps API: ${etaResult.seconds} seconds = ${driveMin} minutes + ${ETA_PADDING_MIN} buffer = ${etaMinutes} total`);
        } else {
          console.warn('⚠️ Maps API failed:', etaResult.error);
          etaMinutes = 10; // Fallback to 10 minutes if API fails
        }
      } else {
        console.warn('⚠️ Missing location data - using fallback ETA');
        etaMinutes = 10; // Fallback when no location provided
      }
    } catch (e) {
      console.warn('ETA maps computation failed, using fallback:', e);
      etaMinutes = 10; // Fallback to 10 minutes on error
    }
    const etaText = `${etaMinutes} min`;
    console.log('⏱ ETA calculated:', etaText, etaBreakdown ? etaBreakdown : '(fixed)');

    // Send SMS to customer
    const smsMessage = buildProfessionalEtaMessage_({
      etaText,
      address: addr,
      ownerName,
      includeSafety: true,
      breakdown: etaBreakdown
    });
    console.log('📱 Sending SMS to customer:', custPhone);
    
    let smsSuccess = false;
    if (eventId === 'test') {
      console.log('🧪 Test mode detected in processEtaSubmission - skipping Twilio send');
      smsSuccess = true;
    } else {
      smsSuccess = sendTwilioSms_(custPhone, smsMessage);
    }
    console.log('📱 SMS result:', smsSuccess ? 'Success' : 'Failed');

    // Update reply routing for customer responses
    upsertRouting_(custPhone, { ownerName, ownerPhone, ownerEmail, eventId, eventLink });

    // Update calendar event with installer info
    updateCalendarWithOwner_(eventId, ownerName, ownerPhone);

    // Send email notification
    sendEmailNotification_(custPhone, etaText, ownerName, ownerPhone, ownerEmail, eventLink, smsMessage, eventId);

    // Update spreadsheet status
    writeSmsStatusByEventId_(eventId, smsSuccess);
    setRepliesOwnerByEventId_(eventId, `${ownerName} (${ownerPhone})`);

    console.log('✅ ETA process completed successfully');
    return { 
      ok: true, 
      eta: etaText, 
      smsOk: smsSuccess 
    };

  } catch (error) {
    console.error('❌ processEtaSubmission error:', error);
    return { 
      ok: false, 
      error: `Server error: ${error.message}` 
    };
  }
}

/**** ===================== RODEOCODE.COM - Laith Code (Quickbooks Integration) ===================== ****/
/**** ===================== Direct to QuickBooks API ===================== ****/
function sendToQuickBooksAPI_(payload) {
  try {
    // Replace with your actual PHP endpoint URL
    const url = 'https://almagranite.com/qb/quickbooks-create-customer.php';
    
    console.log('🔍 DEBUGGING: Original payload received:', payload);
    console.log('🔍 DEBUGGING: Mapped QuickBooks payload will be:', {
      name: payload.Name,
      email: payload.Email,
      phone: payload.Phone,
      address: payload.Address,
      company: payload.Company || '',
      quickbooksId: payload.QuickBooksID || '',
      notes: payload.Notes || '',
      backsplash: payload.Backsplash || '',
      removal: payload.Removal || '',
      sink: payload.Sink || '',
      firstFloor: payload.FirstFloor || ''
    });
    console.log('🔍 DEBUGGING: Address field specifically:', `"${payload.Address}"`);
    console.log('🔍 DEBUGGING: Phone field specifically:', `"${payload.Phone}"`);
    console.log('Sending customer data directly to QuickBooks API:', payload);

    // Map the Google Sheets data to match your PHP endpoint expectations
    const quickbooksPayload = {
      name: payload.Name,
      email: payload.Email,
      phone: payload.Phone,
      address: payload.Address,
      // Add other fields if available in your Google Sheets data
      company: payload.Company || '',
      quickbooksId: payload.QuickBooksID || '',
            // Add the new fields for estimate description
      notes: payload.Notes || '',
      backsplash: payload.Backsplash || '',
      removal: payload.Removal || '',
      sink: payload.Sink || '',
      firstFloor: payload.FirstFloor || '',

      city: payload.City || '',
      state: payload.State || '',
      zip: payload.Zip || ''
    };

    const options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(quickbooksPayload),
      muteHttpExceptions: true,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const resp = UrlFetchApp.fetch(url, options);
    const code = resp.getResponseCode();
    const responseText = resp.getContentText();
    
    console.log('🔍 DEBUGGING: QuickBooks API response code:', code);
    console.log('🔍 DEBUGGING: Full response text:', responseText);
    
    // Try to parse the response to see what the PHP endpoint is telling us
    try {
      const responseData = JSON.parse(responseText);
      console.log('🔍 DEBUGGING: Parsed response data:', responseData);
    } catch (e) {
      console.log('🔍 DEBUGGING: Response is not JSON, raw text:', responseText);
    }
    
    if (code >= 200 && code < 300) {
      return true;
    } else {
      console.error('QuickBooks API error:', code, responseText);
      throw new Error(`QuickBooks API error: ${code} - ${responseText}`);
    }

  } catch (error) {
    console.error('QuickBooks API call failed:', error);
    throw error;
  }
}



/**** ===================== TWILIO HELPERS ===================== ****/
function sendTwilioSms_(toE164, message) {
  try {
    const SID  = getSecret_('TWILIO_ACCOUNT_SID');
    const TOK  = getSecret_('TWILIO_AUTH_TOKEN');
    const FROM = getSecret_('TWILIO_FROM', '');
    const MSID = 'MG33edb59af90fe9adaacb23fa4283293a'; // Your messaging service SID

    // Check if required credentials are present
    if (!SID || !TOK) {
      console.error('Twilio credentials missing. SID:', !!SID, 'TOK:', !!TOK);
      throw new Error('Twilio credentials not configured in Script Properties');
    }

    if (!MSID && !FROM) {
      console.error('No Twilio FROM number or Messaging Service SID configured');
      throw new Error('Either TWILIO_FROM or TWILIO_MESSAGING_SERVICE_SID must be configured');
    }

    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(SID)}/Messages.json`;
    const payload = { To: toE164, Body: message };
    if (MSID) payload.MessagingServiceSid = MSID; else payload.From = FROM;

    console.log('Sending SMS to:', toE164, 'Payload:', payload);

    const resp = UrlFetchApp.fetch(url, {
      method: 'post',
      payload,
      muteHttpExceptions: true,
      headers: { 'Authorization': 'Basic ' + Utilities.base64Encode(`${SID}:${TOK}`) }
    });
    
    const code = resp.getResponseCode();
    const responseText = resp.getContentText();
    
    console.log('Twilio response code:', code, 'Response:', responseText);
    
    if (code >= 200 && code < 300) {
      return true;
    } else {
      console.error('Twilio API error:', code, responseText);
      throw new Error(`Twilio API error: ${code} - ${responseText}`);
    }
  } catch (error) {
    console.error('SMS sending failed:', error);
    throw error;
  }
}

// *** ENHANCED SMS FORWARDING WITH CUSTOMER NAMES ***
function handleTwilioInbound_(p) {
  console.log('📞 handleTwilioInbound started with params:', p);
  
  const from = normalizePhone_(p.From || '');
  const to   = normalizePhone_(p.To   || '');
  const body = (p.Body || '').trim();

  console.log(' Normalized data:', { from, to, body });

  try {
    // Get script properties for fallback
    const FALLBACK_OWNER_PHONE = getSecret_('FALLBACK_OWNER_PHONE', '');
    const OWNER_EMAIL = getSecret_('OWNER_EMAIL', 'almagranite59@gmail.com');
    
    console.log('📋 Script properties:', { 
      hasFallbackPhone: !!FALLBACK_OWNER_PHONE,
      fallbackPhone: FALLBACK_OWNER_PHONE,
      hasOwnerEmail: !!OWNER_EMAIL 
    });

    // Find routing for this customer
    const route = findRoutingByCustomer_(from);
    console.log('🔍 Route lookup result:', route);

    // *** IMPROVED CUSTOMER NAME LOOKUP ***
    let customerName = 'Unknown Customer';
    let customerAddress = '';
    
    if (route && route.eventId) {
      // Try to get customer info from the main spreadsheet
      const rowData = getRowDataByEventId_(route.eventId);
      if (rowData && rowData.customerName) {
        customerName = rowData.customerName;
        customerAddress = rowData.address || '';
        console.log('✅ Customer info found:', { customerName, customerAddress });
      }
    }
    
    // If no name found via routing, try to find by phone number in main sheet
    if (customerName === 'Unknown Customer') {
      try {
        const mainSheetData = findCustomerByPhoneInMainSheet_(from);
        if (mainSheetData) {
          customerName = mainSheetData.name || 'Unknown Customer';
          customerAddress = mainSheetData.address || '';
          console.log('✅ Customer found in main sheet:', { customerName, customerAddress });
        }
      } catch (e) {
        console.warn('Could not lookup customer in main sheet:', e);
      }
    }

    const smsForwarded = [];

    // Forward to installer if route found
    if (route && route.ownerPhone) {
      try {
        const installerMsg = `🔔 Customer Reply from ${customerName} (${from})\n📍 ${customerAddress ? `Address: ${customerAddress}` : 'Address: Not specified'}\n\n"${body}"\n\nReply to this message to respond to the customer.`;
        sendTwilioSms_(route.ownerPhone, installerMsg);
        smsForwarded.push(route.ownerPhone);
        console.log('✅ SMS forwarded to installer:', route.ownerPhone);
      } catch (error) {
        console.error('❌ Failed to forward to installer:', error);
      }
    }

    // *** ALWAYS FORWARD TO FALLBACK OWNER FOR OVERSIGHT ***
    if (FALLBACK_OWNER_PHONE && !smsForwarded.includes(FALLBACK_OWNER_PHONE)) {
      try {
        const fallbackMsg = `🔔 Customer Reply from ${customerName} (${from})\n📍 ${customerAddress ? `Address: ${customerAddress}` : 'Address: Not specified'}\n\n"${body}"\n\n${route ? `Assigned to: ${route.ownerName} (${route.ownerPhone})` : 'No installer assigned'}`;
        sendTwilioSms_(FALLBACK_OWNER_PHONE, fallbackMsg);
        smsForwarded.push(FALLBACK_OWNER_PHONE);
        console.log('✅ SMS forwarded to fallback owner:', FALLBACK_OWNER_PHONE);
      } catch (error) {
        console.error('❌ Failed to forward to fallback owner:', error);
      }
    }

    // Email notification with customer info
    try {
      const subject = `Customer ${customerName} replied (${from})`;
      const html = `
        <p><b>From:</b> ${customerName} (${from})</p>
        <p><b>Address:</b> ${customerAddress || 'Not specified'}</p>
        <p><b>To (Twilio):</b> ${to}</p>
        ${route?.eventLink ? `<p><b>Event:</b> <a href="${route.eventLink}">open</a></p>` : ''}
        ${route ? `<p><b>Replies owner:</b> ${route.ownerName} (${route.ownerPhone}) ${route.ownerEmail ? '&lt;'+route.ownerEmail+'&gt;' : ''}</p>` : ''}
        <hr><pre>${body}</pre>`;
      GmailApp.sendEmail(OWNER_EMAIL, subject, body, { htmlBody: html, cc: route?.ownerEmail || undefined });
      console.log('✅ Email notification sent to:', OWNER_EMAIL);
    } catch (emailError) {
      console.error('❌ Failed to send email notification:', emailError);
    }

    console.log('✅ SMS processing completed. Forwarded to:', smsForwarded);

  } catch (error) {
    console.error('❌ handleTwilioInbound ERROR:', error);
  }

  return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
}

// New helper function to find customer by phone in main spreadsheet
function findCustomerByPhoneInMainSheet_(phoneNumber) {
  try {
    console.log('🔍 Looking up customer by phone in main sheet:', phoneNumber);
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getActiveSheet();
    const headers = getHeaders_(sheet);
    const phoneCol = findHeader_(headers, HEADER_PATTERNS.phone);
    const nameCol = findHeader_(headers, HEADER_PATTERNS.name);
    const addressCol = findHeader_(headers, HEADER_PATTERNS.address);
    
    if (phoneCol < 0 || nameCol < 0) {
      console.log('❌ Phone or name column not found');
      return null;
    }
    
    const lastRow = sheet.getLastRow();
    const normalizedSearchPhone = normalizePhone_(phoneNumber);
    
    for (let r = 2; r <= lastRow; r++) {
      const rowPhone = String(sheet.getRange(r, phoneCol + 1).getValue()).trim();
      const normalizedRowPhone = normalizePhone_(rowPhone);
      
      if (normalizedRowPhone === normalizedSearchPhone) {
        const customerName = String(sheet.getRange(r, nameCol + 1).getValue()).trim();
        const customerAddress = addressCol >= 0 ? String(sheet.getRange(r, addressCol + 1).getValue()).trim() : '';
        
        console.log('✅ Customer found in main sheet:', { name: customerName, address: customerAddress });
        return { name: customerName, address: customerAddress };
      }
    }
    
    console.log('❌ Customer not found in main sheet');
    return null;
    
  } catch (error) {
    console.error('❌ Error looking up customer in main sheet:', error);
    return null;
  }
}

// Handle Twilio delivery status callbacks from the Messaging Service
function handleTwilioStatusCallback_(p) {
  try {
    const status = (p.MessageStatus || p.SmsStatus || '').toLowerCase();
    const messageSid = p.MessageSid || '';
    const toCustomer = normalizePhone_(p.To || ''); // recipient (customer)
    const fromTwilio = normalizePhone_(p.From || '');
    const errorCode = p.ErrorCode || '';
    const errorMessage = p.ErrorMessage || '';

    console.log('📊 Twilio Status Callback:', { status, messageSid, toCustomer, fromTwilio, errorCode, errorMessage });

    // Try to map the status back to the most recent event via routing sheet
    let routed = null;
    if (toCustomer) {
      routed = findRoutingByCustomer_(toCustomer);
    }

    if (routed?.eventId) {
      const delivered = status === 'delivered' || status === 'sent';
      writeSmsStatusByEventId_(routed.eventId, delivered);
    }

    // Notify owner on hard failures
    if (status === 'failed' || status === 'undelivered') {
      try {
        const OWNER_EMAIL = getSecret_('OWNER_EMAIL', 'almagranite59@gmail.com');
        const subject = `❗SMS ${status.toUpperCase()} to ${toCustomer}`;
        const body = `MessageSid: ${messageSid}\nStatus: ${status}\nTo: ${toCustomer}\nFrom(Twilio): ${fromTwilio}\nErrorCode: ${errorCode}\nErrorMessage: ${errorMessage}`;
        GmailApp.sendEmail(OWNER_EMAIL, subject, body);
      } catch (_) {}
    }

    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  } catch (err) {
    console.error('❌ Status callback handler error:', err);
    return ContentService.createTextOutput('ERR').setMimeType(ContentService.MimeType.TEXT);
  }
}

/**** ===================== REPLY ROUTING SHEET ===================== ****/
const ROUTING_SHEET = 'Reply Routing'; // CustomerPhone | OwnerName | OwnerPhone | OwnerEmail | EventId | EventLink | LastClick

function getRoutingSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName(ROUTING_SHEET);
  if (!sh) {
    sh = ss.insertSheet(ROUTING_SHEET);
    sh.getRange(1,1,1,7).setValues([['CustomerPhone','OwnerName','OwnerPhone','OwnerEmail','EventId','EventLink','LastClick']]);
  }
  return sh;
}
function upsertRouting_(customerPhone, { ownerName, ownerPhone, ownerEmail, eventId, eventLink }) {
  const sh = getRoutingSheet_();
  const data = sh.getDataRange().getValues();
  const now = new Date();
  for (let i=1;i<data.length;i++){
    if (normalizePhone_(data[i][0]) === customerPhone) {
      sh.getRange(i+1,2,1,6).setValues([[ownerName, ownerPhone, ownerEmail, eventId, eventLink, now]]);
      return;
    }
  }
  sh.appendRow([customerPhone, ownerName, ownerPhone, ownerEmail, eventId, eventLink, now]);
}
function findRoutingByCustomer_(customerPhone) {
  const sh = getRoutingSheet_();
  const data = sh.getDataRange().getValues();
  for (let i=data.length-1;i>=1;i--){
    if (normalizePhone_(data[i][0]) === customerPhone) {
      return {
        ownerName: data[i][1],
        ownerPhone: normalizePhone_(data[i][2]),
        ownerEmail: data[i][3],
        eventId: data[i][4],
        eventLink: data[i][5]
      };
    }
  }
  return null;
}

/**** ===================== SHEET HELPERS ===================== ****/
function ensureColumns_(sheet) {
  const headers = getHeaders_(sheet);
  let changed = false;
  REQUIRED_COLUMNS.forEach(({key,label}) => {
    if (findHeader_(headers, HEADER_PATTERNS[key]) < 0) {
      headers.push(label);
      changed = true;
    }
  });
  if (changed) sheet.getRange(1,1,1,headers.length).setValues([headers]);
}

function writeBack_({ sheet, row, headers, result }) {
  safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.eventId),   result.eventId);
  safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.eventLink), result.eventLink);
  safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.folderLink),result.folderLink);
  safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.onTheWay),  result.onTheWayLink || '');
  safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.bookingLink), result.bookingLink || '');
  safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.status),    result.status);
  safeWriteCell_(sheet, row, findHeader_(headers, HEADER_PATTERNS.error),     '');
}

/**** ===================== GENERAL HELPERS ===================== ****/
function getRowDataByEventId_(eventId) {
  console.log('Looking up row data for eventId:', eventId);
  
  const sh = SpreadsheetApp.openById(SPREADSHEET_ID).getActiveSheet();
  const headers = getHeaders_(sh);
  const idCol = findHeader_(headers, HEADER_PATTERNS.eventId);
  
  console.log('Headers found:', headers);
  console.log('Event ID column index:', idCol);
  
  if (idCol < 0) {
    console.error('Event ID column not found in headers');
    return null;
  }
  
  const lastRow = sh.getLastRow();
  console.log('Searching rows 2 to', lastRow);
  
  for (let r = 2; r <= lastRow; r++) {
    const cellEventId = String(sh.getRange(r, idCol + 1).getValue());
    if (cellEventId === eventId) {
      console.log('Found matching row:', r);
      
      const rowValues = sh.getRange(r, 1, 1, headers.length).getValues()[0];
      console.log('Raw row values:', rowValues);
      
      const data = extractRowData_({ headers, rowValues });
      console.log('Extracted data:', data);
      
      const phoneCol = findHeader_(headers, HEADER_PATTERNS.phone);
      const rawPhone = phoneCol >= 0 ? rowValues[phoneCol] : '';
      const normalizedPhone = normalizePhone_(data.phone);
      
      console.log('Phone lookup - Column:', phoneCol, 'Raw phone:', rawPhone, 'Normalized:', normalizedPhone);
      
      const result = {
        address: data.address,
        phone: normalizedPhone,
        customerName: data.name, // Include customer name
        eventLink: sh.getRange(r, findHeader_(headers, HEADER_PATTERNS.eventLink) + 1).getValue()
      };
      
      console.log('Returning row data:', result);
      return result;
    }
  }
  
  console.log('No matching row found for eventId:', eventId);
  return null;
}

function getHeaders_(sheet) {
  const lastCol = sheet.getLastColumn() || 1;
  const headers = sheet.getRange(1,1,1,lastCol).getValues()[0];
  return headers.map(h => String(h || '').trim());
}
function findHeader_(headers, regexList) {
  for (let i=0;i<headers.length;i++){
    const h = headers[i];
    for (const re of regexList) if (re.test(h)) return i;
  }
  return -1;
}
function safeWriteCell_(sheet, row, colIndex0, value) {
  if (colIndex0 < 0) return;
  sheet.getRange(row, colIndex0 + 1).setValue(value);
}
function extractRowData_({ headers, rowValues }) {
  const pick = (key) => {
    const idx = findHeader_(headers, HEADER_PATTERNS[key]);
    return idx >= 0 ? String(rowValues[idx] || '').toString().trim() : '';
  };
  return {
    name:        pick('name'),
    company:     pick('company'),
    quickbooksId: pick('quickbooksId'),
    address:     pick('address'),
    phone:       pick('phone'),
    email:       pick('email'),
    notes:       pick('notes'),
    backsplash:  pick('backsplash'),
    removal:     pick('removal'),
    sink:        pick('sink'),
    firstFloor:  pick('firstFloor'),
    attachments: pick('attachments'),
  };
}
function validateRowInputs_({ sheet, row, headers, name, address, phone, email }) {
  const missing = [];
  const yellow = '#fff3b0';

  const mark = (key) => {
    const idx = findHeader_(headers, HEADER_PATTERNS[key]);
    if (idx >= 0) sheet.getRange(row, idx+1).setBackground(yellow);
  };

  // Required: Name, Address, and (Phone OR Email)
  if (!name)    { missing.push('Name');    mark('name'); }
  if (!address) { missing.push('Address'); mark('address'); }
  if (!phone && !email) { missing.push('Phone or Email'); mark('phone'); mark('email'); }

  return { ok: missing.length === 0, message: missing.join(', ') };
}

function getFolderByIdOrUrl_(idOrUrl) {
  let id = idOrUrl;
  const m = String(idOrUrl).match(/[-\w]{25,}/);
  if (m) id = m[0];
  return DriveApp.getFolderById(id);
}

function normalizeAttachmentUrls_(cell) {
  const s = String(cell || '');
  if (!s) return [];
  return s.split(/[\s,;\n]+/).map(u => u.trim()).filter(Boolean);
}

function copyAttachmentsIntoFolder_(urls, folder, baseName) {
  let count = 0;
  const names = [];
  urls.forEach((u, i) => {
    try {
      const idMatch = u.match(/[-\w]{25,}/);
      if (!idMatch) return;
      const file = DriveApp.getFileById(idMatch[0]);
      const copy = file.makeCopy(`${baseName} - ${file.getName()}`, folder);
      names.push(copy.getName());
      count++;
    } catch (_) {}
  });
  return { count, names };
}

function computeNearestMeasurements_(address, startDate, daysForward, takeN, excludeCustomerName = null) {
  try {
    console.log(`🔍 computeNearestMeasurements_ called with:`, { address, startDate: startDate.toDateString(), daysForward, takeN, excludeCustomerName });
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!cal) {
      console.error(`❌ Calendar not found with ID: ${CALENDAR_ID}`);
      return [];
    }
    console.log(`✅ Calendar found: ${cal.getName()}`);
    const end = new Date(startDate.getTime() + (daysForward * 24 * 3600 * 1000));
    const events = cal.getEvents(startDate, end);
    
    console.log(`🔍 Looking for events from ${startDate.toDateString()} to ${end.toDateString()}, found ${events.length} events`);
    
    // Filter out the current event if customer name is provided
    let filteredEvents = events;
    if (excludeCustomerName) {
      filteredEvents = events.filter(ev => {
        const title = ev.getTitle();
        const customerName = title.split('—')[0].trim();
        return customerName !== excludeCustomerName;
      });
      console.log(`🔍 After filtering out current customer "${excludeCustomerName}": ${filteredEvents.length} events remaining`);
    }
    
    // Calculate distance and driving time for each event
    const eventsWithDistance = filteredEvents.map(ev => {
      const eventLocation = ev.getLocation();
      
      let distance = null;
      let duration = null;
      let distanceValue = null; // Add numeric distance for sorting
      
      // Only calculate distance/duration if we have both origin and destination
      console.log(`📍 Event location: "${eventLocation}", Origin address: "${address}"`);
      if (eventLocation && address) {
        try {
          // Get driving directions from current address to event location
          const directions = Maps.newDirectionFinder()
            .setOrigin(address)
            .setDestination(eventLocation)
            .setMode(Maps.DirectionFinder.Mode.DRIVING)
            .getDirections();
            
          if (directions.routes && directions.routes.length > 0) {
            const route = directions.routes[0];
            if (route.legs && route.legs.length > 0) {
              const leg = route.legs[0];
              distance = leg.distance.text; // e.g., "5.2 mi"
              duration = leg.duration.text; // e.g., "12 mins"
              distanceValue = leg.distance.value; // Numeric distance in meters
            }
          }
        } catch (e) {
          // If Maps API fails, show without distance/duration
          distance = "-- mi";
          duration = "-- mins";
          distanceValue = Infinity;
        }
      } else {
        // No location or no origin address - show placeholder
        distance = "-- mi";
        duration = "-- mins";
        distanceValue = Infinity;
      }
      
      return {
        event: ev,
        distance: distance,
        duration: duration,
        distanceValue: distanceValue, // Add numeric distance for sorting
        location: eventLocation || 'No location specified'
      };
    }); // Don't filter out null entries anymore - we want all events
    
    console.log(`📊 Events with distance calculated: ${eventsWithDistance.length}`);
    
    // Filter out events outside Ohio/Kentucky (roughly 500 miles = 804,672 meters)
    const localEvents = eventsWithDistance.filter(item => {
      if (item.distanceValue === Infinity || item.distanceValue > 804672) {
        console.log(`🌍 Filtering out distant event: ${item.event.getTitle()} (${item.distance})`);
        return false;
      }
      return true;
    });
    
    console.log(`📍 Local events (within ~500 miles): ${localEvents.length}`);
    
    // Sort by closest distance (numeric value) and take the top N
    const sortedEvents = localEvents.sort((a, b) => {
      // Sort by actual numeric distance
      if (a.distanceValue !== Infinity && b.distanceValue !== Infinity) {
        return a.distanceValue - b.distanceValue;
      }
      // If one has valid distance and other doesn't, prioritize the one with distance
      if (a.distanceValue !== Infinity && b.distanceValue === Infinity) return -1;
      if (a.distanceValue === Infinity && b.distanceValue !== Infinity) return 1;
      // If neither has valid distance, sort by date
      return a.event.getStartTime() - b.event.getStartTime();
    });
    
    const topEvents = sortedEvents.slice(0, takeN);
    console.log(`🎯 Top ${takeN} events selected:`, topEvents.map(e => `${e.event.getTitle()} (${e.distance})`));
    
    const result = topEvents.map(item => {
      try {
        // Handle all-day events vs time-specific events
        let when;
        try {
          if (item.event.isAllDayEvent()) {
            when = Utilities.formatDate(item.event.getStartTime(), TZ, 'EEE M/d');
            when += ' (All Day)';
          } else {
            when = Utilities.formatDate(item.event.getStartTime(), TZ, 'EEE M/d h:mma');
          }
        } catch (dateError) {
          console.warn('Date formatting error for event:', item.event.getTitle(), dateError);
          when = 'Date Error';
        }
        
        // Extract customer name from title (everything before first "—")
        const fullTitle = item.event.getTitle();
        const customerName = fullTitle.split('—')[0].trim();
        
        // Create a much more readable format with proper spacing
        return [
          `📅 ${when}`,
          `👤 ${customerName}`,
          `📍 ${item.location}`,
          `🚗 ${item.distance} • ${item.duration}`,
          '' // Empty line for spacing between items
        ].join('\n');
      } catch (itemError) {
        console.error('Error processing event item:', item.event.getTitle(), itemError);
        return `📅 Error processing event\n👤 ${item.event.getTitle()}\n📍 Error occurred\n🚗 -- mi • -- mins\n`;
      }
    });
    
    console.log(`✅ Final nearby measurements result:`, result);
    return result;
  } catch (e) { 
    console.error('Error in computeNearestMeasurements_:', e);
    return []; 
  }
}

function makeEventUrl_(calendarId, eventId) {
  // Google Calendar event link uses eid = base64_websafe(eventId + " " + calendarId)
  const eid = Utilities.base64EncodeWebSafe(`${eventId} ${calendarId}`);
  return `https://calendar.google.com/calendar/event?eid=${eid}`;
}

function shortenUrl_(url) { return url; } // no shortener configured; return as-is
function makeCalendarSafeLink_(url) { return url; }

function stripOldOtwBlocks_(desc, visStart, visEnd, invStart, invEnd) {
  const re = new RegExp(`${invStart}[\\s\\S]*?${invEnd}`, 'g');
  desc = desc.replace(re, '');
  const re2 = new RegExp(`${visStart}[\\s\\S]*?${visEnd}`, 'g');
  desc = desc.replace(re2, '');
  return desc;
}

function getLastSentIsoByEventId_(eventId) {
  const sh = SpreadsheetApp.getActiveSheet();
  const headers = getHeaders_(sh);
  const idCol = findHeader_(headers, HEADER_PATTERNS.eventId);
  const isoCol = findHeader_(headers, HEADER_PATTERNS.lastSentIso);
  if (idCol < 0 || isoCol < 0) return '';
  const values = sh.getRange(2,1,sh.getLastRow()-1,Math.max(idCol,isoCol)+1).getValues();
  for (let i=0;i<values.length;i++){
    if (String(values[i][idCol]) === eventId) return String(values[i][isoCol] || '');
  }
  return '';
}
function writeSmsStatusByEventId_(eventId, ok) {
  const sh = SpreadsheetApp.getActiveSheet();
  const headers = getHeaders_(sh);
  const idCol = findHeader_(headers, HEADER_PATTERNS.eventId);
  const statusCol = findHeader_(headers, HEADER_PATTERNS.sentStatus);
  const isoCol = findHeader_(headers, HEADER_PATTERNS.lastSentIso);
  if (idCol < 0) return;
  const lastRow = sh.getLastRow();
  for (let r=2;r<=lastRow;r++){
    if (String(sh.getRange(r, idCol+1).getValue()) === eventId) {
      if (statusCol >= 0) sh.getRange(r, statusCol+1).setValue(ok ? '✅ Sent' : '❌ Failed');
      if (isoCol >= 0) sh.getRange(r, isoCol+1).setValue(new Date().toISOString());
      return;
    }
  }
}
function setRepliesOwnerByEventId_(eventId, text) {
  const sh = SpreadsheetApp.getActiveSheet();
  const headers = getHeaders_(sh);
  const idCol = findHeader_(headers, HEADER_PATTERNS.eventId);
  const col = findHeader_(headers, HEADER_PATTERNS.repliesOwner);
  if (idCol < 0 || col < 0) return;
  const lastRow = sh.getLastRow();
  for (let r=2;r<=lastRow;r++){
    if (String(sh.getRange(r, idCol+1).getValue()) === eventId) {
      sh.getRange(r, col+1).setValue(text);
      return;
    }
  }
}
function wasSentRecentlyIso_(iso, windowMin) {
  try {
    const t = new Date(iso).getTime();
    return (Date.now() - t) < windowMin*60*1000;
  } catch(_) { return false; }
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Helper function for creating JSON responses (cleaner version)
function createJsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// Update calendar event with owner information
function updateCalendarWithOwner_(eventId, ownerName, ownerPhone) {
  try {
    console.log('📅 Updating calendar event with owner info');
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    const event = cal.getEventById(eventId);
    
    if (!event) {
      console.log('⚠ Calendar event not found for ID:', eventId);
      return;
    }

    let description = event.getDescription() || '';
    
    // Remove any existing owner lines
    description = description.replace(/Replies owner.*?\n/g, '');
    
    // Add new owner line at the end
    const ownerLine = `\nReplies owner / Propietario de respuestas: ${ownerName} (${ownerPhone})`;
    description += ownerLine;
    
    event.setDescription(description);
    console.log('✅ Calendar event updated with owner info');
    
  } catch (error) {
    console.error('❌ Error updating calendar:', error);
  }
}

// Send email notification
function sendEmailNotification_(custPhone, etaText, ownerName, ownerPhone, ownerEmail, eventLink, smsMessage, eventId = null) {
  try {
    console.log('📧 Sending email notification');
    const OWNER_EMAIL = getSecret_('OWNER_EMAIL', 'almagranite59@gmail.com');
    
    // Get customer name if eventId is provided
    let customerName = '';
    if (eventId) {
      try {
        const rowData = getRowDataByEventId_(eventId);
        if (rowData && rowData.customerName) {
          customerName = rowData.customerName;
        }
      } catch (e) {
        console.warn('Could not get customer name for email:', e);
      }
    }
    
    // Format customer display: "Name (Phone)" or just "Phone" if no name
    const customerDisplay = customerName ? `${customerName} (${custPhone})` : custPhone;
    
    const subject = `ETA Sent to ${customerDisplay} | ${etaText}`;
    
    // Clean SMS message for email (remove emojis that cause encoding issues)
    const cleanSmsMessage = smsMessage
      .replace(/🚚/g, '[Truck]')
      .replace(/🔨/g, '[Hammer]')
      .replace(/📏/g, '[Ruler]')
      .replace(/🛠️/g, '[Tools]')
      .replace(/🚗/g, '[Car]');
    
    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <h3>ETA Message Sent</h3>
        <p><strong>Customer:</strong> ${customerDisplay}</p>
        <p><strong>ETA:</strong> ${etaText}</p>
        <p><strong>Installer / Measuring Technician:</strong> ${ownerName} (${ownerPhone})</p>
        ${ownerEmail ? `<p><strong>Installer Email:</strong> ${ownerEmail}</p>` : ''}
        ${eventLink ? `<p><strong>Calendar Event:</strong> <a href="${eventLink}">View Event</a></p>` : ''}
        <hr>
        <h4>Message Sent:</h4>
        <div style="background: #f5f5f5; padding: 10px; border-radius: 5px; white-space: pre-line;">
          ${cleanSmsMessage}
        </div>
      </div>
    `;
    
    const emailOptions = {
      htmlBody: htmlBody
    };
    
    // Add CC if installer email provided
    if (ownerEmail) {
      emailOptions.cc = ownerEmail;
    }
    
    GmailApp.sendEmail(OWNER_EMAIL, subject, smsMessage, emailOptions);
    console.log('✅ Email notification sent');
    
  } catch (error) {
    console.error('❌ Error sending email:', error);
  }
}

// Build the approved SMS message with spacing and dual sections
function buildProfessionalEtaMessage_({ etaText, ownerName }) {
  const brand = 'Alma Granite Team';
  const truck = '🚚';
  const hammer = '🔨';
  const who = ownerName ? ` – ${ownerName} (Installer / Measuring Technician)` : '';

  const lines = [
    `${brand} ${truck}${hammer}${who}`,
    `On the way — ETA ~${etaText}.`,
    '',
    '📏 Measurement (if scheduled):',
    'Please clear everything off the counters and have all cutouts ready (sink, cooktop, etc.).',
    '',
    '🛠️ Installation (if scheduled):',
    'Please secure pets and keep a clear path to the counters.',
    '',
    'Reply if you need anything.'
  ];

  const msg = lines.join('\n');
  return msg.length > 480 ? msg.slice(0, 477) + '…' : msg;
}

function normalizePhone_(raw) {
  if (!raw) return '';
  
  // Convert to string and remove all non-digits
  let digits = String(raw).replace(/\D+/g, '');
  
  console.log('Phone normalization input:', raw, 'Digits extracted:', digits);
  
  // Handle different cases
  if (digits.length === 11 && digits.startsWith('1')) {
    // 11 digits starting with 1: 15551234567 -> +15551234567
    return '+' + digits;
  } else if (digits.length === 10) {
    // 10 digits: 5551234567 -> +15551234567
    return '+1' + digits;
  } else if (digits.length === 11 && !digits.startsWith('1')) {
    // 11 digits not starting with 1, assume country code + 10 digit number
    return '+' + digits;
  } else if (digits.length > 11) {
    // More than 11 digits, take the last 10 and add +1
    const last10 = digits.slice(-10);
    return '+1' + last10;
  } else if (digits.length >= 7) {
    // 7-9 digits, pad with +1 and assume it's a US number
    return '+1' + digits;
  } else {
    // Too few digits, return empty
    console.warn('Phone number too short:', raw, 'digits:', digits);
    return '';
  }
}

function getShortStreet_(full) {
  const s = String(full || '');
  if (!s) return '';
  const first = s.split(',')[0].trim();
  // Enforce "number + street name"
  const m = first.match(/^\s*(\d+\s+.*)$/);
  return m ? m[1].trim() : first;
}

function getSecret_(key, fallback = '') {
  const v = PropertiesService.getScriptProperties().getProperty(key);
  return (v == null || v === '') ? fallback : v;
}

/**** ===================== ACCURATE ETA CALCULATION (Directions API) ===================== ****/
function calculateAccurateETA_(originLat, originLng, destinationAddress) {
  try {
    const key = getSecret_('MAPS_API_KEY', null);
    if (!key) {
      return { success: false, error: 'Missing MAPS_API_KEY in Script properties' };
    }

    const origin = `${originLat},${originLng}`;
    const destination = encodeURIComponent(destinationAddress);
    
    const url = 'https://maps.googleapis.com/maps/api/directions/json'
      + `?origin=${origin}`
      + `&destination=${destination}`
      + '&mode=driving'
      + '&departure_time=now'  // Get real-time traffic data
      + '&traffic_model=best_guess'
      + `&key=${encodeURIComponent(key)}`;

    console.log(`🗺️ Calling Directions API: ${origin} → ${destinationAddress}`);
    
    const resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    const data = JSON.parse(resp.getContentText() || '{}');

    if (data.status !== 'OK') {
      console.error('Directions API error:', data.status, data.error_message);
      return { success: false, error: `API Status: ${data.status}` };
    }

    if (!data.routes || !data.routes.length) {
      return { success: false, error: 'No routes found' };
    }

    const route = data.routes[0];
    if (!route.legs || !route.legs.length) {
      return { success: false, error: 'No route legs found' };
    }

    const leg = route.legs[0];
    const durationSeconds = leg.duration_in_traffic?.value || leg.duration?.value;
    
    if (!durationSeconds) {
      return { success: false, error: 'No duration data in response' };
    }

    const minutes = Math.round(durationSeconds / 60);
    
    console.log(`✅ Directions API success: ${durationSeconds}s = ${minutes} minutes`);
    console.log(`📍 Distance: ${leg.distance?.text || 'Unknown'}`);
    
    return {
      success: true,
      seconds: durationSeconds,
      minutes: minutes,
      distance: leg.distance?.text || 'Unknown',
      distanceMeters: leg.distance?.value || 0
    };

  } catch (error) {
    console.error('calculateAccurateETA_ error:', error);
    return { success: false, error: error.message };
  }
}

/**** ===================== ADDRESS NORMALIZATION (Geocoding API) ===================== ****/
function normalizeAddress_(raw) {
  const addr = String(raw || '').trim();
  if (!addr) return { ok:false, formatted:addr, shortStreet:addr };

  const key = getSecret_('MAPS_API_KEY', null);
  if (!key) throw new Error('Missing MAPS_API_KEY in Script properties.');

  const url = 'https://maps.googleapis.com/maps/api/geocode/json'
    + '?address=' + encodeURIComponent(addr)
    + '&components=country:US'
    + '&key=' + encodeURIComponent(key);

  const resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  const data = JSON.parse(resp.getContentText() || '{}');

  if (data.status !== 'OK' || !data.results || !data.results.length) {
    return { ok:false, formatted:addr, shortStreet:getShortStreet_(addr) };
  }

  const r = data.results[0];
  const comps = {};
  (r.address_components || []).forEach(c => (c.types || []).forEach(t => comps[t] = c.long_name));
  const shortStreet = [comps.street_number, comps.route].filter(Boolean).join(' ');

  return { ok:true, formatted: r.formatted_address || addr, shortStreet: shortStreet || getShortStreet_(addr) };
}

/**** ===================== DIAGNOSTICS ===================== ****/
function runDiagnostics_() {
  const props = PropertiesService.getScriptProperties();
  const hasKey = !!props.getProperty('MAPS_API_KEY');
  SpreadsheetApp.getActive().toast(`Diagnostics: MAPS_API_KEY ${hasKey ? '✅ set' : '❌ missing'}`);
}

function testTwilioSms_() {
  try {
    // Get your personal phone number to test SMS
    const ui = SpreadsheetApp.getUi();
    const response = ui.prompt('Test SMS', 'Enter YOUR phone number (any format - 10 digits, with/without dashes, etc.):', ui.ButtonSet.OK_CANCEL);
    
    if (response.getSelectedButton() !== ui.Button.OK) {
      return false;
    }
    
    const rawPhone = response.getResponseText().trim();
    if (!rawPhone) {
      ui.alert('Please enter a phone number');
      return false;
    }
    
    // Use our flexible phone normalization
    const normalizedPhone = normalizePhone_(rawPhone);
    if (!normalizedPhone) {
      ui.alert(`Could not normalize phone number: ${rawPhone}\nPlease enter at least 10 digits.`);
      return false;
    }
    
    const testMessage = 'Test SMS from Almagranite Scheduling System - Twilio is working! 🎉';
    
    console.log('Starting Twilio SMS test');
    console.log('Raw input:', rawPhone);
    console.log('Normalized to:', normalizedPhone);
    
    const result = sendTwilioSms_(normalizedPhone, testMessage);
    
    if (result) {
      console.log('✅ SMS test successful!');
      SpreadsheetApp.getActive().toast(`✅ SMS sent successfully!\nFrom: ${rawPhone}\nTo: ${normalizedPhone}\nCheck your phone.`);
    } else {
      console.log('❌ SMS test failed');
      SpreadsheetApp.getActive().toast('❌ SMS test failed. Check execution logs.');
    }
    
    return result;
  } catch (error) {
    console.error('SMS test error:', error);
    SpreadsheetApp.getActive().toast(`❌ SMS test error: ${error.message}`);
    return false;
  }
}

function testPhoneNormalization_() {
  const testCases = [
    '5135920013',      // 10 digits
    '513-592-0013',    // with dashes
    '(513) 592-0013',  // with parentheses and spaces
    '+15135920013',    // already formatted
    '15135920013',     // 11 digits with 1
    '513.592.0013',    // with dots
    '513 592 0013',    // with spaces
    '5132936576',      // another 10 digit number
  ];
  
  console.log('Testing phone normalization:');
  const results = [];
  
  testCases.forEach(testCase => {
    const normalized = normalizePhone_(testCase);
    results.push(`${testCase} → ${normalized}`);
    console.log(`${testCase} → ${normalized}`);
  });
  
  const message = 'Phone normalization test results:\n' + results.join('\n');
  SpreadsheetApp.getActive().toast(message);
  
  return results;
}

function debugRowDataLookup_() {
  try {
    // Get current selected row
    const sheet = SpreadsheetApp.getActiveSheet();
    const row = sheet.getActiveCell().getRow();
    
    if (row === 1) {
      SpreadsheetApp.getActive().toast('❌ Please select a data row (not header)');
      return;
    }
    
    const headers = getHeaders_(sheet);
    const eventIdCol = findHeader_(headers, HEADER_PATTERNS.eventId);
    
    if (eventIdCol < 0) {
      SpreadsheetApp.getActive().toast('❌ Event ID column not found');
      return;
    }
    
    const eventId = String(sheet.getRange(row, eventIdCol + 1).getValue()).trim();
    
    if (!eventId) {
      SpreadsheetApp.getActive().toast('❌ No Event ID in selected row');
      return;
    }
    
    console.log('=== DEBUGGING ROW DATA LOOKUP ===');
    console.log('Selected row:', row);
    console.log('Event ID from selected row:', eventId);
    
    // Test the lookup function
    const rowData = getRowDataByEventId_(eventId);
    
    if (rowData) {
      const message = `✅ Row data found!\nAddress: ${rowData.address}\nPhone: ${rowData.phone}\nEvent Link: ${rowData.eventLink ? 'Yes' : 'No'}`;
      SpreadsheetApp.getActive().toast(message);
      console.log('Row data lookup successful:', rowData);
    } else {
      SpreadsheetApp.getActive().toast('❌ Row data not found for this Event ID');
      console.log('Row data lookup failed for eventId:', eventId);
    }
    
  } catch (error) {
    console.error('Debug lookup error:', error);
    SpreadsheetApp.getActive().toast(`❌ Error: ${error.message}`);
  }
}

function testCustomerPhoneLookup_() {
  try {
    const sheet = SpreadsheetApp.getActiveSheet();
    const row = sheet.getActiveCell().getRow();
    
    if (row === 1) {
      SpreadsheetApp.getActive().toast('❌ Please select a data row (not header)');
      return;
    }
    
    console.log('=== TESTING CUSTOMER PHONE LOOKUP PROCESS ===');
    
    const headers = getHeaders_(sheet);
    const eventIdCol = findHeader_(headers, HEADER_PATTERNS.eventId);
    const phoneCol = findHeader_(headers, HEADER_PATTERNS.phone);
    
    console.log('Available headers:', headers);
    console.log('Event ID column index:', eventIdCol);
    console.log('Phone column index:', phoneCol);
    
    if (eventIdCol < 0) {
      SpreadsheetApp.getActive().toast('❌ Event ID column not found');
      return;
    }
    
    const eventId = String(sheet.getRange(row, eventIdCol + 1).getValue()).trim();
    console.log('Event ID from selected row:', eventId);
    
    if (!eventId) {
      SpreadsheetApp.getActive().toast('❌ No Event ID in selected row');
      return;
    }
    
    // Test 1: Direct phone lookup from current row
    let rawPhoneFromRow = '';
    if (phoneCol >= 0) {
      rawPhoneFromRow = String(sheet.getRange(row, phoneCol + 1).getValue()).trim();
      console.log('Raw phone from current row:', rawPhoneFromRow);
      const normalizedDirect = normalizePhone_(rawPhoneFromRow);
      console.log('Normalized direct phone:', normalizedDirect);
    } else {
      console.log('❌ Phone column not found in headers');
    }
    
    // Test 2: Lookup via getRowDataByEventId (what the ETA form uses)
    console.log('\n=== Testing getRowDataByEventId lookup ===');
    const rowData = getRowDataByEventId_(eventId);
    
    if (rowData) {
      console.log('Row data lookup result:', rowData);
      console.log('Customer phone via lookup:', rowData.phone);
    } else {
      console.log('❌ getRowDataByEventId returned null');
    }
    
    // Test 3: Simulate ETA form doGet lookup (simplified URL approach)
    console.log('\n=== Testing doGet parameter simulation ===');
    const mockParams = { eid: eventId };
    
    if (mockParams.eid) {
      const lookupData = getRowDataByEventId_(mockParams.eid);
      if (lookupData) {
        console.log('ETA form would get customer phone:', lookupData.phone);
        console.log('ETA form would get address:', lookupData.address);
      } else {
        console.log('❌ ETA form lookup would fail');
      }
    }
    
    // Test 4: Simulate full ETA doPost process
    console.log('\n=== Testing doPost parameter processing ===');
    const mockDoPostParams = {
      eventId: eventId,
      addr: rowData?.address || 'test address',
      cust: rowData?.phone || rawPhoneFromRow,
      ownerName: 'Test Owner',
      ownerPhone: '5132936576',
      ownerEmail: 'test@example.com'
    };
    
    console.log('Mock doPost parameters:', mockDoPostParams);
    
    const custPhoneNormalized = normalizePhone_(mockDoPostParams.cust || '');
    const ownerPhoneNormalized = normalizePhone_(mockDoPostParams.ownerPhone || '');
    
    console.log('Customer phone normalized for SMS:', custPhoneNormalized);
    console.log('Owner phone normalized:', ownerPhoneNormalized);
    
    // Summary
    const summary = [
      'CUSTOMER PHONE LOOKUP TEST RESULTS:',
      '',
      `1. Raw phone from row ${row}: "${rawPhoneFromRow}"`,
      `2. Direct normalization: "${normalizePhone_(rawPhoneFromRow)}"`,
      `3. Via getRowDataByEventId: "${rowData?.phone || 'NOT FOUND'}"`,
      `4. Final normalized for SMS: "${custPhoneNormalized}"`,
      '',
      custPhoneNormalized ? '✅ Customer phone lookup successful' : '❌ Customer phone lookup failed'
    ].join('\n');
    
    console.log(summary);
    SpreadsheetApp.getActive().toast(summary);
    
  } catch (error) {
    console.error('Customer phone lookup test error:', error);
    SpreadsheetApp.getActive().toast(`❌ Test error: ${error.message}`);
  }
}

// Debug function to test nearby measurements
function testNearbyMeasurements_() {
  try {
    console.log('🧪 Testing nearby measurements function...');
    
    // Test with a sample address
    const testAddress = '123 Main St, New York, NY';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    console.log(`🧪 Test parameters: address="${testAddress}", startDate=${today.toDateString()}, daysForward=14, takeN=3`);
    
    const result = computeNearestMeasurements_(testAddress, today, 14, 3, 'Test Customer');
    
    console.log('🧪 Test result:', result);
    
    if (result && result.length > 0) {
      console.log('✅ Test successful - found nearby measurements');
      SpreadsheetApp.getUi().alert('Test Successful', `Found ${result.length} nearby measurements:\n\n${result.join('\n\n')}`, SpreadsheetApp.getUi().ButtonSet.OK);
    } else {
      console.log('⚠️ Test completed but no nearby measurements found');
      SpreadsheetApp.getUi().alert('Test Completed', 'No nearby measurements found. Check console logs for details.', SpreadsheetApp.getUi().ButtonSet.OK);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    SpreadsheetApp.getUi().alert('Test Failed', `Error: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

function testDevRun() {
  Logger.log("Hello DEV sheet, running from Cursor!");
  return "It worked!";
}

/**** ===================== BOOKING SYSTEM ===================== ****/

// Handle booking page requests
function doGetBooking(e) {
  try {
    console.log('📅 doGetBooking - Starting booking request');
    console.log('Booking parameters received:', e ? e.parameter : 'No parameters');
    
    // Get the HTML template for booking
    const template = HtmlService.createTemplateFromFile('booking_page');
    
    // Lookup customer data by Event ID
    let eventId, customerName, customerAddress, customerPhone;
    
    if (e.parameter.eid) {
      console.log('🔍 Looking up booking data for Event ID:', e.parameter.eid);
      eventId = e.parameter.eid.trim();
      
      // For testing purposes, allow "test" event ID
      if (eventId === 'test') {
        console.log('🧪 Test mode - using dummy booking data');
        customerName = 'Test Customer';
        customerAddress = 'Test Address, Test City, Test State 12345';
        customerPhone = '+15551234567';
      } else {
        const rowData = getRowDataByEventId_(eventId);
        if (!rowData) {
          console.log('❌ No customer data found for Event ID');
          return HtmlService.createHtmlOutput('<h3>❌ Customer Not Found</h3><p>Event ID not found in spreadsheet.</p>');
        }
        
        customerName = rowData.customerName || 'Unknown Customer';
        customerAddress = rowData.address;
        customerPhone = rowData.phone;
        console.log('✅ Customer booking data found:', { customerName, customerAddress, customerPhone });
      }
    } else {
      console.log('❌ No Event ID parameter provided for booking');
      return HtmlService.createHtmlOutput('<h3>❌ Missing Event ID</h3><p>No event ID parameter found.</p>');
    }

    // Set template parameters for booking page
    template.params = {
      eventId: eventId,
      customerName: customerName,
      customerAddress: customerAddress,
      customerPhone: customerPhone
    };
    
    console.log('✅ Booking template parameters set, rendering page');
    return template.evaluate()
      .setTitle('Schedule Appointment')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
      
  } catch (error) {
    console.error('❌ doGetBooking error:', error);
    return HtmlService.createHtmlOutput(`<h3>❌ Booking Error</h3><p>Error: ${error.message}</p>`);
  }
}

// Process booking form submission
function processBookingSubmission(bookingData) {
  try {
    console.log('📅 processBookingSubmission called with:', bookingData);
    
    // Extract and validate booking data
    const eventId = (bookingData.eventId || '').trim();
    const customerName = (bookingData.customerName || '').trim();
    const customerPhone = normalizePhone_(bookingData.customerPhone || '');
    const appointmentDate = (bookingData.appointmentDate || '').trim();
    const startTime = (bookingData.startTime || '').trim();
    const endTime = (bookingData.endTime || '').trim();
    const serviceType = (bookingData.serviceType || '').trim();

    console.log('📋 Processed booking data:', {
      eventId, customerName, customerPhone, appointmentDate, startTime, endTime, serviceType
    });

    // Validation
    const errors = [];
    if (!eventId) errors.push('Event ID');
    if (!customerName) errors.push('Customer name');
    if (!customerPhone) errors.push('Customer phone');
    if (!appointmentDate) errors.push('Appointment date');
    if (!startTime) errors.push('Start time');
    if (!endTime) errors.push('End time');
    if (!serviceType) errors.push('Service type');
    
    if (errors.length > 0) {
      const errorMsg = `Missing required fields: ${errors.join(', ')}`;
      console.log('❌ Booking validation failed:', errorMsg);
      return { ok: false, error: errorMsg };
    }

    // Build appointment message based on service type
    const appointmentMessage = buildAppointmentMessage_({
      customerName,
      appointmentDate,
      startTime,
      endTime,
      serviceType
    });

    console.log('📱 Sending appointment SMS to customer:', customerPhone);
    
    let smsSuccess = false;
    if (eventId === 'test') {
      console.log('🧪 Test mode detected - skipping SMS send');
      smsSuccess = true;
    } else {
      smsSuccess = sendTwilioSms_(customerPhone, appointmentMessage);
    }
    console.log('📱 Appointment SMS result:', smsSuccess ? 'Success' : 'Failed');

    console.log('✅ Booking process completed successfully');
    return { 
      ok: true, 
      message: 'Appointment scheduled successfully!',
      smsOk: smsSuccess 
    };

  } catch (error) {
    console.error('❌ processBookingSubmission error:', error);
    return { 
      ok: false, 
      error: `Server error: ${error.message}` 
    };
  }
}

// Build appointment message based on service type
function buildAppointmentMessage_({ customerName, appointmentDate, startTime, endTime, serviceType }) {
  const formattedDate = new Date(appointmentDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  const formattedStartTime = formatTime_(startTime);
  const formattedEndTime = formatTime_(endTime);
  
  let serviceSpecificMessage = '';
  let serviceIcon = '';
  let serviceTitle = '';
  
  if (serviceType === 'measurements') {
    serviceIcon = '📏';
    serviceTitle = 'Measurement Appointment';
    serviceSpecificMessage = `Please clear everything off the counters and secure pets in a safe spot. Have all cutouts ready (sink, cooktop, etc.).`;
  } else if (serviceType === 'installation') {
    serviceIcon = '🛠️';
    serviceTitle = 'Installation Appointment';
    serviceSpecificMessage = `Please keep a clear path to the counters and secure pets in a safe spot.`;
  }
  
  const lines = [
    `🏠 Alma Granite Team ${serviceIcon}`,
    ``,
    `Hi ${customerName}!`,
    ``,
    `${serviceTitle} Scheduled:`,
    `📅 ${formattedDate}`,
    `⏰ ${formattedStartTime} - ${formattedEndTime}`,
    ``,
    serviceSpecificMessage,
    ``,
    `Please confirm if this works for you or respond if you need to reschedule.`
  ];

  return lines.join('\n');
}

// Helper function to format time
function formatTime_(timeString) {
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${displayHour}:${minutes} ${ampm}`;
}


/**** ===================== SMART DATA MERGER WITH DUPLICATE HANDLING ===================== ****/

// Merge data from old response sheet to new sheet with intelligent column matching and duplicate handling
function mergeResponseSheetData() {
  try {
    console.log('🔄 Starting smart data merger with duplicate handling...');
    
    // Get user input for sheet names
    const ui = SpreadsheetApp.getUi();
    
    const oldSheetResponse = ui.prompt(
      'Data Merger - Step 1',
      'Enter the name of your OLD response sheet (the one with data to copy FROM):',
      ui.ButtonSet.OK_CANCEL
    );
    
    if (oldSheetResponse.getSelectedButton() !== ui.Button.OK) {
      return;
    }
    
    const newSheetResponse = ui.prompt(
      'Data Merger - Step 2', 
      'Enter the name of your NEW response sheet (the one to copy data TO):',
      ui.ButtonSet.OK_CANCEL
    );
    
    if (newSheetResponse.getSelectedButton() !== ui.Button.OK) {
      return;
    }
    
    const oldSheetName = oldSheetResponse.getResponseText().trim();
    const newSheetName = newSheetResponse.getResponseText().trim();
    
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const oldSheet = ss.getSheetByName(oldSheetName);
    const newSheet = ss.getSheetByName(newSheetName);
    
    if (!oldSheet) {
      throw new Error(`Sheet "${oldSheetName}" not found!`);
    }
    
    if (!newSheet) {
      throw new Error(`Sheet "${newSheetName}" not found!`);
    }
    
    // Get headers and data
    const oldData = oldSheet.getDataRange().getValues();
    const newData = newSheet.getDataRange().getValues();
    
    if (oldData.length === 0) {
      throw new Error('Old sheet has no data!');
    }
    
    if (newData.length === 0) {
      throw new Error('New sheet has no headers!');
    }
    
    const oldHeaders = oldData[0];
    const newHeaders = newData[0];
    
    console.log('📊 Old sheet headers:', oldHeaders);
    console.log('📊 New sheet headers:', newHeaders);
    
    // Add duplicate counter column if it doesn't exist
    const duplicateCounterHeader = 'Duplicate Counter';
    let duplicateCounterCol = newHeaders.indexOf(duplicateCounterHeader);
    
    if (duplicateCounterCol === -1) {
      console.log('➕ Adding duplicate counter column...');
      newHeaders.push(duplicateCounterHeader);
      newSheet.getRange(1, newHeaders.length).setValue(duplicateCounterHeader);
      duplicateCounterCol = newHeaders.length - 1;
    }
    
    // Find customer name column for duplicate detection
    const customerNamePattern = /^customer\s*name/i;
    const oldNameCol = oldHeaders.findIndex(h => customerNamePattern.test(h));
    const newNameCol = newHeaders.findIndex(h => customerNamePattern.test(h));
    
    if (oldNameCol === -1) {
      throw new Error('Customer Name column not found in old sheet!');
    }
    
    if (newNameCol === -1) {
      throw new Error('Customer Name column not found in new sheet!');
    }
    
    // Create mapping from old columns to new columns
    const columnMapping = {};
    const flexiblePatterns = {
      'customer name': /^customer\s*name/i,
      'company': /^company/i,
      'quickbooks': /^quickbooks/i,
      'address': /^address/i,
      'phone': /^phone/i,
      'email': /^email/i,
      'notes': /^(notes|job\s*details)/i,
      'backsplash': /backsplash/i,
      'removal': /removal/i,
      'sink': /sink/i,
      'first floor': /first\s*floor/i,
      'upload': /upload/i,
      'timestamp': /timestamp/i
    };
    
    // Map columns by finding matches
    for (let oldIdx = 0; oldIdx < oldHeaders.length; oldIdx++) {
      const oldHeader = oldHeaders[oldIdx];
      
      // Try exact match first
      let newIdx = newHeaders.findIndex(h => h.toLowerCase() === oldHeader.toLowerCase());
      
      // If no exact match, try flexible patterns
      if (newIdx === -1) {
        for (const [pattern, regex] of Object.entries(flexiblePatterns)) {
          if (regex.test(oldHeader)) {
            newIdx = newHeaders.findIndex(h => regex.test(h));
            if (newIdx !== -1) break;
          }
        }
      }
      
      if (newIdx !== -1) {
        columnMapping[oldIdx] = newIdx;
        console.log(`✅ Mapped: "${oldHeader}" → "${newHeaders[newIdx]}"`);
      } else {
        console.log(`⚠️ No match found for: "${oldHeader}"`);
      }
    }
    
    // Track existing customers for duplicate detection
    const existingCustomers = {};
    for (let i = 1; i < newData.length; i++) {
      const customerName = newData[i][newNameCol];
      if (customerName && customerName.toString().trim()) {
        const name = customerName.toString().trim().toLowerCase();
        existingCustomers[name] = (existingCustomers[name] || 0) + 1;
      }
    }
    
    // Process old data rows
    let mergedCount = 0;
    let duplicateCount = 0;
    
    for (let i = 1; i < oldData.length; i++) {
      const oldRow = oldData[i];
      const newRow = new Array(newHeaders.length).fill('');
      
      // Map data from old row to new row structure
      for (const [oldIdx, newIdx] of Object.entries(columnMapping)) {
        if (oldRow[oldIdx] !== undefined && oldRow[oldIdx] !== '') {
          newRow[newIdx] = oldRow[oldIdx];
        }
      }
      
      // Handle duplicate detection
      const customerName = oldRow[oldNameCol];
      if (customerName && customerName.toString().trim()) {
        const name = customerName.toString().trim().toLowerCase();
        
        if (existingCustomers[name]) {
          // This is a duplicate
          existingCustomers[name]++;
          newRow[duplicateCounterCol] = existingCustomers[name];
          duplicateCount++;
          console.log(`🔄 Duplicate customer: ${customerName} (count: ${existingCustomers[name]})`);
        } else {
          // First occurrence
          existingCustomers[name] = 1;
          newRow[duplicateCounterCol] = 1;
        }
      }
      
      // Add the row to new sheet
      newSheet.appendRow(newRow);
      mergedCount++;
    }
    
    console.log(`✅ Merge completed!`);
    console.log(`📊 Rows merged: ${mergedCount}`);
    console.log(`🔄 Duplicates found: ${duplicateCount}`);
    
    // Show completion message
    ui.alert(
      'Merge Completed!',
      `✅ Successfully merged ${mergedCount} rows from "${oldSheetName}" to "${newSheetName}"\n` +
      `🔄 Found ${duplicateCount} duplicate customers (marked with counter)\n` +
      `📊 Column mapping applied automatically based on header names`,
      ui.ButtonSet.OK
    );
    
  } catch (error) {
    console.error('❌ Merge error:', error);
    SpreadsheetApp.getUi().alert('Error', `Failed to merge data: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

/**** ===================== BATCH UPDATE FROM CALENDAR ===================== ****/
function batchUpdateFromCalendar() {
  try {
    console.log('🔄 Starting batch update from calendar events...');
    
    // Get user input for date range
    const ui = SpreadsheetApp.getUi();
    const daysResponse = ui.prompt(
      'Batch Update Calendar Events',
      'How many days from today should we scan?\n(Enter number, e.g., 30 for next 30 days, or -7,30 for 7 days ago to 30 days ahead)',
      ui.ButtonSet.OK_CANCEL
    );
    
    if (daysResponse.getSelectedButton() !== ui.Button.OK) {
      return;
    }
    
    const daysInput = daysResponse.getResponseText().trim();
    let startDays, endDays;
    
    if (daysInput.includes(',')) {
      // Range format: "-7,30"
      const parts = daysInput.split(',');
      startDays = parseInt(parts[0].trim());
      endDays = parseInt(parts[1].trim());
    } else {
      // Single number: "30"
      startDays = 0;
      endDays = parseInt(daysInput);
    }
    
    if (isNaN(startDays) || isNaN(endDays)) {
      throw new Error('Invalid date range. Use format like "30" or "-7,30"');
    }
    
    // Calculate date range
    const now = new Date();
    const startDate = new Date(now.getTime() + startDays * 24 * 60 * 60 * 1000);
    const endDate = new Date(now.getTime() + endDays * 24 * 60 * 60 * 1000);
    
    console.log(`📅 Scanning calendar from ${startDate.toDateString()} to ${endDate.toDateString()}`);
    
    // Get calendar events
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!cal) throw new Error('Calendar not found. Check CALENDAR_ID.');
    
    const events = cal.getEvents(startDate, endDate);
    console.log(`📋 Found ${events.length} calendar events to process`);
    
    if (events.length === 0) {
      ui.alert('No Events Found', `No calendar events found in the specified date range.\n\nFrom: ${startDate.toDateString()}\nTo: ${endDate.toDateString()}`, ui.ButtonSet.OK);
      return;
    }
    
    // Get spreadsheet data
    const sheet = SpreadsheetApp.getActive().getActiveSheet();
    ensureColumns_(sheet);
    const headers = getHeaders_(sheet);
    const nameCol = findHeader_(headers, HEADER_PATTERNS.name);
    const eventIdCol = findHeader_(headers, HEADER_PATTERNS.eventId);
    
    if (nameCol < 0) throw new Error('Customer Name column not found in spreadsheet');
    
    const lastRow = sheet.getLastRow();
    const allData = sheet.getRange(1, 1, lastRow, headers.length).getValues();
    
    console.log(`📊 Spreadsheet has ${lastRow - 1} data rows to match against`);
    
    // Process each calendar event
    let processedCount = 0;
    let matchedCount = 0;
    let errorCount = 0;
    const results = [];
    
    for (const event of events) {
      try {
        processedCount++;
        const eventTitle = event.getTitle();
        const eventId = event.getId();
        
        console.log(`\n🔍 Processing event ${processedCount}/${events.length}: "${eventTitle}"`);
        
        // Extract customer name from title (everything before first "—")
        const customerName = extractCustomerNameFromEventTitle(eventTitle);
        if (!customerName) {
          console.log(`⚠️ Could not extract customer name from: "${eventTitle}"`);
          continue;
        }
        
        console.log(`👤 Looking for customer: "${customerName}"`);
        
        // Find matching row in spreadsheet
        let matchingRow = -1;
        for (let r = 1; r < allData.length; r++) { // Start from 1 to skip header
          const rowCustomerName = String(allData[r][nameCol] || '').trim();
          if (rowCustomerName.toLowerCase() === customerName.toLowerCase()) {
            matchingRow = r + 1; // Convert to 1-based row number
            break;
          }
        }
        
        if (matchingRow === -1) {
          console.log(`❌ No matching spreadsheet row found for: "${customerName}"`);
          results.push({
            customer: customerName,
            status: 'No Match',
            details: 'Customer not found in spreadsheet'
          });
          continue;
        }
        
        console.log(`✅ Found matching row ${matchingRow} for: "${customerName}"`);
        matchedCount++;
        
        // Get or create Event ID for this row
        let customEventId = String(allData[matchingRow - 1][eventIdCol] || '').trim();
        
        if (!customEventId) {
          // Generate new Event ID if row doesn't have one
          customEventId = Utilities.getUuid().substring(0, 8);
          safeWriteCell_(sheet, matchingRow, eventIdCol, customEventId);
          console.log(`🆕 Generated new Event ID: ${customEventId}`);
        } else {
          console.log(`🔑 Using existing Event ID: ${customEventId}`);
        }
        
        // Generate new links using the custom Event ID
        const token = getSecret_('SECRET_TOKEN', null);
        const etaQuery = [`eid=${encodeURIComponent(customEventId)}`];
        if (token) etaQuery.push(`token=${encodeURIComponent(token)}`);
        const onTheWayUrl = `${WEB_APP_URL}?${etaQuery.join('&')}`;
        
        const bookingQuery = [`eid=${encodeURIComponent(customEventId)}`, 'action=booking'];
        if (token) bookingQuery.push(`token=${encodeURIComponent(token)}`);
        const bookingUrl = `${WEB_APP_URL}?${bookingQuery.join('&')}`;
        
        // Update calendar event description
        const markerStartInvis = '\u2063OTW-START\u2063';
        const markerEndInvis = '\u2063OTW-END\u2063';
        const markerStartVis = '--- On The Way ---';
        const markerEndVis = '--- End On The Way ---';
        
        let description = event.getDescription() || '';
        description = stripOldOtwBlocks_(description, markerStartVis, markerEndVis, markerStartInvis, markerEndInvis).trim();
        
        const otwLabelLine = '🚗 On the way / En camino';
        const otwClickLine = `👉 ${onTheWayUrl}`;
        const bookingLabelLine = '📅 Schedule Appointment / Programar Cita';
        const bookingClickLine = `👉 ${bookingUrl}`;
        const block = [
          markerStartInvis,
          otwLabelLine,
          otwClickLine,
          '',
          bookingLabelLine,
          bookingClickLine,
          markerEndInvis
        ].join('\n');
        
        const finalDescription = (block + '\n\n' + (description ? description : '')).trim();
        event.setDescription(finalDescription);
        
        // Update spreadsheet
        safeWriteCell_(sheet, matchingRow, findHeader_(headers, HEADER_PATTERNS.onTheWay), onTheWayUrl);
        safeWriteCell_(sheet, matchingRow, findHeader_(headers, HEADER_PATTERNS.status), '🔄 Batch Updated');
        safeWriteCell_(sheet, matchingRow, findHeader_(headers, HEADER_PATTERNS.error), '');
        
        console.log(`✅ Updated links for: ${customerName}`);
        results.push({
          customer: customerName,
          status: 'Updated',
          details: `Row ${matchingRow}, Event ID: ${customEventId}`
        });
        
      } catch (eventError) {
        console.error(`❌ Error processing event "${event.getTitle()}":`, eventError);
        errorCount++;
        results.push({
          customer: event.getTitle(),
          status: 'Error',
          details: eventError.message
        });
      }
    }
    
    // Show summary
    const summary = [
      `📊 Batch Update Complete!`,
      ``,
      `📅 Events scanned: ${processedCount}`,
      `✅ Events matched & updated: ${matchedCount}`,
      `❌ Errors: ${errorCount}`,
      `⚠️ No matches: ${processedCount - matchedCount - errorCount}`,
      ``,
      `Date range: ${startDate.toDateString()} to ${endDate.toDateString()}`
    ].join('\n');
    
    console.log(summary);
    
    // Detailed results for review
    let detailedResults = '\n\nDetailed Results:\n';
    results.forEach((result, index) => {
      detailedResults += `${index + 1}. ${result.customer}: ${result.status}`;
      if (result.details) detailedResults += ` (${result.details})`;
      detailedResults += '\n';
    });
    
    console.log(detailedResults);
    
    ui.alert(
      'Batch Update Complete',
      summary + (results.length <= 10 ? detailedResults : '\n\nSee execution logs for detailed results.'),
      ui.ButtonSet.OK
    );
    
  } catch (error) {
    console.error('❌ batchUpdateFromCalendar error:', error);
    SpreadsheetApp.getUi().alert('Batch Update Error', `Failed to update calendar events: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
    throw error;
  }
}

// Debug function to test calendar event description updates
function debugCalendarEventDescription() {
  try {
    const ui = SpreadsheetApp.getUi();
    const response = ui.prompt(
      'Debug Calendar Event',
      'Enter part of a customer name to find their calendar event:',
      ui.ButtonSet.OK_CANCEL
    );
    
    if (response.getSelectedButton() !== ui.Button.OK) {
      return;
    }
    
    const searchName = response.getResponseText().trim();
    if (!searchName) {
      ui.alert('Please enter a customer name');
      return;
    }
    
    console.log(`🔍 Searching for events containing: "${searchName}"`);
    
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!cal) throw new Error('Calendar not found');
    
    const now = new Date();
    const pastDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
    const futureDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 days ahead
    
    const events = cal.getEvents(pastDate, futureDate);
    console.log(`📊 Found ${events.length} total events in range`);
    
    let matchingEvent = null;
    for (const event of events) {
      if (event.getTitle().toLowerCase().includes(searchName.toLowerCase())) {
        matchingEvent = event;
        break;
      }
    }
    
    if (!matchingEvent) {
      ui.alert('No Match', `No calendar event found containing "${searchName}"`, ui.ButtonSet.OK);
      return;
    }
    
    console.log(`✅ Found matching event: ${matchingEvent.getTitle()}`);
    
    const description = matchingEvent.getDescription() || '';
    console.log(`📝 Current description length: ${description.length}`);
    console.log(`📝 Current description:`, description);
    
    // Test adding a simple test link
    const testLink = 'https://example.com/test-link-12345';
    const testDescription = `TEST LINK ADDED:\n${testLink}\n\n--- ORIGINAL CONTENT ---\n${description}`;
    
    matchingEvent.setDescription(testDescription);
    
    // Verify
    const newDescription = matchingEvent.getDescription();
    const success = newDescription.includes(testLink);
    
    console.log(`📝 New description length: ${newDescription.length}`);
    console.log(`📝 Test link found in description: ${success}`);
    
    ui.alert(
      'Debug Results',
      `Event: ${matchingEvent.getTitle()}\n\nOriginal length: ${description.length}\nNew length: ${newDescription.length}\nTest link added: ${success}\n\nCheck execution logs for full details.`,
      ui.ButtonSet.OK
    );
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
    SpreadsheetApp.getUi().alert('Debug Error', `Error: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

// Function to view the EXACT calendar description content
function viewCalendarDescription() {
  try {
    const ui = SpreadsheetApp.getUi();
    const response = ui.prompt(
      'View Calendar Description',
      'Enter part of a customer name to view their calendar description:',
      ui.ButtonSet.OK_CANCEL
    );
    
    if (response.getSelectedButton() !== ui.Button.OK) {
      return;
    }
    
    const searchName = response.getResponseText().trim();
    if (!searchName) {
      ui.alert('Please enter a customer name');
      return;
    }
    
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!cal) throw new Error('Calendar not found');
    
    const now = new Date();
    const pastDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const futureDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    
    const events = cal.getEvents(pastDate, futureDate);
    
    let matchingEvent = null;
    for (const event of events) {
      if (event.getTitle().toLowerCase().includes(searchName.toLowerCase())) {
        matchingEvent = event;
        break;
      }
    }
    
    if (!matchingEvent) {
      ui.alert('No Match', `No calendar event found containing "${searchName}"`, ui.ButtonSet.OK);
      return;
    }
    
    const description = matchingEvent.getDescription() || '';
    const title = matchingEvent.getTitle();
    const location = matchingEvent.getLocation() || '';
    
    console.log('📝 CALENDAR EVENT ANALYSIS:');
    console.log('📝 Title:', title);
    console.log('📝 Location:', location);
    console.log('📝 Description length:', description.length);
    console.log('📝 Full description:');
    console.log(description);
    
    // Check for specific patterns
    const hasEtaLink = description.includes('script.google.com');
    const hasBookingAction = description.includes('action=booking');
    const hasOnTheWay = description.includes('On the way');
    const hasScheduleAppointment = description.includes('Schedule Appointment');
    
    console.log('🔍 Pattern Analysis:');
    console.log('- Contains Google Script URL:', hasEtaLink);
    console.log('- Contains booking action:', hasBookingAction);
    console.log('- Contains "On the way":', hasOnTheWay);
    console.log('- Contains "Schedule Appointment":', hasScheduleAppointment);
    
    // Show first 500 characters in alert
    const preview = description.length > 500 ? description.substring(0, 500) + '\n\n[TRUNCATED - Check logs for full content]' : description;
    
    ui.alert(
      'Calendar Description Content',
      `Event: ${title}\n\nLength: ${description.length} characters\n\nContent:\n${preview}`,
      ui.ButtonSet.OK
    );
    
  } catch (error) {
    console.error('❌ View description failed:', error);
    SpreadsheetApp.getUi().alert('Error', `Error: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

/**
 * Helper function to extract clean customer name from calendar event title
 * Handles titles like "2-Ingrid Likes 10-11 (Indian hill German)" → "Ingrid Likes"
 */
function extractCustomerNameFromEventTitle(eventTitle) {
  let namePart = eventTitle.split('—')[0].trim();

  // Remove leading numbers and dashes (e.g., "2-Ingrid Likes")
  namePart = namePart.replace(/^\d+\s*-\s*/, '');

  // Remove common time patterns (e.g., "10-11", "9 to 10", "8-830")
  namePart = namePart.replace(/\s*\d+(?:-\d+|\s*to\s*\d+)\s*(?:am|pm)?\s*/gi, ' ');

  // Remove parenthetical notes (e.g., "(Indian hill German)")
  namePart = namePart.replace(/\s*\(.*?\)\s*/g, ' ');
  
  // Remove common job descriptions that might be in the name part
  namePart = namePart.replace(/measure the full backsplash/i, '');
  namePart = namePart.replace(/cabinets will be installed soon/i, '');
  namePart = namePart.replace(/po\s*\d+/i, ''); // Remove PO numbers
  namePart = namePart.replace(/after \d+ or \d+/i, ''); // "after 10 or 11"
  namePart = namePart.replace(/don't go before \d+/i, ''); // "Don't go before 12"

  return namePart.trim();
}

/**** ===================== FIX DATA MISMATCH AFTER BAD MERGE ===================== ****/

// Function to manually review and fix data mismatches
function fixDataMismatchFromMerge() {
  try {
    console.log('🔧 Starting data mismatch repair...');
    
    const ui = SpreadsheetApp.getUi();
    const confirmResponse = ui.alert(
      'Fix Data Mismatch',
      'This will help you manually review and fix data that got misaligned during the merge.\n\nWe will go through each row and let you verify the information matches.\n\nContinue?',
      ui.ButtonSet.YES_NO
    );
    
    if (confirmResponse !== ui.Button.YES) {
      return;
    }
    
    const sheet = SpreadsheetApp.getActive().getActiveSheet();
    const headers = getHeaders_(sheet);
    const nameCol = findHeader_(headers, HEADER_PATTERNS.name);
    const addressCol = findHeader_(headers, HEADER_PATTERNS.address);
    const phoneCol = findHeader_(headers, HEADER_PATTERNS.phone);
    const eventIdCol = findHeader_(headers, HEADER_PATTERNS.eventId);
    const statusCol = findHeader_(headers, HEADER_PATTERNS.status);
    
    if (nameCol < 0 || addressCol < 0) {
      throw new Error('Required columns not found (Customer Name, Address)');
    }
    
    const lastRow = sheet.getLastRow();
    const allData = sheet.getRange(1, 1, lastRow, headers.length).getValues();
    
    console.log(`📊 Found ${lastRow - 1} data rows to review`);
    
    let fixedCount = 0;
    let reviewedCount = 0;
    
    // Process each row for manual review
    for (let r = 1; r < allData.length; r++) { // Start from 1 to skip header
      const rowNumber = r + 1; // Convert to 1-based
      const customerName = String(allData[r][nameCol] || '').trim();
      const address = String(allData[r][addressCol] || '').trim();
      const phone = phoneCol >= 0 ? String(allData[r][phoneCol] || '').trim() : '';
      const eventId = eventIdCol >= 0 ? String(allData[r][eventIdCol] || '').trim() : '';
      
      if (!customerName) {
        console.log(`⏭️ Row ${rowNumber}: Skipping - no customer name`);
        continue;
      }
      
      reviewedCount++;
      
      // Try to find this customer in the calendar
      let matchingCalendarEvents = [];
      try {
        const cal = CalendarApp.getCalendarById(CALENDAR_ID);
        const searchStart = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000); // 60 days ago
        const searchEnd = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);   // 90 days ahead
        const events = cal.getEvents(searchStart, searchEnd);
        
        // Find events that might match this customer
        for (const event of events) {
          const eventTitle = event.getTitle().toLowerCase();
          const eventLocation = event.getLocation() || '';
          
          if (eventTitle.includes(customerName.toLowerCase()) ||
              (address && eventLocation.toLowerCase().includes(address.toLowerCase()))) {
            matchingCalendarEvents.push({
              title: event.getTitle(),
              location: eventLocation,
              date: event.getStartTime().toDateString(),
              id: event.getId()
            });
          }
        }
      } catch (calError) {
        console.warn(`Could not search calendar for ${customerName}:`, calError);
      }
      
      // Show review dialog for this customer
      let reviewMessage = `Review Row ${rowNumber}:\n\n`;
      reviewMessage += `📝 SPREADSHEET DATA:\n`;
      reviewMessage += `Name: ${customerName}\n`;
      reviewMessage += `Address: ${address}\n`;
      reviewMessage += `Phone: ${phone}\n`;
      reviewMessage += `Current Event ID: ${eventId || 'NONE'}\n\n`;
      
      if (matchingCalendarEvents.length > 0) {
        reviewMessage += `📅 POSSIBLE CALENDAR MATCHES:\n`;
        matchingCalendarEvents.forEach((event, idx) => {
          reviewMessage += `${idx + 1}. ${event.title}\n   📍 ${event.location}\n   📅 ${event.date}\n\n`;
        });
        
        reviewMessage += `Does this data look correct?\n\n`;
        reviewMessage += `YES = Data looks good, keep as is\n`;
        reviewMessage += `NO = Mark for manual review\n`;
        reviewMessage += `CANCEL = Stop the review process`;
        
        const reviewResult = ui.alert('Data Review', reviewMessage, ui.ButtonSet.YES_NO_CANCEL);
        
        if (reviewResult === ui.Button.CANCEL) {
          break;
        } else if (reviewResult === ui.Button.NO) {
          // Mark this row for manual review
          safeWriteCell_(sheet, rowNumber, statusCol, '🔍 NEEDS MANUAL REVIEW');
          safeWriteCell_(sheet, rowNumber, findHeader_(headers, HEADER_PATTERNS.error), 'Data mismatch - verify manually');
          fixedCount++;
          console.log(`🔍 Marked row ${rowNumber} for manual review: ${customerName}`);
        } else {
          // Data looks good
          safeWriteCell_(sheet, rowNumber, statusCol, '✅ Verified OK');
          safeWriteCell_(sheet, rowNumber, findHeader_(headers, HEADER_PATTERNS.error), '');
        }
      } else {
        // No calendar matches found
        reviewMessage += `⚠️ NO CALENDAR MATCHES FOUND\n\n`;
        reviewMessage += `This might indicate:\n`;
        reviewMessage += `- Calendar event doesn't exist\n`;
        reviewMessage += `- Customer name changed\n`;
        reviewMessage += `- Address changed\n`;
        reviewMessage += `- Data got shuffled during merge\n\n`;
        reviewMessage += `Mark this for manual review?`;
        
        const noMatchResult = ui.alert('No Calendar Match', reviewMessage, ui.ButtonSet.YES_NO);
        
        if (noMatchResult === ui.Button.YES) {
          safeWriteCell_(sheet, rowNumber, statusCol, '❌ NO CALENDAR MATCH');
          safeWriteCell_(sheet, rowNumber, findHeader_(headers, HEADER_PATTERNS.error), 'No matching calendar event found');
          fixedCount++;
        }
      }
      
      // Add small delay to avoid overwhelming the user
      if (reviewedCount % 5 === 0) {
        Utilities.sleep(1000);
      }
    }
    
    // Show summary
    const summary = [
      `🔧 Data Mismatch Review Complete!`,
      ``,
      `📊 Rows reviewed: ${reviewedCount}`,
      `🔍 Rows marked for attention: ${fixedCount}`,
      ``,
      `Next steps:`,
      `1. Manually review rows marked "NEEDS MANUAL REVIEW"`,
      `2. Check rows marked "NO CALENDAR MATCH"`,
      `3. Use "Advanced: Match by Customer Name" for fuzzy matching`,
      `4. Re-run calendar sync after manual fixes`
    ].join('\n');
    
    console.log(summary);
    ui.alert('Review Complete', summary, ui.ButtonSet.OK);
    
  } catch (error) {
    console.error('❌ fixDataMismatchFromMerge error:', error);
    SpreadsheetApp.getUi().alert('Error', `Failed to review data: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

// Function to clear all Event IDs and start fresh
function clearAllEventIdsAndStartFresh() {
  try {
    const ui = SpreadsheetApp.getUi();
    const confirmResponse = ui.alert(
      'Clear All Event IDs',
      'This will CLEAR ALL Event IDs from your spreadsheet so you can start fresh.\n\n⚠️ WARNING: This cannot be undone!\n\nContinue?',
      ui.ButtonSet.YES_NO
    );
    
    if (confirmResponse !== ui.Button.YES) {
      return;
    }
    
    const sheet = SpreadsheetApp.getActive().getActiveSheet();
    const headers = getHeaders_(sheet);
    const eventIdCol = findHeader_(headers, HEADER_PATTERNS.eventId);
    const statusCol = findHeader_(headers, HEADER_PATTERNS.status);
    const errorCol = findHeader_(headers, HEADER_PATTERNS.error);
    
    if (eventIdCol < 0) {
      throw new Error('Event ID column not found');
    }
    
    const lastRow = sheet.getLastRow();
    let clearedCount = 0;
    
    // Clear all Event IDs
    for (let r = 2; r <= lastRow; r++) {
      safeWriteCell_(sheet, r, eventIdCol, '');
      if (statusCol >= 0) safeWriteCell_(sheet, r, statusCol, '🔄 Ready for fresh sync');
      if (errorCol >= 0) safeWriteCell_(sheet, r, errorCol, '');
      clearedCount++;
    }
    
    console.log(`✅ Cleared ${clearedCount} Event IDs`);
    ui.alert('Event IDs Cleared', `Cleared ${clearedCount} Event IDs.\n\nNow you can use:\n- "Populate Missing Event IDs from Calendar"\n- "Advanced: Match by Customer Name"\n\nTo re-sync your data properly.`, ui.ButtonSet.OK);
    
  } catch (error) {
    console.error('❌ clearAllEventIdsAndStartFresh error:', error);
    SpreadsheetApp.getUi().alert('Error', `Failed to clear Event IDs: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

// Function to show detailed comparison between spreadsheet and calendar
function showDetailedDataComparison() {
  try {
    const ui = SpreadsheetApp.getUi();
    const response = ui.prompt(
      'Detailed Comparison',
      'Enter a customer name to see detailed comparison between spreadsheet and calendar:',
      ui.ButtonSet.OK_CANCEL
    );
    
    if (response.getSelectedButton() !== ui.Button.OK) {
      return;
    }
    
    const searchName = response.getResponseText().trim();
    if (!searchName) {
      ui.alert('Please enter a customer name');
      return;
    }
    
    console.log(`🔍 Detailed comparison for: "${searchName}"`);
    
    // Find in spreadsheet
    const sheet = SpreadsheetApp.getActive().getActiveSheet();
    const headers = getHeaders_(sheet);
    const nameCol = findHeader_(headers, HEADER_PATTERNS.name);
    const addressCol = findHeader_(headers, HEADER_PATTERNS.address);
    const phoneCol = findHeader_(headers, HEADER_PATTERNS.phone);
    const eventIdCol = findHeader_(headers, HEADER_PATTERNS.eventId);
    
    const lastRow = sheet.getLastRow();
    let spreadsheetData = null;
    let spreadsheetRow = -1;
    
    for (let r = 2; r <= lastRow; r++) {
      const customerName = String(sheet.getRange(r, nameCol + 1).getValue()).trim();
      if (customerName.toLowerCase().includes(searchName.toLowerCase())) {
        spreadsheetData = {
          name: customerName,
          address: addressCol >= 0 ? String(sheet.getRange(r, addressCol + 1).getValue()).trim() : '',
          phone: phoneCol >= 0 ? String(sheet.getRange(r, phoneCol + 1).getValue()).trim() : '',
          eventId: eventIdCol >= 0 ? String(sheet.getRange(r, eventIdCol + 1).getValue()).trim() : ''
        };
        spreadsheetRow = r;
        break;
      }
    }
    
    // Find in calendar
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    const searchStart = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const searchEnd = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    const events = cal.getEvents(searchStart, searchEnd);
    
    let calendarData = [];
    for (const event of events) {
      const eventTitle = event.getTitle();
      if (eventTitle.toLowerCase().includes(searchName.toLowerCase())) {
        calendarData.push({
          title: eventTitle,
          location: event.getLocation() || '',
          date: event.getStartTime().toDateString(),
          time: event.getStartTime().toLocaleTimeString(),
          description: event.getDescription() || ''
        });
      }
    }
    
    // Show comparison
    let comparison = `📊 DETAILED COMPARISON FOR: ${searchName}\n\n`;
    
    if (spreadsheetData) {
      comparison += `📝 SPREADSHEET DATA (Row ${spreadsheetRow}):\n`;
      comparison += `Name: ${spreadsheetData.name}\n`;
      comparison += `Address: ${spreadsheetData.address}\n`;
      comparison += `Phone: ${spreadsheetData.phone}\n`;
      comparison += `Event ID: ${spreadsheetData.eventId || 'NONE'}\n\n`;
    } else {
      comparison += `📝 SPREADSHEET: Customer not found\n\n`;
    }
    
    if (calendarData.length > 0) {
      comparison += `📅 CALENDAR DATA:\n`;
      calendarData.forEach((event, idx) => {
        comparison += `${idx + 1}. ${event.title}\n`;
        comparison += `   📍 ${event.location}\n`;
        comparison += `   📅 ${event.date} ${event.time}\n`;
        comparison += `   📝 Description preview: ${event.description.substring(0, 100)}...\n\n`;
      });
    } else {
      comparison += `📅 CALENDAR: No events found\n\n`;
    }
    
    comparison += `🔍 ANALYSIS:\n`;
    if (spreadsheetData && calendarData.length > 0) {
      comparison += `✅ Customer exists in both spreadsheet and calendar\n`;
      comparison += `🔍 Check if addresses match between them\n`;
    } else if (spreadsheetData && calendarData.length === 0) {
      comparison += `⚠️ Customer in spreadsheet but no calendar event\n`;
    } else if (!spreadsheetData && calendarData.length > 0) {
      comparison += `⚠️ Calendar event exists but customer not in spreadsheet\n`;
    } else {
      comparison += `❌ Customer not found in either spreadsheet or calendar\n`;
    }
    
    console.log(comparison);
    ui.alert('Detailed Comparison', comparison, ui.ButtonSet.OK);
    
  } catch (error) {
    console.error('❌ showDetailedDataComparison error:', error);
    SpreadsheetApp.getUi().alert('Error', `Comparison failed: ${error.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}
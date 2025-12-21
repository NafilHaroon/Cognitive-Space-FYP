const { db } = require('../config/firebase');
const moment = require('moment');

// Helper function to merge overlapping time slots
const mergeOverlappingSlots = (slots) => {
  if (!slots || slots.length === 0) return [];
  
  // Sort slots by start time
  const sortedSlots = slots
    .filter(slot => slot.startTime && slot.endTime)
    .sort((a, b) => {
      const timeA = moment(a.startTime, 'HH:mm');
      const timeB = moment(b.startTime, 'HH:mm');
      return timeA.diff(timeB);
    });
  
  if (sortedSlots.length === 0) return [];
  
  const merged = [sortedSlots[0]];
  
  for (let i = 1; i < sortedSlots.length; i++) {
    const current = sortedSlots[i];
    const lastMerged = merged[merged.length - 1];
    
    const currentStart = moment(current.startTime, 'HH:mm');
    const currentEnd = moment(current.endTime, 'HH:mm');
    const lastEnd = moment(lastMerged.endTime, 'HH:mm');
    
    // Check if current slot overlaps with or is adjacent to the last merged slot
    if (currentStart.isSameOrBefore(lastEnd) || 
        currentStart.diff(lastEnd, 'minutes') <= 0) {
      // Merge slots - extend the end time if current ends later
      if (currentEnd.isAfter(lastEnd)) {
        lastMerged.endTime = current.endTime;
      }
    } else {
      // No overlap, add as new slot
      merged.push(current);
    }
  }
  
  return merged;
};

// Helper function to generate slots for a time range
const generateSlotsForRange = (startTime, endTime, selectedDate, isToday, now, tenMinutesFromNow, hourlyRate, slots) => {
  let currentTime = startTime.clone();
  
  while (currentTime.isBefore(endTime)) {
    const slotStart = currentTime.format('HH:mm');
    const slotEnd = currentTime.clone().add(60, 'minutes').format('HH:mm');
    
    // Only add slot if it doesn't exceed the end time
    if (currentTime.clone().add(60, 'minutes').isSameOrBefore(endTime)) {
      // Create a moment object for this slot's start time on the selected date
      const slotDateTime = selectedDate.clone().hour(currentTime.hour()).minute(currentTime.minute());
      
      // For today's date, only show future slots with 10-minute buffer
      let isSlotAvailable = true;
      let isPastSlot = false;
      
      if (isToday) {
        // Check if slot is in the past
        isPastSlot = slotDateTime.isBefore(now);
        
        // Check if slot is at least 10 minutes in the future
        isSlotAvailable = slotDateTime.isAfter(tenMinutesFromNow);
      }
      
      slots.push({
        startTime: slotStart,
        endTime: slotEnd,
        duration: 60, // minutes
        price: (hourlyRate || 0).toFixed(2), // Full hourly rate with fallback
        isAvailable: isSlotAvailable, // Filtered based on time
        isPastSlot: isPastSlot, // Mark past slots
        slotDateTime: slotDateTime.toISOString() // For debugging
      });
    }
    
    currentTime.add(60, 'minutes');
  }
};

// Set professional availability
const setAvailability = async (req, res) => {
  try {
    const { uid } = req.user;
    const { availability, hourlyRate } = req.body;

    console.log('🔍 Set Availability - User:', uid);
    console.log('📊 Request body:', JSON.stringify(req.body, null, 2));
    console.log('📊 Availability type:', typeof availability, 'Is array:', Array.isArray(availability));
    console.log('📊 Hourly rate:', hourlyRate, 'Type:', typeof hourlyRate);

    // Validate required fields
    if (!availability || !hourlyRate) {
      console.log('❌ Validation failed: availability or hourlyRate missing');
      return res.status(400).json({ error: 'Availability and hourly rate are required' });
    }
    
    console.log('✅ Basic validation passed, proceeding with slot validation...');

    // Validate hourly rate
    if (hourlyRate <= 0) {
      console.log('❌ Hourly rate validation failed:', hourlyRate);
      return res.status(400).json({ error: 'Hourly rate must be greater than 0' });
    }

    // Validate availability data structure
    console.log('🔍 Starting availability validation...');
    console.log('📊 Received availability data:', JSON.stringify(availability, null, 2));
    
    // Check if it's the new day-based structure or old array structure
    if (typeof availability === 'object' && !Array.isArray(availability)) {
      // New structure: day-based with time slots
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      
      console.log('🔍 Processing day-based structure...');
      
      for (const dayName of dayNames) {
        if (availability[dayName]) {
          console.log(`🔍 Validating ${dayName}...`);
          const daySlots = availability[dayName];
          if (typeof daySlots !== 'object') {
            console.log(`❌ ${dayName} validation failed: not an object`);
            return res.status(400).json({ error: `Invalid structure for ${dayName}` });
          }
          
          // Validate that all values are booleans
          for (const [timeSlot, isAvailable] of Object.entries(daySlots)) {
            if (typeof isAvailable !== 'boolean') {
              console.log(`❌ ${dayName} ${timeSlot} validation failed: not a boolean, got ${typeof isAvailable}`);
              return res.status(400).json({ error: `Invalid value for ${dayName} ${timeSlot}: expected boolean, got ${typeof isAvailable}` });
            }
          }
          console.log(`✅ ${dayName} validation passed`);
        }
      }
    } else if (Array.isArray(availability)) {
      // Old structure: array of ranges
      for (let i = 0; i < availability.length; i++) {
        const range = availability[i];
        
        if (range.dayOfWeek === undefined || range.dayOfWeek === null || !range.startTime || !range.endTime) {
          console.log(`❌ Range ${i} validation failed: missing required fields`, range);
          return res.status(400).json({ error: 'Each availability range must have dayOfWeek, startTime, and endTime' });
        }
        
        if (range.dayOfWeek < 0 || range.dayOfWeek > 6) {
          console.log(`❌ Range ${i} dayOfWeek validation failed:`, range.dayOfWeek);
        return res.status(400).json({ error: 'Day of week must be 0-6 (Sunday-Saturday)' });
      }

      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
        if (!timeRegex.test(range.startTime) || !timeRegex.test(range.endTime)) {
          console.log(`❌ Range ${i} time format validation failed:`, { startTime: range.startTime, endTime: range.endTime });
        return res.status(400).json({ error: 'Time format must be HH:mm (24-hour format)' });
      }
      }
    } else {
      console.log('❌ Invalid availability data structure: not an object or array');
      return res.status(400).json({ error: 'Invalid availability data structure' });
    }
    
    console.log('✅ All availability validations completed successfully');

    // Check if user is a verified professional
    console.log('🔍 Checking professional verification for user:', uid);
    const professionalDoc = await db.collection('professionals').doc(uid).get();
    if (!professionalDoc.exists || !professionalDoc.data().isVerified) {
      console.log('❌ Professional verification failed');
      return res.status(403).json({ error: 'Only verified professionals can set availability' });
    }
    console.log('✅ Professional verification passed');

    // Create or update availability document
    console.log('📝 Creating availability document...');
    const availabilityData = {
      professional_id: uid,
      availability: availability,
      oneHourRate: parseFloat(hourlyRate), // Use oneHourRate to match Flutter structure
      slotDuration: 60, // 60 minutes
      updatedAt: new Date().toISOString(), // Use updatedAt to match Flutter structure
      is_active: true
    };

    console.log('💾 Saving to Firestore...');
    await db.collection('professional_availability').doc(uid).set(availabilityData);
    console.log('✅ Successfully saved to Firestore');

    console.log('📤 Sending response...');
    res.json({
      message: 'Availability set successfully',
      availability: availabilityData
    });
    console.log('✅ Response sent successfully');

  } catch (error) {
    console.error('Set availability error:', error);
    res.status(500).json({ error: 'Failed to set availability' });
  }
};

// Get professional availability
const getAvailability = async (req, res) => {
  try {
    const { professionalId } = req.params;

    const availabilityDoc = await db.collection('professional_availability').doc(professionalId).get();
    
    if (!availabilityDoc.exists) {
      return res.status(404).json({ error: 'Availability not found' });
    }

    const availabilityData = availabilityDoc.data();

    // Get professional details
    const professionalDoc = await db.collection('users').doc(professionalId).get();
    const professionalData = professionalDoc.exists ? professionalDoc.data() : {};

    res.json({
      availability: availabilityData,
      professional: {
        id: professionalId,
        name: professionalData.name,
        email: professionalData.email,
        profile_picture: professionalData.profile_picture
      }
    });

  } catch (error) {
    console.error('Get availability error:', error);
    res.status(500).json({ error: 'Failed to get availability' });
  }
};

// Get available time slots for a specific date
const getAvailableSlots = async (req, res) => {
  try {
    const { professionalId, date } = req.params;

    // Validate date format
    if (!moment(date, 'YYYY-MM-DD', true).isValid()) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }

    // Get professional availability
    const availabilityDoc = await db.collection('professional_availability').doc(professionalId).get();
    if (!availabilityDoc.exists) {
      return res.status(404).json({ error: 'Professional availability not found' });
    }

    const availabilityData = availabilityDoc.data();
    
    // Validate availability data structure
    if (!availabilityData || !availabilityData.availability) {
      console.error('Invalid availability data structure:', availabilityData);
      return res.status(500).json({ error: 'Invalid availability data structure' });
    }
    
    const selectedDate = moment(date);
    const dayOfWeek = selectedDate.day(); // 0-6 (Sunday-Saturday)
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[dayOfWeek];

    // Get availability for this day
    let dayAvailabilitySlots = [];
    
    if (Array.isArray(availabilityData.availability)) {
      // Old structure: array of ranges
      dayAvailabilitySlots = availabilityData.availability.filter(slot => slot.dayOfWeek === dayOfWeek);
    } else if (typeof availabilityData.availability === 'object' && availabilityData.availability[dayName]) {
      // New structure: day-based with time slots
      const daySlots = availabilityData.availability[dayName];
      const timeSlots = [];
      
      // Convert time slots to ranges
      let currentRange = null;
      for (const [timeSlot, isAvailable] of Object.entries(daySlots)) {
        if (isAvailable) {
          // Convert "3:00 PM" to "15:00"
          const time24 = moment(timeSlot, 'h:mm A').format('HH:mm');
          if (!currentRange) {
            currentRange = { startTime: time24, endTime: moment(time24, 'HH:mm').add(1, 'hour').format('HH:mm') };
          } else {
            // Extend current range
            currentRange.endTime = moment(time24, 'HH:mm').add(1, 'hour').format('HH:mm');
          }
        } else if (currentRange) {
          // End current range
          timeSlots.push(currentRange);
          currentRange = null;
        }
      }
      
      // Add final range if exists
      if (currentRange) {
        timeSlots.push(currentRange);
      }
      
      dayAvailabilitySlots = timeSlots;
    }
    
    if (!dayAvailabilitySlots || dayAvailabilitySlots.length === 0) {
      return res.json({ 
        availableSlots: [],
        message: 'No availability for this day'
      });
    }

    // Generate time slots (1-hour intervals) for all availability periods
    const slots = [];
    
    // Check if this is today's date for time filtering
    const isToday = selectedDate.isSame(moment(), 'day');
    const now = moment();
    const tenMinutesFromNow = now.clone().add(1, 'hour'); // 1-hour buffer
    
    // Process and merge overlapping availability slots
    const mergedSlots = mergeOverlappingSlots(dayAvailabilitySlots);
    
    // Process each merged availability slot for this day
    mergedSlots.forEach(dayAvailability => {
      const startTime = moment(dayAvailability.startTime, 'HH:mm');
      const endTime = moment(dayAvailability.endTime, 'HH:mm');
      
      // Skip invalid time ranges
      if (!startTime.isValid() || !endTime.isValid()) {
        console.warn('Invalid time range:', dayAvailability);
        return;
      }
      
      // Handle overnight ranges (e.g., 23:00 to 01:00)
      if (endTime.isBefore(startTime)) {
        // Split into two ranges: startTime to 24:00 and 00:00 to endTime
        const endOfDay = moment('23:59', 'HH:mm');
        const startOfDay = moment('00:00', 'HH:mm');
        
        // First part: startTime to end of day
        generateSlotsForRange(startTime, endOfDay, selectedDate, isToday, now, tenMinutesFromNow, availabilityData.oneHourRate || availabilityData.hourly_rate, slots);
        
        // Second part: start of day to endTime
        generateSlotsForRange(startOfDay, endTime, selectedDate, isToday, now, tenMinutesFromNow, availabilityData.oneHourRate || availabilityData.hourly_rate, slots);
      } else {
        // Normal range
        generateSlotsForRange(startTime, endTime, selectedDate, isToday, now, tenMinutesFromNow, availabilityData.oneHourRate || availabilityData.hourly_rate, slots);
      }
    });

    // Check which slots are already booked
    const bookedSlots = await db.collection('bookings')
      .where('professional_id', '==', professionalId)
      .where('date', '==', date)
      .where('status', 'in', ['pending', 'confirmed'])
      .get();

    const bookedTimes = [];
    bookedSlots.forEach(doc => {
      const booking = doc.data();
      bookedTimes.push(booking.time);
    });

    // Filter out booked slots
    const availableSlots = slots.filter(slot => 
      !bookedTimes.includes(slot.startTime)
    );

    res.json({
      availableSlots,
      hourlyRate: availabilityData.oneHourRate || availabilityData.hourly_rate || 0,
      professionalId,
      date,
      isToday,
      currentTime: now.format('HH:mm'),
      timeFiltering: {
        applied: isToday,
        bufferHours: 1,
        filteredOutPastSlots: isToday ? (slots.length - availableSlots.length) : 0
      }
    });

  } catch (error) {
    console.error('Get available slots error:', error);
    res.status(500).json({ error: 'Failed to get available slots' });
  }
};

// Get availability status for multiple dates (optimized for calendar)
const getMonthAvailability = async (req, res) => {
  try {
    const { professionalId, month, year } = req.params;

    // Validate month and year
    if (!month || !year || month < 1 || month > 12) {
      return res.status(400).json({ error: 'Invalid month or year' });
    }

    // Get professional availability (single query)
    const availabilityDoc = await db.collection('professional_availability').doc(professionalId).get();
    if (!availabilityDoc.exists) {
      return res.status(404).json({ error: 'Professional availability not found' });
    }

    const availabilityData = availabilityDoc.data();
    
    // Validate availability data structure
    if (!availabilityData || !availabilityData.availability) {
      console.error('Invalid availability data structure:', availabilityData);
      return res.status(500).json({ error: 'Invalid availability data structure' });
    }

    // Generate all dates for the month
    const startOfMonth = moment(`${year}-${month.toString().padStart(2, '0')}-01`);
    const endOfMonth = startOfMonth.clone().endOf('month');
    const dates = [];
    let current = startOfMonth.clone();
    while (current.isSameOrBefore(endOfMonth)) {
      dates.push(current.format('YYYY-MM-DD'));
      current.add(1, 'day');
    }

    // Get all bookings for the entire month (single query)
    // Note: Using a simpler approach to avoid Firestore range query limitations
    const bookedSlots = await db.collection('bookings')
      .where('professional_id', '==', professionalId)
      .where('status', 'in', ['pending', 'confirmed'])
      .get();

    // Filter bookings by date range on the client side
    const bookingsInRange = [];
    bookedSlots.forEach(doc => {
      const booking = doc.data();
      const bookingDate = moment(booking.date);
      if (bookingDate.isSameOrAfter(startOfMonth, 'day') && bookingDate.isSameOrBefore(endOfMonth, 'day')) {
        bookingsInRange.push(booking);
      }
    });

    // Group bookings by date
    const bookingsByDate = {};
    bookingsInRange.forEach(booking => {
      if (!bookingsByDate[booking.date]) {
        bookingsByDate[booking.date] = [];
      }
      bookingsByDate[booking.date].push(booking.time);
    });

    // Process each date
    const monthAvailability = {};
    const now = moment();
    const isCurrentMonth = startOfMonth.isSame(now, 'month');

    dates.forEach(date => {
      const selectedDate = moment(date);
      const dayOfWeek = selectedDate.day();
      const isToday = selectedDate.isSame(now, 'day');

      // Get availability for this day
      let dayAvailabilitySlots = [];
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayName = dayNames[dayOfWeek];
      
      if (Array.isArray(availabilityData.availability)) {
        // Old structure: array of ranges
        dayAvailabilitySlots = availabilityData.availability.filter(slot => slot.dayOfWeek === dayOfWeek);
      } else if (typeof availabilityData.availability === 'object' && availabilityData.availability[dayName]) {
        // New structure: day-based with time slots
        const daySlots = availabilityData.availability[dayName];
        const timeSlots = [];
        
        // Convert time slots to ranges
        let currentRange = null;
        const sortedTimes = Object.entries(daySlots).sort(([a], [b]) => {
          const timeA = moment(a, 'h:mm A');
          const timeB = moment(b, 'h:mm A');
          return timeA.diff(timeB);
        });
        
        for (const [timeSlot, isAvailable] of sortedTimes) {
          if (isAvailable) {
            const time24 = moment(timeSlot, 'h:mm A').format('HH:mm');
            if (!currentRange) {
              currentRange = { 
                startTime: time24, 
                endTime: moment(time24, 'HH:mm').add(1, 'hour').format('HH:mm') 
              };
            } else {
              const lastEnd = moment(currentRange.endTime, 'HH:mm');
              const currentTime = moment(time24, 'HH:mm');
              // If consecutive, extend the range
              if (currentTime.diff(lastEnd, 'minutes') === 0) {
                currentRange.endTime = moment(time24, 'HH:mm').add(1, 'hour').format('HH:mm');
              } else {
                // Gap found, save current range and start new one
                timeSlots.push(currentRange);
                currentRange = { 
                  startTime: time24, 
                  endTime: moment(time24, 'HH:mm').add(1, 'hour').format('HH:mm') 
                };
              }
            }
          } else if (currentRange) {
            // End current range
            timeSlots.push(currentRange);
            currentRange = null;
          }
        }
        
        // Add final range if exists
        if (currentRange) {
          timeSlots.push(currentRange);
        }
        
        dayAvailabilitySlots = timeSlots;
      }
      
      if (!dayAvailabilitySlots || dayAvailabilitySlots.length === 0) {
        monthAvailability[date] = 'no-availability';
        return;
      }

      // Generate slots for this day
      const slots = [];
      const mergedSlots = mergeOverlappingSlots(dayAvailabilitySlots);
      
      mergedSlots.forEach(dayAvailability => {
        const startTime = moment(dayAvailability.startTime, 'HH:mm');
        const endTime = moment(dayAvailability.endTime, 'HH:mm');
        
        if (!startTime.isValid() || !endTime.isValid()) {
          return;
        }
        
        // Handle overnight ranges
        if (endTime.isBefore(startTime)) {
          const endOfDay = moment('23:59', 'HH:mm');
          const startOfDay = moment('00:00', 'HH:mm');
          
          generateSlotsForRange(startTime, endOfDay, selectedDate, isToday, now, now.clone().add(1, 'hour'), availabilityData.oneHourRate || availabilityData.hourly_rate || 0, slots);
          generateSlotsForRange(startOfDay, endTime, selectedDate, isToday, now, now.clone().add(1, 'hour'), availabilityData.oneHourRate || availabilityData.hourly_rate || 0, slots);
        } else {
          generateSlotsForRange(startTime, endTime, selectedDate, isToday, now, now.clone().add(1, 'hour'), availabilityData.oneHourRate || availabilityData.hourly_rate || 0, slots);
        }
      });

      // Check booked slots for this date
      const bookedTimes = bookingsByDate[date] || [];
      const availableSlots = slots.filter(slot => 
        slot.isAvailable && !bookedTimes.includes(slot.startTime)
      );

      // Determine availability status
      if (availableSlots.length === 0) {
        monthAvailability[date] = 'fully-booked';
      } else {
        monthAvailability[date] = 'available';
      }
    });

    res.json({
      monthAvailability,
      professionalId,
      month: parseInt(month),
      year: parseInt(year),
      hourlyRate: availabilityData.oneHourRate || availabilityData.hourly_rate || 0
    });

  } catch (error) {
    console.error('Get month availability error:', error);
    res.status(500).json({ error: 'Failed to get month availability' });
  }
};

// Get all time slots for a specific date (including booked ones with status)
const getAllSlots = async (req, res) => {
  try {
    const { professionalId, date } = req.params;

    // Validate date format
    if (!moment(date, 'YYYY-MM-DD', true).isValid()) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }

    // Get professional availability
    const availabilityDoc = await db.collection('professional_availability').doc(professionalId).get();
    if (!availabilityDoc.exists) {
      return res.status(404).json({ error: 'Professional availability not found' });
    }

    const availabilityData = availabilityDoc.data();
    
    // Validate availability data structure
    if (!availabilityData || !availabilityData.availability) {
      console.error('Invalid availability data structure:', availabilityData);
      return res.status(500).json({ error: 'Invalid availability data structure' });
    }
    
    const selectedDate = moment(date);
    const dayOfWeek = selectedDate.day(); // 0-6 (Sunday-Saturday)
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[dayOfWeek];

    // Get availability for this day
    let dayAvailabilitySlots = [];
    
    if (Array.isArray(availabilityData.availability)) {
      // Old structure: array of ranges
      dayAvailabilitySlots = availabilityData.availability.filter(slot => slot.dayOfWeek === dayOfWeek);
    } else if (typeof availabilityData.availability === 'object' && availabilityData.availability[dayName]) {
      // New structure: day-based with time slots
      const daySlots = availabilityData.availability[dayName];
      const timeSlots = [];
      
      // Convert time slots to ranges
      let currentRange = null;
      const sortedTimes = Object.entries(daySlots).sort(([a], [b]) => {
        const timeA = moment(a, 'h:mm A');
        const timeB = moment(b, 'h:mm A');
        return timeA.diff(timeB);
      });
      
      // Debugging removed to prevent log flooding
      
      for (const [timeSlot, isAvailable] of sortedTimes) {
        if (isAvailable) {
          const time24 = moment(timeSlot, 'h:mm A').format('HH:mm');
          if (!currentRange) {
            currentRange = { 
              startTime: time24, 
              endTime: moment(time24, 'HH:mm').add(1, 'hour').format('HH:mm') 
            };
          } else {
            const lastEnd = moment(currentRange.endTime, 'HH:mm');
            const currentTime = moment(time24, 'HH:mm');
            // If consecutive, extend the range
            if (currentTime.diff(lastEnd, 'minutes') === 0) {
              currentRange.endTime = moment(time24, 'HH:mm').add(1, 'hour').format('HH:mm');
            } else {
              // Gap found, save current range and start new one
              timeSlots.push(currentRange);
              currentRange = { 
                startTime: time24, 
                endTime: moment(time24, 'HH:mm').add(1, 'hour').format('HH:mm') 
              };
            }
          }
        } else if (currentRange) {
          // End current range
          timeSlots.push(currentRange);
          currentRange = null;
        }
      }
      
      // Add final range if exists
      if (currentRange) {
        timeSlots.push(currentRange);
      }
      
      // Special case: If all 24 hours are available, create one continuous range
      if (timeSlots.length === 1 && timeSlots[0].startTime === '00:00' && timeSlots[0].endTime === '00:00') {
        timeSlots[0] = { startTime: '00:00', endTime: '24:00' };
      }
      
      // Debugging removed to prevent log flooding
      
      dayAvailabilitySlots = timeSlots;
    }
    
    // Debugging removed to prevent log flooding
    
    if (!dayAvailabilitySlots || dayAvailabilitySlots.length === 0) {
      return res.json({ 
        allSlots: [],
        message: 'No availability for this day'
      });
    }

    // Generate all time slots (1-hour intervals) for all availability periods
    const slots = [];
    
    // Check if this is today's date for time filtering
    const isToday = selectedDate.isSame(moment(), 'day');
    const now = moment();
    const tenMinutesFromNow = now.clone().add(10, 'minutes'); // 10-minute buffer for testing
    
    // Process and merge overlapping availability slots
    const mergedSlots = mergeOverlappingSlots(dayAvailabilitySlots);
    
    // Process each merged availability slot for this day
    mergedSlots.forEach(dayAvailability => {
      const startTime = moment(dayAvailability.startTime, 'HH:mm');
      const endTime = moment(dayAvailability.endTime, 'HH:mm');
      
      // Skip invalid time ranges
      if (!startTime.isValid() || !endTime.isValid()) {
        console.warn('Invalid time range:', dayAvailability);
        return;
      }
      
      // Handle overnight ranges (e.g., 23:00 to 01:00)
      if (endTime.isBefore(startTime)) {
        // Split into two ranges: startTime to 24:00 and 00:00 to endTime
        const endOfDay = moment('23:59', 'HH:mm');
        const startOfDay = moment('00:00', 'HH:mm');
        
        // First part: startTime to end of day
        generateSlotsForRange(startTime, endOfDay, selectedDate, isToday, now, tenMinutesFromNow, availabilityData.oneHourRate || availabilityData.hourly_rate, slots);
        
        // Second part: start of day to endTime
        generateSlotsForRange(startOfDay, endTime, selectedDate, isToday, now, tenMinutesFromNow, availabilityData.oneHourRate || availabilityData.hourly_rate, slots);
      } else {
        // Normal range
        generateSlotsForRange(startTime, endTime, selectedDate, isToday, now, tenMinutesFromNow, availabilityData.oneHourRate || availabilityData.hourly_rate, slots);
      }
    });

    // Check which slots are already booked
    const bookedSlots = await db.collection('bookings')
      .where('professional_id', '==', professionalId)
      .where('date', '==', date)
      .where('status', 'in', ['pending', 'confirmed'])
      .get();

    const bookedTimes = [];
    bookedSlots.forEach(doc => {
      const booking = doc.data();
      bookedTimes.push(booking.time);
    });

    // Mark booked slots as unavailable
    const allSlots = slots.map(slot => ({
      ...slot,
      isAvailable: slot.isAvailable && !bookedTimes.includes(slot.startTime)
    }));

    // Only log slot filtering for debugging when needed
    if (process.env.NODE_ENV === 'development' && Math.random() < 0.05) { // Log only 5% of requests
      console.log('🔍 BACKEND SLOT FILTERING:', {
        totalSlots: slots.length,
        bookedTimes: bookedTimes,
        slotsAfterBookingCheck: allSlots.length,
        unavailableSlots: allSlots.filter(slot => !slot.isAvailable),
        pastSlots: allSlots.filter(slot => slot.isPastSlot),
        isToday: isToday
      });
    }

    // Filter out past slots and unavailable slots for today
    const filteredSlots = isToday ? 
      allSlots.filter(slot => !slot.isPastSlot && slot.isAvailable) : 
      allSlots;

    // Only log final filtering for debugging when needed
    if (process.env.NODE_ENV === 'development' && Math.random() < 0.05) { // Log only 5% of requests
      console.log('🔍 BACKEND FINAL FILTERING:', {
        beforeFiltering: allSlots.length,
        afterFiltering: filteredSlots.length,
        filteredOut: allSlots.length - filteredSlots.length,
        finalSlots: filteredSlots.map(slot => ({
          startTime: slot.startTime,
          isAvailable: slot.isAvailable,
          isPastSlot: slot.isPastSlot
        }))
      });
    }

    const responseData = {
      allSlots: filteredSlots,
      hourlyRate: availabilityData.oneHourRate || availabilityData.hourly_rate || 0,
      professionalId,
      date,
      isToday,
      currentTime: now.format('HH:mm'),
      timeFiltering: {
        applied: isToday,
        bufferMinutes: 10,
        filteredOutPastSlots: isToday ? allSlots.filter(slot => slot.isPastSlot).length : 0,
        currentTime: now.format('HH:mm')
      }
    };

    // Only log response data for debugging when needed
    if (process.env.NODE_ENV === 'development' && Math.random() < 0.1) { // Log only 10% of requests
      console.log('🔍 BACKEND RESPONSE DATA:', {
        currentTime: responseData.currentTime,
        hourlyRate: responseData.hourlyRate,
        timeFiltering: responseData.timeFiltering
      });
    }

    res.json(responseData);

  } catch (error) {
    console.error('Get all slots error:', error);
    res.status(500).json({ error: 'Failed to get all slots' });
  }
};

// Update availability
const updateAvailability = async (req, res) => {
  try {
    const { uid } = req.user;
    const { availability, hourlyRate } = req.body;

    // Validate required fields
    if (!availability || !Array.isArray(availability) || !hourlyRate) {
      return res.status(400).json({ error: 'Availability array and hourly rate are required' });
    }

    // Check if user is a verified professional
    const professionalDoc = await db.collection('professionals').doc(uid).get();
    if (!professionalDoc.exists || !professionalDoc.data().isVerified) {
      return res.status(403).json({ error: 'Only verified professionals can update availability' });
    }

    // Update availability document
    const updateData = {
      availability: availability,
      oneHourRate: parseFloat(hourlyRate),
      updated_at: new Date()
    };

    await db.collection('professional_availability').doc(uid).update(updateData);

    res.json({
      message: 'Availability updated successfully',
      availability: updateData
    });

  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ error: 'Failed to update availability' });
  }
};

// Toggle availability status
const toggleAvailability = async (req, res) => {
  try {
    const { uid } = req.user;
    const { isActive } = req.body;

    // Check if user is a verified professional
    const professionalDoc = await db.collection('professionals').doc(uid).get();
    if (!professionalDoc.exists || !professionalDoc.data().isVerified) {
      return res.status(403).json({ error: 'Only verified professionals can toggle availability' });
    }

    // Update availability status
    await db.collection('professional_availability').doc(uid).update({
      is_active: isActive,
      updated_at: new Date()
    });

    res.json({
      message: `Availability ${isActive ? 'activated' : 'deactivated'} successfully`,
      is_active: isActive
    });

  } catch (error) {
    console.error('Toggle availability error:', error);
    res.status(500).json({ error: 'Failed to toggle availability' });
  }
};

// Get current professional's availability
const getCurrentAvailability = async (req, res) => {
  try {
    const { uid } = req.user;

    const availabilityDoc = await db.collection('professional_availability').doc(uid).get();
    
    if (!availabilityDoc.exists) {
      return res.json({
        availability: [],
        oneHourRate: 0,
        is_active: false,
        message: 'No availability set yet'
      });
    }

    const availabilityData = availabilityDoc.data();

    res.json({
      availability: availabilityData.availability || [],
      hourly_rate: availabilityData.oneHourRate || availabilityData.hourly_rate || 0,
      is_active: availabilityData.is_active !== false,
      updated_at: availabilityData.updated_at
    });

  } catch (error) {
    console.error('Get current availability error:', error);
    res.status(500).json({ error: 'Failed to get current availability' });
  }
};

module.exports = {
  setAvailability,
  getAvailability,
  getCurrentAvailability,
  getAvailableSlots,
  getAllSlots,
  getMonthAvailability,
  updateAvailability,
  toggleAvailability
};

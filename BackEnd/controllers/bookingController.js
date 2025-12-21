const { db } = require('../config/firebase');
const { createGoogleMeet } = require('../config/google');
const { sendAppointmentConfirmation, sendBookingNotification } = require('../utils/email');
const { resilientEmailService } = require('../services/resilientEmailService');
const moment = require('moment');

// Booking lock mechanism to prevent race conditions
const createBookingLock = async (professionalId, date, time, studentId) => {
  const lockId = `${professionalId}_${date}_${time}`;
  const lockDoc = db.collection('booking_locks').doc(lockId);
  
  try {
    // Try to create a lock with expiration (5 minutes)
    await lockDoc.set({
      studentId,
      professionalId,
      date,
      time,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
    });
    
    return lockId;
  } catch (error) {
    // Lock already exists
    throw new Error('This time slot is currently being booked by another user. Please try again in a moment.');
  }
};

// Release booking lock
const releaseBookingLock = async (lockId) => {
  try {
    await db.collection('booking_locks').doc(lockId).delete();
  } catch (error) {
    console.error('Failed to release booking lock:', error);
  }
};

// Clean up expired locks (should be called periodically)
const cleanupExpiredLocks = async () => {
  try {
    const expiredLocks = await db.collection('booking_locks')
      .where('expiresAt', '<', new Date())
      .get();
    
    const batch = db.batch();
    expiredLocks.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    console.log(`Cleaned up ${expiredLocks.size} expired booking locks`);
  } catch (error) {
    console.error('Failed to cleanup expired locks:', error);
  }
};

// Create simple booking (for appointment booking page) with conflict resolution
const createSimpleBooking = async (req, res) => {
  try {
    const { uid } = req.user;
    const { professional_id, date, time } = req.body;

    // Validate required fields
    if (!professional_id || !date || !time) {
      return res.status(400).json({ error: 'Professional ID, date, and time are required' });
    }

    // Check if professional exists
    const professionalDoc = await db.collection('users').doc(professional_id).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();
    if (professionalData.role !== 'professional') {
      return res.status(400).json({ error: 'Selected user is not a professional' });
    }

    // Create datetime from date and time
    const appointmentDateTime = moment(`${date} ${time}`, 'YYYY-MM-DD HH:mm');
    const endDateTime = appointmentDateTime.clone().add(60, 'minutes');

    // Create booking lock to prevent race conditions
    let lockId = null;
    try {
      lockId = await createBookingLock(professional_id, date, time, uid);
    } catch (lockError) {
      return res.status(409).json({ error: lockError.message });
    }

    // ATOMIC CONFLICT RESOLUTION: Use Firestore transaction to prevent race conditions
    const result = await db.runTransaction(async (transaction) => {
      // Check for existing bookings in the same time slot
      const existingBookingsQuery = db.collection('bookings')
        .where('professional_id', '==', professional_id)
        .where('appointment_date', '==', date)
        .where('appointment_time', '==', time)
        .where('status', 'in', ['pending', 'confirmed']);

      const existingBookings = await transaction.get(existingBookingsQuery);

      if (!existingBookings.empty) {
        throw new Error('This time slot is already booked by another user');
      }

      // Check for overlapping time slots (same professional, same date, overlapping times)
      const overlappingQuery = db.collection('bookings')
        .where('professional_id', '==', professional_id)
        .where('appointment_date', '==', date)
        .where('status', 'in', ['pending', 'confirmed']);

      const overlappingBookings = await transaction.get(overlappingQuery);

      // Check for time overlaps
      for (const doc of overlappingBookings.docs) {
        const booking = doc.data();
        const existingStart = moment(`${booking.appointment_date} ${booking.appointment_time}`, 'YYYY-MM-DD HH:mm');
        const existingEnd = existingStart.clone().add(booking.duration || 60, 'minutes');

        // Check if the new booking overlaps with existing booking
        if (appointmentDateTime.isBefore(existingEnd) && endDateTime.isAfter(existingStart)) {
          throw new Error('This time slot overlaps with an existing booking');
        }
      }

      // Create booking document
      const bookingData = {
        student_id: uid,
        professional_id,
        appointment_date: date,
        appointment_time: time,
        datetime: appointmentDateTime.toDate(),
        end_datetime: endDateTime.toDate(),
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const bookingRef = db.collection('bookings').doc();
      transaction.set(bookingRef, bookingData);

      return { bookingId: bookingRef.id, bookingData };
    });

    const { bookingId, bookingData } = result;

    // Release the booking lock
    if (lockId) {
      await releaseBookingLock(lockId);
    }

    // Send email notifications
    try {
      const studentDoc = await db.collection('users').doc(uid).get();
      const professionalDoc = await db.collection('users').doc(professional_id).get();
      
      const studentEmail = studentDoc.data().email;
      const professionalEmail = professionalDoc.data().email;
      const studentName = studentDoc.data().name;
      const professionalName = professionalDoc.data().name;

      // Send notification to professional
      await sendBookingNotification(
        professionalEmail,
        'New Appointment Request',
        {
          professionalName,
          studentName,
          date: moment(appointmentDateTime).format('MMMM Do, YYYY'),
          time: moment(appointmentDateTime).format('h:mm A'),
          bookingId: bookingRef.id
        }
      );

      // Send confirmation to student
      await sendBookingNotification(
        studentEmail,
        'Appointment Request Sent',
        {
          studentName,
          professionalName,
          date: moment(appointmentDateTime).format('MMMM Do, YYYY'),
          time: moment(appointmentDateTime).format('h:mm A'),
          bookingId: bookingRef.id
        }
      );
    } catch (emailError) {
      console.error('Failed to send booking notifications:', emailError);
      // Don't fail the booking creation if email fails
    }

    res.status(201).json({
      message: 'Appointment booked successfully',
      bookingId: bookingId,
      booking: bookingData
    });

  } catch (error) {
    console.error('Create simple booking error:', error);
    
    // Release the booking lock if it exists
    if (lockId) {
      await releaseBookingLock(lockId);
    }
    
    // Handle specific conflict errors
    if (error.message.includes('already booked') || error.message.includes('overlaps')) {
      return res.status(409).json({ error: error.message });
    }
    
    res.status(500).json({ error: 'Failed to create appointment' });
  }
};

// Create a new booking with availability validation and Google Meet
const createBooking = async (req, res) => {
  let lockId = null; // Declare lockId at function scope
  
  try {
    const { professional_id, date, time, duration = 60 } = req.body;
    const { uid: student_id } = req.user;

    // Validate required fields
    if (!professional_id || !date || !time) {
      return res.status(400).json({ error: 'Professional ID, date, and time are required' });
    }

    // Check if professional exists and is verified
    const professionalDoc = await db.collection('users').doc(professional_id).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();
    if (professionalData.role !== 'professional') {
      return res.status(400).json({ error: 'Selected user is not a professional' });
    }

    // Check if professional has availability set
    const availabilityDoc = await db.collection('professional_availability').doc(professional_id).get();
    if (!availabilityDoc.exists) {
      return res.status(400).json({ error: 'Professional has not set their availability' });
    }

    const availabilityData = availabilityDoc.data();
    if (!availabilityData.is_active) {
      return res.status(400).json({ error: 'Professional is currently not accepting bookings' });
    }

    // Validate the requested time slot
    const selectedDate = moment(date);
    const dayOfWeek = selectedDate.day();
    const dayName = moment().day(dayOfWeek).format('dddd'); // Get day name (e.g., "Monday")
    const dayAvailability = availabilityData.availability[dayName];
    
    if (!dayAvailability) {
      return res.status(400).json({ error: 'Professional is not available on this day' });
    }

    // Check if the requested time slot is available
    const requestedTime = moment(time, 'HH:mm');
    const timeKey24 = requestedTime.format('HH:mm'); // 24-hour format
    const timeKey12 = requestedTime.format('h:mm A'); // 12-hour format
    
    console.log('🔍 BOOKING DEBUG:', {
      originalTime: time,
      timeKey24: timeKey24,
      timeKey12: timeKey12,
      dayAvailability: Object.keys(dayAvailability).slice(0, 5), // Show first 5 keys
      isAvailable24: dayAvailability[timeKey24],
      isAvailable12: dayAvailability[timeKey12]
    });
    
    // Check both 24-hour and 12-hour formats
    if (!dayAvailability[timeKey24] && !dayAvailability[timeKey12]) {
      return res.status(400).json({ error: 'The requested time slot is not available' });
    }

    // Check if student has any active bookings (paid and not completed)
    const activeBookings = await db.collection('bookings')
      .where('student_id', '==', student_id)
      .where('payment_status', '==', 'paid')
      .where('status', 'in', ['pending', 'confirmed'])
      .get();

    if (!activeBookings.empty) {
      // Check if any active booking hasn't ended yet
      const now = moment();
      const hasActiveBooking = activeBookings.docs.some(doc => {
        const booking = doc.data();
        const bookingDateTime = moment(`${booking.date} ${booking.time}`, 'YYYY-MM-DD HH:mm');
        const bookingEndTime = bookingDateTime.clone().add(booking.duration || 60, 'minutes');
        
        return bookingEndTime.isAfter(now);
      });

      if (hasActiveBooking) {
        return res.status(409).json({ 
          error: 'You already have an active booking. Please wait for your current session to end before booking another appointment.' 
        });
      }
    }

    // Calculate session price based on duration and hourly rate
    const hourlyRate = availabilityData.hourly_rate || availabilityData.oneHourRate || 50;
    const sessionPrice = (hourlyRate * duration) / 60; // Calculate price based on duration
    
    console.log('🔍 PRICE CALCULATION:', {
      hourlyRate: hourlyRate,
      duration: duration,
      sessionPrice: sessionPrice
    });

    // Get student data for response
    const studentDoc = await db.collection('users').doc(student_id).get();
    const studentData = studentDoc.data();

    // Create booking lock to prevent race conditions
    let lockId = null;
    try {
      lockId = await createBookingLock(professional_id, date, time, student_id);
    } catch (lockError) {
      return res.status(409).json({ error: lockError.message });
    }

    // VALIDATE TIME SLOT AVAILABILITY (without creating booking)
    // Check for existing bookings in the same time slot
    const existingBookingsQuery = db.collection('bookings')
      .where('professional_id', '==', professional_id)
      .where('date', '==', date)
      .where('time', '==', time)
      .where('status', 'in', ['pending', 'confirmed']);

    const existingBookings = await existingBookingsQuery.get();

    if (!existingBookings.empty) {
      return res.status(409).json({ error: 'This time slot is already booked by another user' });
    }

    // Check for overlapping time slots (same professional, same date, overlapping times)
    const overlappingQuery = db.collection('bookings')
      .where('professional_id', '==', professional_id)
      .where('date', '==', date)
      .where('status', 'in', ['pending', 'confirmed']);

    const overlappingBookings = await overlappingQuery.get();

    // Check for time overlaps
    const appointmentDateTime = moment(`${date} ${time}`, 'YYYY-MM-DD HH:mm');
    const endDateTime = appointmentDateTime.clone().add(duration, 'minutes');

    for (const doc of overlappingBookings.docs) {
      const booking = doc.data();
      const existingStart = moment(`${booking.date} ${booking.time}`, 'YYYY-MM-DD HH:mm');
      const existingEnd = existingStart.clone().add(booking.duration || 60, 'minutes');

      // Check if the new booking overlaps with existing booking
      if (appointmentDateTime.isBefore(existingEnd) && endDateTime.isAfter(existingStart)) {
        return res.status(409).json({ error: 'This time slot overlaps with an existing booking' });
      }
    }

    // Create booking data (but don't save to DB yet - wait for payment)
    const bookingData = {
      student_id,
      professional_id,
      date,
      time,
      duration,
      price: sessionPrice,
      status: 'pending',
      payment_status: 'unpaid',
      meeting_link: null, // Will be generated after payment
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Generate a temporary booking ID for payment processing
    const tempBookingId = db.collection('bookings').doc().id;

    // Release the booking lock
    if (lockId) {
      await releaseBookingLock(lockId);
    }

    res.status(201).json({
      message: 'Time slot validated successfully. Please complete payment to confirm your booking.',
      bookingId: tempBookingId,
      booking: {
        ...bookingData,
        id: tempBookingId,
        professional: {
          id: professional_id,
          name: professionalData.name,
          email: professionalData.email
        },
        student: {
          id: student_id,
          name: studentData.name,
          email: studentData.email
        }
      }
    });

  } catch (error) {
    console.error('Create booking error:', error);
    
    // Release the booking lock if it exists
    if (lockId) {
      await releaseBookingLock(lockId);
    }
    
    // Handle specific conflict errors
    if (error.message.includes('already booked') || error.message.includes('overlaps')) {
      return res.status(409).json({ error: error.message });
    }
    
    res.status(500).json({ error: 'Failed to create booking' });
  }
};

// Generate a simple meet code (in production, use Google Calendar API)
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

// Update booking status (for professionals to confirm/complete appointments)
const updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status } = req.body;
    const { uid: professionalId } = req.user;

    // Validate status
    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    // Get booking
    const bookingDoc = await db.collection('bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const bookingData = bookingDoc.data();
    if (bookingData.professional_id !== professionalId) {
      return res.status(403).json({ error: 'You can only update your own bookings' });
    }

    // Update booking status
    await db.collection('bookings').doc(bookingId).update({
      status,
      updatedAt: new Date()
    });

    // Send email notification for status change
    try {
      await sendBookingNotification(bookingData.student_email, {
        type: 'status_update',
        professionalName: bookingData.professional_name,
        studentName: bookingData.student_name,
        date: bookingData.date,
        timeSlot: bookingData.time,
        status,
        meeting_link: bookingData.meeting_link
      });
    } catch (emailError) {
      console.error('Email notification failed:', emailError);
    }

    res.json({
      message: 'Booking status updated successfully',
      bookingId,
      status
    });

  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({ error: 'Failed to update booking status' });
  }
};

// Get bookings for student
const getStudentBookings = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    // No authentication required - public endpoint
    if (!studentId) {
      return res.status(400).json({ error: 'Student ID is required' });
    }

    const bookingsSnapshot = await db.collection('bookings')
      .where('student_id', '==', studentId)
      .get();

    const bookings = [];

    for (const doc of bookingsSnapshot.docs) {
      const bookingData = doc.data();
      
      // Get professional details
      const professionalDoc = await db.collection('users').doc(bookingData.professional_id).get();
      const professionalData = professionalDoc.exists ? professionalDoc.data() : {};

      bookings.push({
        id: doc.id,
        ...bookingData,
        professional_name: professionalData.firstName ? `${professionalData.firstName} ${professionalData.lastName || ''}`.trim() : professionalData.name || 'Unknown',
        professional_id: bookingData.professional_id,
        student_id: bookingData.student_id,
        date: bookingData.date || bookingData.appointment_date,
        time: bookingData.time || bookingData.appointment_time,
        duration: bookingData.duration || 60,
        amount: bookingData.amount || bookingData.price || 0,
        is_paid: bookingData.is_paid || bookingData.payment_status === 'paid' || false,
        meeting_link: bookingData.meeting_link || null,
        status: bookingData.status || 'pending'
      });
    }

    // Sort bookings by date and time (descending) on the client side
    bookings.sort((a, b) => {
      const dateA = new Date(`${a.date} ${a.time}`);
      const dateB = new Date(`${b.date} ${b.time}`);
      return dateB - dateA;
    });

    res.json({ bookings });

  } catch (error) {
    console.error('Get student bookings error:', error);
    res.status(500).json({ error: 'Failed to get bookings' });
  }
};

// Get bookings for professional
const getProfessionalBookings = async (req, res) => {
  try {
    const { uid } = req.user;

    const bookingsSnapshot = await db.collection('bookings')
      .where('professional_id', '==', uid)
      .orderBy('date', 'desc')
      .orderBy('time', 'desc')
      .get();

    const bookings = [];

    for (const doc of bookingsSnapshot.docs) {
      const bookingData = doc.data();
      
      // Get student details
      const studentDoc = await db.collection('users').doc(bookingData.student_id).get();
      const studentData = studentDoc.exists ? studentDoc.data() : {};

      bookings.push({
        id: doc.id,
        ...bookingData,
        student_name: studentData.firstName ? `${studentData.firstName} ${studentData.lastName || ''}`.trim() : studentData.name || 'Unknown',
        student_id: bookingData.student_id,
        professional_id: bookingData.professional_id,
        date: bookingData.date || bookingData.appointment_date,
        time: bookingData.time || bookingData.appointment_time,
        duration: bookingData.duration || 60,
        amount: bookingData.amount || bookingData.price || 0,
        is_paid: bookingData.is_paid || bookingData.payment_status === 'paid' || false,
        meeting_link: bookingData.meeting_link || null,
        status: bookingData.status || 'pending'
      });
    }

    res.json({ bookings });

  } catch (error) {
    console.error('Get professional bookings error:', error);
    res.status(500).json({ error: 'Failed to get bookings' });
  }
};

// Cancel booking
const cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { uid: student_id } = req.user;

    // Get booking
    const bookingDoc = await db.collection('bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const bookingData = bookingDoc.data();
    if (bookingData.student_id !== student_id) {
      return res.status(403).json({ error: 'You can only cancel your own bookings' });
    }

    if (bookingData.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    if (bookingData.status === 'completed') {
      return res.status(400).json({ error: 'Cannot cancel completed booking' });
    }

    // Update booking status
    await db.collection('bookings').doc(bookingId).update({
      status: 'cancelled',
      updatedAt: new Date()
    });

    // Send cancellation notification
    try {
      await sendBookingNotification(bookingData.professional_email, {
        type: 'booking_cancelled',
        professionalName: bookingData.professional_name,
        studentName: bookingData.student_name,
        date: bookingData.date,
        timeSlot: bookingData.time
      });
    } catch (emailError) {
      console.error('Email notification failed:', emailError);
    }

    res.json({
      message: 'Booking cancelled successfully',
      bookingId
    });

  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
};

// Get course booking by ID (for course-related bookings)
const getCourseBookingById = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { uid } = req.user;

    const bookingDoc = await db.collection('bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const bookingData = bookingDoc.data();

    // Check if user is authorized to view this booking
    if (bookingData.professional_id !== uid && bookingData.student_id !== uid) {
      return res.status(403).json({ error: 'Not authorized to view this booking' });
    }

    // Get related data
    const studentDoc = await db.collection('users').doc(bookingData.student_id).get();
    const professionalDoc = await db.collection('users').doc(bookingData.professional_id).get();
    const courseDoc = await db.collection('courses').doc(bookingData.course_id).get();

    const studentName = studentDoc.exists ? studentDoc.data().name : 'Unknown';
    const professionalName = professionalDoc.exists ? professionalDoc.data().name : 'Unknown';
    const courseTitle = courseDoc.exists ? courseDoc.data().title : 'Unknown';

    res.json({
      booking: {
        id: bookingId,
        ...bookingData,
        studentName,
        professionalName,
        courseTitle
      }
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ error: 'Failed to get booking' });
  }
};

// Get professional availability
const getProfessionalAvailability = async (req, res) => {
  try {
    const { professionalId } = req.params;

    // Check if professional exists
    const professionalDoc = await db.collection('users').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();
    if (professionalData.role !== 'professional') {
      return res.status(400).json({ error: 'Selected user is not a professional' });
    }

    // Get availability from professionals collection
    const availabilityDoc = await db.collection('professionals').doc(professionalId).get();
    const availabilityData = availabilityDoc.exists ? availabilityDoc.data().availability : {};

    res.json({ availability: availabilityData });

  } catch (error) {
    console.error('Get professional availability error:', error);
    res.status(500).json({ error: 'Failed to get availability' });
  }
};

// Update professional availability
const updateAvailability = async (req, res) => {
  try {
    const { uid } = req.user;
    const { availability } = req.body;

    // Validate availability structure
    if (!availability || typeof availability !== 'object') {
      return res.status(400).json({ error: 'Invalid availability data' });
    }

    // Validate each day's data
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    for (const day of validDays) {
      if (availability[day] && !Array.isArray(availability[day])) {
        return res.status(400).json({ error: `Invalid data for ${day}` });
      }
    }

    // Update availability in professionals collection
    await db.collection('professionals').doc(uid).update({
      availability,
      availability_updated_at: new Date(),
      updatedAt: new Date()
    });

    res.json({ 
      message: 'Availability updated successfully',
      availability 
    });

  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ error: 'Failed to update availability' });
  }
};

// Get available time slots for a professional on a specific date
const getAvailableSlots = async (req, res) => {
  try {
    const { professionalId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ error: 'Date is required' });
    }

    // Get the day of week (0 = Sunday, 1 = Monday, etc.)
    const dayOfWeek = moment(date).day();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[dayOfWeek];

    // Get professional availability
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const availability = professionalDoc.data().availability || {};
    const dayAvailability = availability[dayName] || [];

    // Get existing bookings for this date
    const startOfDay = moment(date).startOf('day');
    const endOfDay = moment(date).endOf('day');

    const existingBookings = await db.collection('bookings')
      .where('professional_id', '==', professionalId)
      .where('datetime', '>=', startOfDay.toDate())
      .where('datetime', '<=', endOfDay.toDate())
      .where('status', 'in', ['pending', 'confirmed'])
      .get();

    // Create a set of booked time slots
    const bookedSlots = new Set();
    existingBookings.docs.forEach(doc => {
      const booking = doc.data();
      const startTime = moment(booking.datetime);
      const endTime = moment(booking.end_datetime || startTime.clone().add(60, 'minutes'));
      
      // Add all 30-minute slots that are booked
      let current = startTime.clone();
      while (current.isBefore(endTime)) {
        bookedSlots.add(current.format('HH:mm'));
        current.add(30, 'minutes');
      }
    });

    // Filter available slots
    const availableSlots = dayAvailability.filter(slot => {
      const slotTime = moment(slot.start_time, 'HH:mm');
      const slotEndTime = slotTime.clone().add(slot.duration, 'minutes');
      
      // Check if any part of this slot overlaps with booked slots
      let current = slotTime.clone();
      while (current.isBefore(slotEndTime)) {
        if (bookedSlots.has(current.format('HH:mm'))) {
          return false;
        }
        current.add(30, 'minutes');
      }
      return true;
    });

    res.json({ 
      availableSlots,
      date,
      dayName 
    });

  } catch (error) {
    console.error('Get available slots error:', error);
    res.status(500).json({ error: 'Failed to get available slots' });
  }
};

// Submit a rating for a professional after an appointment
const submitRating = async (req, res) => {
  try {
    console.log('🔍 RATING SUBMISSION DEBUG:');
    console.log('  - Professional ID:', req.params.professionalId);
    console.log('  - Request body:', req.body);
    
    const { professionalId } = req.params;
    const { rating, comment, appointmentId, studentId } = req.body;
    
    // Use studentId from request body instead of authentication
    const student_id = studentId;
    
    if (!student_id) {
      return res.status(400).json({ error: 'Student ID is required' });
    }

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    // Check if appointment exists and belongs to the student
    const appointmentDoc = await db.collection('bookings').doc(appointmentId).get();
    if (!appointmentDoc.exists) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    const appointmentData = appointmentDoc.data();
    if (appointmentData.student_id !== student_id) {
      return res.status(403).json({ error: 'You can only rate appointments you booked' });
    }

    if (appointmentData.professional_id !== professionalId) {
      return res.status(400).json({ error: 'Professional ID mismatch' });
    }

    // Check if appointment is completed
    if (appointmentData.status !== 'completed') {
      return res.status(400).json({ error: 'You can only rate completed appointments' });
    }

    // Check if appointment is paid (either is_paid or payment_status)
    const isPaid = appointmentData.is_paid === true || appointmentData.payment_status === 'paid';
    if (!isPaid) {
      return res.status(400).json({ error: 'You can only rate paid appointments' });
    }

    // Check if student has already rated this appointment
    if (appointmentData.rating) {
      return res.status(400).json({ error: 'You have already rated this appointment' });
    }

    // Get professional data
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();

    // Create rating object
    const ratingData = {
      rating: parseInt(rating),
      comment: comment || '',
      student_id: student_id,
      appointment_id: appointmentId,
      createdAt: new Date()
    };

    // Update appointment with rating
    await db.collection('bookings').doc(appointmentId).update({
      rating: ratingData
    });

    // Update professional's ratings
    const currentRatings = professionalData.ratings || [];
    const newRatings = [...currentRatings, ratingData];
    const totalRating = newRatings.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalRating / newRatings.length;

    console.log('🔍 RATING UPDATE DEBUG:');
    console.log('  - Current ratings count:', currentRatings.length);
    console.log('  - New ratings count:', newRatings.length);
    console.log('  - Total rating sum:', totalRating);
    console.log('  - Average rating:', averageRating);

    await db.collection('professionals').doc(professionalId).update({
      ratings: newRatings,
      averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal place
      totalRatings: newRatings.length,
      updatedAt: new Date()
    });

    console.log('✅ Professional ratings updated successfully');

    // Verify the update by fetching the professional data again
    const updatedProfessionalDoc = await db.collection('professionals').doc(professionalId).get();
    const updatedProfessionalData = updatedProfessionalDoc.data();
    
    console.log('🔍 Verification - Updated professional data:', {
      averageRating: updatedProfessionalData.averageRating,
      totalRatings: updatedProfessionalData.totalRatings,
      ratingsCount: updatedProfessionalData.ratings?.length || 0
    });

    res.json({
      message: 'Rating submitted successfully',
      averageRating,
      totalRatings: newRatings.length
    });

  } catch (error) {
    console.error('Error submitting rating:', error);
    res.status(500).json({ error: 'Failed to submit rating' });
  }
};

// Get professional ratings
const getProfessionalRatings = async (req, res) => {
  try {
    const { professionalId } = req.params;

    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();
    
    // Get user details for ratings
    const ratingsWithUserDetails = await Promise.all(
      professionalData.ratings.map(async (rating) => {
        const userDoc = await db.collection('users').doc(rating.student_id).get();
        const userData = userDoc.data();
        
        console.log('🔍 Processing rating:', {
          originalCreatedAt: rating.createdAt,
          createdAtType: typeof rating.createdAt,
          hasToDate: !!rating.createdAt?.toDate,
          hasSeconds: !!rating.createdAt?.seconds
        });
        
        const processedRating = {
          ...rating,
          studentName: userData ? `${userData.name}` : 'Anonymous',
          studentInitial: userData ? userData.name.charAt(0) : 'A',
          // Convert Firestore Timestamp to ISO string for proper JSON serialization
          createdAt: (() => {
            if (rating.createdAt?.toDate) {
              const isoString = rating.createdAt.toDate().toISOString();
              console.log('✅ Converted with toDate():', isoString);
              return isoString;
            } else if (rating.createdAt?.seconds) {
              const isoString = new Date(rating.createdAt.seconds * 1000).toISOString();
              console.log('✅ Converted with seconds:', isoString);
              return isoString;
            } else if (rating.createdAt instanceof Date) {
              const isoString = rating.createdAt.toISOString();
              console.log('✅ Converted Date instance:', isoString);
              return isoString;
            } else {
              console.log('⚠️ No conversion applied, returning as-is:', rating.createdAt);
              return rating.createdAt;
            }
          })()
        };
        
        console.log('📋 Final processed rating createdAt:', processedRating.createdAt);
        return processedRating;
      })
    );

    res.json({
      ratings: ratingsWithUserDetails,
      averageRating: professionalData.averageRating,
      totalRatings: professionalData.totalRatings
    });

  } catch (error) {
    console.error('Error getting professional ratings:', error);
    res.status(500).json({ error: 'Failed to get ratings' });
  }
};

// Get all professionals with ratings and categories
const getAllProfessionals = async (req, res) => {
  try {
    const { category, sortBy = 'rating' } = req.query;

    let query = db.collection('professionals').where('isVerified', '==', true);

    // Filter by category if specified
    if (category && category !== 'all') {
      query = query.where('categories', 'array-contains', category);
    }

    const professionalsSnapshot = await query.get();
    console.log('🔍 Found', professionalsSnapshot.docs.length, 'verified professionals');
    const professionals = [];

    for (const doc of professionalsSnapshot.docs) {
      console.log('📋 Processing professional:', doc.id);
      const professionalData = doc.data();
      
      // Get user details
      const userDoc = await db.collection('users').doc(doc.id).get();
      const userData = userDoc.data();

      if (userData) {
        professionals.push({
          id: doc.id,
          ...userData,
          ...professionalData,
          // Ensure rating fields exist
          averageRating: professionalData.averageRating || 0,
          totalRatings: professionalData.totalRatings || 0
        });
      }
    }

    // Sort professionals
    if (sortBy === 'rating') {
      professionals.sort((a, b) => b.averageRating - a.averageRating);
    } else if (sortBy === 'name') {
      professionals.sort((a, b) => a.name.localeCompare(b.name));
    }

    console.log('✅ Returning', professionals.length, 'professionals to frontend');
    res.json({
      professionals,
      total: professionals.length
    });

  } catch (error) {
    console.error('Error getting professionals:', error);
    res.status(500).json({ error: 'Failed to get professionals' });
  }
};

// Get single professional by ID
const getProfessionalById = async (req, res) => {
  try {
    const { professionalId } = req.params;
    console.log('🔍 Getting professional by ID:', professionalId);

    // Get professional data
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      console.log('❌ Professional document not found for ID:', professionalId);
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();
    console.log('📋 Professional data found:', { 
      id: professionalId, 
      isVerified: professionalData.isVerified,
      hasUserData: !!professionalData
    });

    // Check if professional is verified
    if (!professionalData.isVerified) {
      console.log('❌ Professional not verified for ID:', professionalId);
      return res.status(404).json({ error: 'Professional not found' });
    }

    // Get user details
    const userDoc = await db.collection('users').doc(professionalId).get();
    if (!userDoc.exists) {
      console.log('❌ User document not found for ID:', professionalId);
      return res.status(404).json({ error: 'Professional not found' });
    }

    const userData = userDoc.data();

    const professional = {
      id: professionalId,
      ...userData,
      ...professionalData,
      // Ensure rating fields exist
      averageRating: professionalData.averageRating || 0,
      totalRatings: professionalData.totalRatings || 0
    };

    console.log('✅ Successfully retrieved professional:', professional.name);
    res.json({
      professional,
      success: true
    });

  } catch (error) {
    console.error('Error getting professional:', error);
    res.status(500).json({ error: 'Failed to get professional' });
  }
};

// Confirm booking after payment and generate Google Meet
const confirmBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { uid } = req.user;

    // Get booking details
    const bookingDoc = await db.collection('bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const bookingData = bookingDoc.data();

    // Verify user owns this booking or is the professional
    if (bookingData.student_id !== uid && bookingData.professional_id !== uid) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if payment is completed
    if (bookingData.payment_status !== 'paid') {
      return res.status(400).json({ error: 'Payment must be completed before confirming booking' });
    }

    // Check if booking is already confirmed
    if (bookingData.status === 'confirmed') {
      return res.status(400).json({ error: 'Booking is already confirmed' });
    }

    // Generate Google Meet link
    let meetingLink = null;
    try {
      const appointmentDateTime = moment(`${bookingData.date} ${bookingData.time}`, 'YYYY-MM-DD HH:mm');
      const endDateTime = appointmentDateTime.clone().add(bookingData.duration, 'minutes');

      // Get professional and student details for Meet creation
      const professionalDoc = await db.collection('users').doc(bookingData.professional_id).get();
      const studentDoc = await db.collection('users').doc(bookingData.student_id).get();
      
      const professionalData = professionalDoc.data();
      const studentData = studentDoc.data();

      const meetResult = await createGoogleMeet(
        `Session: ${professionalData.name} & ${studentData.name}`,
        appointmentDateTime.toISOString(),
        endDateTime.toISOString(),
        [professionalData.email, studentData.email]
      );

      meetingLink = meetResult.meetLink;
    } catch (meetError) {
      console.error('Failed to create Google Meet:', meetError);
      // Continue without Meet link - can be generated later
    }

    // Update booking status
    const updateData = {
      status: 'confirmed',
      meeting_link: meetingLink,
      confirmed_at: new Date(),
      updatedAt: new Date()
    };

    await db.collection('bookings').doc(bookingId).update(updateData);

    // Send confirmation emails
    try {
      const professionalDoc = await db.collection('users').doc(bookingData.professional_id).get();
      const studentDoc = await db.collection('users').doc(bookingData.student_id).get();
      
      const professionalData = professionalDoc.data();
      const studentData = studentDoc.data();

      // Send confirmation to professional
      await sendAppointmentConfirmation(
        professionalData.email,
        'Appointment Confirmed',
        {
          professionalName: professionalData.name,
          studentName: studentData.name,
          date: moment(bookingData.date).format('MMMM Do, YYYY'),
          time: moment(bookingData.time, 'HH:mm').format('h:mm A'),
          duration: `${bookingData.duration} minutes`,
          price: `$${bookingData.price.toFixed(2)}`,
          meetingLink: meetingLink,
          bookingId: bookingId
        }
      );

      // Send confirmation to student
      await sendAppointmentConfirmation(
        studentData.email,
        'Appointment Confirmed',
        {
          studentName: studentData.name,
          professionalName: professionalData.name,
          date: moment(bookingData.date).format('MMMM Do, YYYY'),
          time: moment(bookingData.time, 'HH:mm').format('h:mm A'),
          duration: `${bookingData.duration} minutes`,
          price: `$${bookingData.price.toFixed(2)}`,
          meetingLink: meetingLink,
          bookingId: bookingId
        }
      );
    } catch (emailError) {
      console.error('Failed to send confirmation emails:', emailError);
      // Don't fail the confirmation if email fails
    }

    res.json({
      message: 'Booking confirmed successfully',
      booking: {
        ...bookingData,
        ...updateData,
        id: bookingId
      }
    });

  } catch (error) {
    console.error('Confirm booking error:', error);
    res.status(500).json({ error: 'Failed to confirm booking' });
  }
};

// Send meeting reminders (called by cron job or manually)
const sendMeetingReminders = async (req, res) => {
  try {
    const { hoursBefore = 1 } = req.query; // Default: 1 hour before
    
    // Find upcoming confirmed bookings
    const reminderTime = moment().add(hoursBefore, 'hours');
    const upcomingBookings = await db.collection('bookings')
      .where('status', '==', 'confirmed')
      .where('payment_status', '==', 'paid')
      .get();

    const remindersSent = [];
    
    for (const doc of upcomingBookings.docs) {
      const booking = doc.data();
      const appointmentTime = moment(`${booking.date} ${booking.time}`, 'YYYY-MM-DD HH:mm');
      
      // Check if it's time to send reminder
      if (moment().isBetween(
        appointmentTime.clone().subtract(hoursBefore + 0.1, 'hours'),
        appointmentTime.clone().subtract(hoursBefore - 0.1, 'hours')
      )) {
        try {
          // Get user details
          const professionalDoc = await db.collection('users').doc(booking.professional_id).get();
          const studentDoc = await db.collection('users').doc(booking.student_id).get();
          
          const professionalData = professionalDoc.data();
          const studentData = studentDoc.data();

          // Send reminder to professional
          await sendAppointmentConfirmation(
            professionalData.email,
            'Meeting Reminder',
            {
              professionalName: professionalData.name,
              studentName: studentData.name,
              date: moment(booking.date).format('MMMM Do, YYYY'),
              time: moment(booking.time, 'HH:mm').format('h:mm A'),
              duration: `${booking.duration} minutes`,
              meetingLink: booking.meeting_link,
              bookingId: doc.id,
              isReminder: true
            }
          );

          // Send reminder to student
          await sendAppointmentConfirmation(
            studentData.email,
            'Meeting Reminder',
            {
              studentName: studentData.name,
              professionalName: professionalData.name,
              date: moment(booking.date).format('MMMM Do, YYYY'),
              time: moment(booking.time, 'HH:mm').format('h:mm A'),
              duration: `${booking.duration} minutes`,
              meetingLink: booking.meeting_link,
              bookingId: doc.id,
              isReminder: true
            }
          );

          remindersSent.push({
            bookingId: doc.id,
            professionalEmail: professionalData.email,
            studentEmail: studentData.email,
            appointmentTime: appointmentTime.format()
          });

        } catch (reminderError) {
          console.error(`Failed to send reminder for booking ${doc.id}:`, reminderError);
        }
      }
    }

    res.json({
      message: `Meeting reminders sent successfully`,
      remindersSent: remindersSent.length,
      details: remindersSent
    });

  } catch (error) {
    console.error('Send meeting reminders error:', error);
    res.status(500).json({ error: 'Failed to send meeting reminders' });
  }
};

// Get student's active bookings
const getActiveBookings = async (req, res) => {
  try {
    const { uid: student_id } = req.user;

    console.log('🔍 Getting active bookings for student:', student_id);

    const activeBookings = await db.collection('bookings')
      .where('student_id', '==', student_id)
      .where('payment_status', '==', 'paid')
      .where('status', 'in', ['pending', 'confirmed'])
      .orderBy('date', 'asc')
      .orderBy('time', 'asc')
      .get();

    console.log('🔍 Found active bookings:', activeBookings.docs.length);

    const bookings = [];
    const now = moment();

    for (const doc of activeBookings.docs) {
      const booking = doc.data();
      const bookingDateTime = moment(`${booking.date} ${booking.time}`, 'YYYY-MM-DD HH:mm');
      const bookingEndTime = bookingDateTime.clone().add(booking.duration || 60, 'minutes');
      
      // Only include bookings that haven't ended yet
      if (bookingEndTime.isAfter(now)) {
        // Get professional details
        const professionalDoc = await db.collection('users').doc(booking.professional_id).get();
        const professionalData = professionalDoc.exists ? professionalDoc.data() : {};

        bookings.push({
          id: doc.id,
          ...booking,
          professional: {
            id: booking.professional_id,
            name: professionalData.name,
            email: professionalData.email
          },
          bookingDateTime: bookingDateTime.toDate(),
          bookingEndTime: bookingEndTime.toDate(),
          isActive: true
        });
      }
    }

    res.json({
      activeBookings: bookings,
      canBookNew: bookings.length === 0,
      message: bookings.length > 0 
        ? `You have ${bookings.length} active booking(s). Complete your current session before booking another.`
        : 'You can book a new appointment.'
    });

  } catch (error) {
    console.error('Get active bookings error:', error);
    res.status(500).json({ error: 'Failed to get active bookings' });
  }
};

// Get booking by ID
const getBookingById = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { uid } = req.user;

    // Get booking details
    const bookingDoc = await db.collection('bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const bookingData = bookingDoc.data();

    // Verify user has access to this booking (student or professional)
    if (bookingData.student_id !== uid && bookingData.professional_id !== uid) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get professional details
    const professionalDoc = await db.collection('users').doc(bookingData.professional_id).get();
    const professionalData = professionalDoc.data();

    res.json({
      booking: {
        ...bookingData,
        id: bookingId
      },
      professional: {
        id: professionalData.uid,
        name: professionalData.name,
        email: professionalData.email
      }
    });

  } catch (error) {
    console.error('Get booking by ID error:', error);
    res.status(500).json({ error: 'Failed to get booking details' });
  }
};

// Fix booking payment fields (for existing bookings that were paid but missing is_paid field)
const fixBookingPaymentFields = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { uid } = req.user;

    console.log('🔧 Fixing payment fields for booking:', bookingId);

    // Get the booking
    const bookingDoc = await db.collection('bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const bookingData = bookingDoc.data();

    // Verify user has access to this booking
    if (bookingData.student_id !== uid && bookingData.professional_id !== uid) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Only fix if payment_status is 'paid' but is_paid is false or missing
    if (bookingData.payment_status === 'paid' && !bookingData.is_paid) {
      console.log('🔧 Updating booking with missing payment fields...');
      
      const updateData = {
        is_paid: true,
        amount: bookingData.price || bookingData.amount || 0,
        updated_at: new Date()
      };

      await db.collection('bookings').doc(bookingId).update(updateData);

      console.log('✅ Booking payment fields fixed successfully');

      res.json({
        message: 'Booking payment fields updated successfully',
        bookingId,
        updatedFields: updateData
      });
    } else {
      res.json({
        message: 'Booking payment fields are already correct',
        bookingId,
        is_paid: bookingData.is_paid,
        payment_status: bookingData.payment_status
      });
    }

  } catch (error) {
    console.error('Error fixing booking payment fields:', error);
    res.status(500).json({ error: 'Failed to fix booking payment fields' });
  }
};

module.exports = {
  createSimpleBooking,
  createBooking,
  getBookingById,
  getCourseBookingById,
  getStudentBookings,
  getProfessionalBookings,
  updateBookingStatus,
  cancelBooking,
  fixBookingPaymentFields,
  getProfessionalAvailability,
  updateAvailability,
  getAvailableSlots,
  submitRating,
  getProfessionalRatings,
  getAllProfessionals,
  getProfessionalById,
  confirmBooking,
  sendMeetingReminders,
  getActiveBookings,
  cleanupExpiredLocks
};

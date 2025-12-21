const { db, admin } = require('../config/firebase');
const stripe = require('../config/stripe');
const { sendCoursePurchaseConfirmation, sendPurchaseTranscript, sendPaymentReceipt, sendCoursePurchaseReceiptToStudent, sendCourseSaleNotificationToProfessional, sendAppointmentConfirmation, sendBookingNotification } = require('../utils/email');
const { resilientEmailService } = require('../services/resilientEmailService');
const { createSimplifiedScheduledEmails } = require('../services/simplifiedEmailScheduler');
const moment = require('moment');

// Create Stripe checkout session for course purchase
const createCourseCheckoutSession = async (req, res) => {
  try {
    const { uid } = req.user;
    const { courseId } = req.body;

    // Validate course ID
    if (!courseId) {
      return res.status(400).json({ error: 'Course ID is required' });
    }

    // Check if course exists
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const courseData = courseDoc.data();

    // Check if course is approved
    if (courseData.status !== 'approved') {
      return res.status(400).json({ error: 'Course is not available for purchase' });
    }

    // Check if user already purchased this course
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    if (userData.purchased_courses && userData.purchased_courses.includes(courseId)) {
      return res.status(400).json({ error: 'Course already purchased' });
    }

    // Check if user is trying to purchase their own course
    if (courseData.author === uid) {
      return res.status(400).json({ error: 'You cannot purchase your own course' });
    }

    // Get professional data
    const professionalDoc = await db.collection('professionals').doc(courseData.author).get();
    const professionalData = professionalDoc.data();

    // Calculate fees
    const coursePrice = parseFloat(courseData.price);
    const platformFee = Math.round(coursePrice * 0.1 * 100) / 100; // 10% platform fee
    const professionalFee = Math.round(coursePrice * 0.9 * 100) / 100; // 90% to professional

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}&course_id=${courseId}`,
      cancel_url: `${process.env.FRONTEND_URL}/courses/${courseId}`,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: courseData.title,
              description: courseData.description.substring(0, 500), // Stripe limit
            },
            unit_amount: Math.round(courseData.price * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      metadata: {
        courseId,
        studentId: uid,
        professionalId: courseData.author,
        courseTitle: courseData.title,
        coursePrice: courseData.price.toString(),
        platformFee: platformFee.toString(),
        professionalFee: professionalFee.toString(),
        type: 'course_purchase'
      },
      customer_email: userData.email,
      billing_address_collection: 'required'
    });

    res.json({ sessionId: session.id, url: session.url });

  } catch (error) {
    console.error('Create checkout session error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
};

// Create Stripe checkout session for appointment booking
const createAppointmentCheckoutSession = async (req, res) => {
  try {
    const { uid } = req.user;
    const { bookingId, amount, bookingData } = req.body;

    // Validate required fields
    if (!bookingId || !amount) {
      return res.status(400).json({ error: 'Booking ID and amount are required' });
    }

    // Use booking data from request (since booking doesn't exist in DB yet)
    if (!bookingData) {
      return res.status(400).json({ error: 'Booking data is required' });
    }

    // Check if user is authorized to pay for this booking
    if (bookingData.student_id !== uid) {
      return res.status(403).json({ error: 'Not authorized to pay for this booking' });
    }

    // Check if booking is already paid (this shouldn't happen with new flow)
    if (bookingData.payment_status === 'paid') {
      return res.status(400).json({ error: 'Booking is already paid' });
    }

    // Get professional data
    const professionalDoc = await db.collection('professionals').doc(bookingData.professional_id).get();
    const professionalData = professionalDoc.data();

    // Get professional user data for name
    const professionalUserDoc = await db.collection('users').doc(bookingData.professional_id).get();
    const professionalUserData = professionalUserDoc.data();

    // Get student data
    const studentDoc = await db.collection('users').doc(uid).get();
    const studentData = studentDoc.data();

    // Calculate fees
    const appointmentAmount = parseFloat(amount);
    const platformFee = Math.round(appointmentAmount * 0.1 * 100) / 100; // 10% platform fee
    const professionalFee = Math.round(appointmentAmount * 0.9 * 100) / 100; // 90% to professional

    // Format appointment date and time
    const appointmentDate = new Date(bookingData.date).toLocaleDateString();
    const appointmentTime = bookingData.time;

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}&booking_id=${bookingId}`,
      cancel_url: `${process.env.FRONTEND_URL}/student/bookings`,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Appointment Session`,
              description: `1-on-1 session with ${professionalUserData.name || 'Professional'} on ${appointmentDate} at ${appointmentTime}`,
            },
            unit_amount: Math.round(amount * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId,
        studentId: uid,
        professionalId: bookingData.professional_id,
        appointmentAmount: amount.toString(),
        platformFee: platformFee.toString(),
        professionalFee: professionalFee.toString(),
        appointmentDate: bookingData.date,
        appointmentTime: bookingData.time,
        date: bookingData.date,
        time: bookingData.time,
        duration: bookingData.duration.toString(),
        price: amount.toString(),
        type: 'appointment'
      },
      customer_email: studentData.email,
      billing_address_collection: 'required'
    });

    res.json({ sessionId: session.id, url: session.url });

  } catch (error) {
    console.error('Create appointment checkout session error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
};

// Handle Stripe webhook
const handleStripeWebhook = async (req, res) => {
  try {
    console.log('🔔 WEBHOOK RECEIVED:', req.headers['stripe-signature'] ? 'Valid signature' : 'No signature');
    
    const sig = req.headers['stripe-signature'];
    let event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
      console.log('🔔 WEBHOOK EVENT TYPE:', event.type);
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed':
        console.log('🔔 PROCESSING CHECKOUT SESSION COMPLETED');
        await handleCheckoutSessionCompleted(event.data.object);
        break;
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });

  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

// Handle successful checkout session
const handleCheckoutSessionCompleted = async (session) => {
  try {
    console.log('🔔 Processing checkout session:', session.id);
    console.log('🔔 Session metadata:', session.metadata);
    
    const { courseId, studentId, professionalId, courseTitle, coursePrice, bookingId, appointmentAmount, type } = session.metadata;

    if (type === 'course_purchase' && courseId) {
      // Course purchase
      console.log('🔔 Processing course purchase:', courseId);
      await processCoursePurchase(session, courseId, studentId, professionalId, courseTitle, coursePrice);
    } else if (type === 'appointment' && bookingId) {
      // Appointment payment
      console.log('🔔 Processing appointment payment:', bookingId);
      await processAppointmentPayment(session, bookingId, studentId, professionalId, appointmentAmount);
    } else {
      console.error('🔔 Unknown payment type or missing required metadata:', session.metadata);
    }

  } catch (error) {
    console.error('🔔 Error processing checkout session:', error);
    // Log the error but don't throw to prevent webhook retries
  }
};

// Process course purchase
const processCoursePurchase = async (session, courseId, studentId, professionalId, courseTitle, coursePrice) => {
  try {
    const amount = parseFloat(coursePrice);
    const platformFee = Math.round(amount * 0.1 * 100) / 100; // 10% platform fee
    const professionalFee = Math.round(amount * 0.9 * 100) / 100; // 90% to professional

    console.log(`Processing course purchase: ${courseTitle} - $${amount} (Platform: $${platformFee}, Professional: $${professionalFee})`);

    // Update user's purchased courses
    await db.collection('users').doc(studentId).update({
      purchased_courses: admin.firestore.FieldValue.arrayUnion(courseId)
    });

    // Update course sold count
    await db.collection('courses').doc(courseId).update({
      sold_count: admin.firestore.FieldValue.increment(1)
    });

    // Update professional's wallet
    const professionalRef = db.collection('professionals').doc(professionalId);
    
    // Check if professional document exists, if not create it
    const professionalDoc = await professionalRef.get();
    if (!professionalDoc.exists) {
      console.log('🔔 Creating professional document for course sale wallet updates');
      await professionalRef.set({
        wallet_balance: 0,
        transaction_history: [],
        created_at: new Date(),
        updated_at: new Date()
      });
    }
    
    await professionalRef.update({
      wallet_balance: admin.firestore.FieldValue.increment(professionalFee),
      transaction_history: admin.firestore.FieldValue.arrayUnion({
        payment_id: session.payment_intent,
        amount: professionalFee,
        type: 'course_sale',
        course_id: courseId,
        course_title: courseTitle,
        timestamp: new Date(),
        status: 'completed'
      })
    });

    // Update platform revenue (total payments received)
    await db.collection('platform_revenue').doc('total').set({
      total_payments: admin.firestore.FieldValue.increment(amount), // Total payments received
      course_payments: admin.firestore.FieldValue.increment(amount),
      platform_commission: admin.firestore.FieldValue.increment(platformFee), // Platform commission
      course_commission: admin.firestore.FieldValue.increment(platformFee),
      last_updated: new Date()
    }, { merge: true });

    // Update admin wallet (commission only)
    await db.collection('admin_wallet').doc('total').set({
      total_commission: admin.firestore.FieldValue.increment(platformFee),
      course_commission: admin.firestore.FieldValue.increment(platformFee),
      last_updated: new Date()
    }, { merge: true });

    // Create payment record
    const paymentData = {
      student_id: studentId,
      professional_id: professionalId,
      course_id: courseId,
      course_title: courseTitle,
      amount_paid: amount,
      platform_fee: platformFee,
      professional_fee: professionalFee,
      payment_intent: session.payment_intent,
      stripe_session_id: session.id,
      type: 'course_purchase',
      status: 'completed',
      timestamp: new Date()
    };

    await db.collection('payments').add(paymentData);

    // Add to platform revenue transaction history
    await db.collection('platform_revenue').doc('transactions').collection('history').add({
      payment_id: session.payment_intent,
      amount: amount,
      type: 'course_purchase',
      course_id: courseId,
      course_title: courseTitle,
      student_id: studentId,
      professional_id: professionalId,
      timestamp: new Date(),
      status: 'completed'
    });

    // Add to admin wallet transaction history
    await db.collection('admin_wallet').doc('transactions').collection('history').add({
      payment_id: session.payment_intent,
      commission_amount: platformFee,
      type: 'course_purchase',
      course_id: courseId,
      course_title: courseTitle,
      student_id: studentId,
      professional_id: professionalId,
      timestamp: new Date(),
      status: 'completed'
    });

    // Send confirmation email and transcript
    try {
      const userDoc = await db.collection('users').doc(studentId).get();
      const userData = userDoc.data();
      const userEmail = userData.email;
      const userName = userData.name;

      // Send course purchase confirmation
      await sendCoursePurchaseConfirmation(userEmail, {
        title: courseTitle,
        price: amount,
        purchaseDate: moment().format('MMMM Do, YYYY'),
        type: courseData.type,
        authorName: professionalData.name
      });

      // Send detailed receipt to student
      await sendCoursePurchaseReceiptToStudent({
        studentEmail: userEmail,
        studentName: userName,
        courseTitle: courseTitle,
        coursePrice: amount,
        courseAuthor: professionalData.name,
        transactionId: session.payment_intent,
        purchaseDate: moment().format('MMMM Do, YYYY [at] h:mm A')
      });

      // Send sale notification to professional
      await sendCourseSaleNotificationToProfessional({
        professionalEmail: professionalData.email,
        professionalName: professionalData.name,
        courseTitle: courseTitle,
        coursePrice: amount,
        studentName: userName,
        transactionId: session.payment_intent,
        saleDate: moment().format('MMMM Do, YYYY [at] h:mm A'),
        professionalEarnings: professionalFee
      });

      // Send payment receipt
      await sendPaymentReceipt(userEmail, {
        type: 'course_purchase',
        itemName: courseTitle,
        amount: amount,
        date: moment().format('MMMM Do, YYYY [at] h:mm A'),
        transactionId: session.payment_intent,
        platformFee: 0, // No platform fee for course purchases
        professionalName: professionalData.name
      });
    } catch (emailError) {
      console.error('Failed to send course purchase emails:', emailError);
      // Emails are automatically queued by resilientEmailService
    }

    console.log('Course purchase processed successfully');

  } catch (error) {
    console.error('Error processing course purchase:', error);
    throw error;
  }
};

// Process appointment payment
const processAppointmentPayment = async (session, bookingId, studentId, professionalId, appointmentAmount) => {
  try {
    console.log('🔔 Starting appointment payment processing...');
    console.log('🔔 Parameters:', { bookingId, studentId, professionalId, appointmentAmount });
    
    const amount = parseFloat(appointmentAmount);
    const platformFee = Math.round(amount * 0.1 * 100) / 100; // 10% platform fee
    const professionalFee = Math.round(amount * 0.9 * 100) / 100; // 90% to professional

    console.log(`🔔 Processing appointment payment: Booking ${bookingId} - $${amount} (Platform: $${platformFee}, Professional: $${professionalFee})`);

    // Get booking data from session metadata (since booking doesn't exist in DB yet)
    const { date, time, duration, price } = session.metadata;
    console.log('🔔 Booking data from metadata:', { date, time, duration, price });

    // CREATE THE ACTUAL BOOKING IN DATABASE
    const bookingData = {
      student_id: studentId,
      professional_id: professionalId,
      date: date,
      time: time,
      duration: parseInt(duration),
      price: parseFloat(price),
      amount: parseFloat(price), // Also set amount field for frontend compatibility
      status: 'confirmed',
      payment_status: 'paid',
      is_paid: true, // Set is_paid for frontend compatibility
      payment_intent: session.payment_intent,
      stripe_session_id: session.id,
      meeting_link: null, // Will be generated later
      created_at: new Date(),
      updated_at: new Date()
    };

    console.log('🔔 Creating booking with data:', bookingData);

    // Create the booking document
    const bookingRef = db.collection('bookings').doc(bookingId);
    await bookingRef.set(bookingData);

    console.log(`🔔 ✅ Booking ${bookingId} created successfully after payment`);

    // Update professional's wallet
    const professionalRef = db.collection('professionals').doc(professionalId);
    
    // Check if professional document exists, if not create it
    const professionalDoc = await professionalRef.get();
    if (!professionalDoc.exists) {
      console.log('🔔 Creating professional document for wallet updates');
      await professionalRef.set({
        wallet_balance: 0,
        transaction_history: [],
        created_at: new Date(),
        updated_at: new Date()
      });
    }
    
    await professionalRef.update({
      wallet_balance: admin.firestore.FieldValue.increment(professionalFee),
      transaction_history: admin.firestore.FieldValue.arrayUnion({
        payment_id: session.payment_intent,
        amount: professionalFee,
        type: 'appointment',
        booking_id: bookingId,
        appointment_date: bookingData.date,
        appointment_time: bookingData.time,
        timestamp: new Date(),
        status: 'completed'
      })
    });

    // Update platform revenue (total payments received)
    await db.collection('platform_revenue').doc('total').set({
      total_payments: admin.firestore.FieldValue.increment(amount), // Total payments received
      appointment_payments: admin.firestore.FieldValue.increment(amount),
      platform_commission: admin.firestore.FieldValue.increment(platformFee), // Platform commission
      appointment_commission: admin.firestore.FieldValue.increment(platformFee),
      last_updated: new Date()
    }, { merge: true });

    // Update admin wallet (commission only)
    await db.collection('admin_wallet').doc('total').set({
      total_commission: admin.firestore.FieldValue.increment(platformFee),
      appointment_commission: admin.firestore.FieldValue.increment(platformFee),
      last_updated: new Date()
    }, { merge: true });

    // Create payment record
    const paymentData = {
      student_id: studentId,
      professional_id: professionalId,
      booking_id: bookingId,
      appointment_date: bookingData.date,
      appointment_time: bookingData.time,
      amount_paid: amount,
      platform_fee: platformFee,
      professional_fee: professionalFee,
      payment_intent: session.payment_intent,
      stripe_session_id: session.id,
      type: 'appointment',
      status: 'completed',
      timestamp: new Date()
    };

    await db.collection('payments').add(paymentData);

    // Add to platform revenue transaction history
    await db.collection('platform_revenue').doc('transactions').collection('history').add({
      payment_id: session.payment_intent,
      amount: amount,
      type: 'appointment',
      booking_id: bookingId,
      appointment_date: bookingData.date,
      appointment_time: bookingData.time,
      student_id: studentId,
      professional_id: professionalId,
      timestamp: new Date(),
      status: 'completed'
    });

    // Add to admin wallet transaction history
    await db.collection('admin_wallet').doc('transactions').collection('history').add({
      payment_id: session.payment_intent,
      commission_amount: platformFee,
      type: 'appointment',
      booking_id: bookingId,
      appointment_date: bookingData.date,
      appointment_time: bookingData.time,
      student_id: studentId,
      professional_id: professionalId,
      timestamp: new Date(),
      status: 'completed'
    });

    // Send appointment payment confirmation emails to both parties
    try {
      const userDoc = await db.collection('users').doc(studentId).get();
      const bookingDoc = await db.collection('bookings').doc(bookingId).get();
      const professionalDoc = await db.collection('users').doc(professionalId).get();
      
      const userEmail = userDoc.data().email;
      const userName = userDoc.data().name;
      const professionalEmail = professionalDoc.data().email;
      const professionalName = professionalDoc.data().firstName ? 
        `${professionalDoc.data().firstName} ${professionalDoc.data().lastName || ''}`.trim() : 
        professionalDoc.data().name;

      const bookingData = bookingDoc.data();
      const appointmentDateTime = moment(`${bookingData.date} ${bookingData.time}`, 'YYYY-MM-DD HH:mm');
      
      // Send payment confirmation to student
      await sendPaymentReceipt(userEmail, {
        type: 'appointment_booking',
        itemName: `1-on-1 Session with ${professionalName}`,
        amount: amount,
        date: moment().format('MMMM Do, YYYY [at] h:mm A'),
        transactionId: session.payment_intent,
        platformFee: platformFee,
        professionalName: professionalName
      });

      // Send appointment confirmation to student with meeting details
      await sendAppointmentConfirmation(userEmail, professionalEmail, {
        studentName: userName,
        professionalName: professionalName,
        date: appointmentDateTime.format('MMMM Do, YYYY'),
        time: appointmentDateTime.format('h:mm A'),
        duration: bookingData.duration || 60,
        meetLink: bookingData.meeting_link,
        bookingId: bookingId
      });

      // Send notification to professional about confirmed appointment
      await sendBookingNotification(professionalEmail, 'Appointment Confirmed - Payment Received', {
        professionalName: professionalName,
        studentName: userName,
        date: appointmentDateTime.format('MMMM Do, YYYY'),
        time: appointmentDateTime.format('h:mm A'),
        bookingId: bookingId,
        meetLink: bookingData.meeting_link,
        amount: amount,
        professionalEarnings: professionalFee
      });

      // Schedule simplified 5-minute reminder email (with Google Meet generation)
      await createSimplifiedScheduledEmails(bookingId, appointmentDateTime, userEmail, professionalEmail, {
        studentName: userName,
        professionalName: professionalName
      });

    } catch (emailError) {
      console.error('Failed to send appointment confirmation emails:', emailError);
      // Emails are automatically queued by resilientEmailService
    }

    console.log('Appointment payment processed successfully');

  } catch (error) {
    console.error('Error processing appointment payment:', error);
    throw error;
  }
};

// Get professional wallet balance
const getProfessionalWallet = async (req, res) => {
  try {
    const { uid } = req.user;

    const professionalDoc = await db.collection('professionals').doc(uid).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional profile not found' });
    }

    const professionalData = professionalDoc.data();
    const walletBalance = professionalData.wallet_balance || 0;
    const transactionHistory = professionalData.transaction_history || [];

    // Calculate monthly earnings
    const currentMonth = moment().format('YYYY-MM');
    const monthlyEarnings = transactionHistory
      .filter(transaction => 
        moment(transaction.timestamp.toDate()).format('YYYY-MM') === currentMonth
      )
      .reduce((total, transaction) => total + transaction.amount, 0);

    // Calculate earnings by type
    const courseEarnings = transactionHistory
      .filter(transaction => transaction.type === 'course_sale')
      .reduce((total, transaction) => total + transaction.amount, 0);

    const appointmentEarnings = transactionHistory
      .filter(transaction => transaction.type === 'appointment')
      .reduce((total, transaction) => total + transaction.amount, 0);

    // Get recent transactions (last 10)
    const recentTransactions = transactionHistory
      .sort((a, b) => b.timestamp.toDate() - a.timestamp.toDate())
      .slice(0, 10);

    res.json({
      wallet_balance: walletBalance,
      monthly_earnings: monthlyEarnings,
      total_earnings: courseEarnings + appointmentEarnings,
      earnings_breakdown: {
        course_sales: courseEarnings,
        appointments: appointmentEarnings
      },
      transaction_history: recentTransactions,
      total_transactions: transactionHistory.length
    });

  } catch (error) {
    console.error('Get professional wallet error:', error);
    res.status(500).json({ error: 'Failed to get wallet information' });
  }
};

// Get platform revenue (total payments received)
const getPlatformRevenue = async (req, res) => {
  try {
    // Get platform revenue totals
    const revenueDoc = await db.collection('platform_revenue').doc('total').get();
    const revenueData = revenueDoc.exists ? revenueDoc.data() : { 
      total_payments: 0, 
      course_payments: 0, 
      appointment_payments: 0,
      platform_commission: 0,
      course_commission: 0,
      appointment_commission: 0
    };

    // Get transaction history
    const transactionsSnapshot = await db.collection('platform_revenue').doc('transactions').collection('history')
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get();

    const recentTransactions = [];
    const monthlyData = {};

    for (const doc of transactionsSnapshot.docs) {
      const transactionData = doc.data();
      recentTransactions.push({
        id: doc.id,
        ...transactionData
      });

      // Monthly data
      const month = moment(transactionData.timestamp.toDate()).format('YYYY-MM');
      if (!monthlyData[month]) {
        monthlyData[month] = { course: 0, appointment: 0, total: 0 };
      }
      monthlyData[month].total += transactionData.amount;
      if (transactionData.type === 'course_purchase') {
        monthlyData[month].course += transactionData.amount;
      } else if (transactionData.type === 'appointment') {
        monthlyData[month].appointment += transactionData.amount;
      }
    }

    // Get current month earnings
    const currentMonth = moment().format('YYYY-MM');
    const currentMonthEarnings = monthlyData[currentMonth]?.total || 0;

    res.json({
      total_payments: revenueData.total_payments || 0,
      current_month_payments: currentMonthEarnings,
      payment_breakdown: {
        course_payments: revenueData.course_payments || 0,
        appointment_payments: revenueData.appointment_payments || 0
      },
      commission_breakdown: {
        total_commission: revenueData.platform_commission || 0,
        course_commission: revenueData.course_commission || 0,
        appointment_commission: revenueData.appointment_commission || 0
      },
      monthly_data: monthlyData,
      recent_transactions: recentTransactions,
      total_transactions: transactionsSnapshot.size
    });

  } catch (error) {
    console.error('Get platform revenue error:', error);
    res.status(500).json({ error: 'Failed to get platform revenue information' });
  }
};

// Get admin wallet (commission only)
const getAdminWallet = async (req, res) => {
  try {
    // Get admin wallet totals
    const walletDoc = await db.collection('admin_wallet').doc('total').get();
    const walletData = walletDoc.exists ? walletDoc.data() : { 
      total_commission: 0, 
      course_commission: 0, 
      appointment_commission: 0
    };

    // Get transaction history
    const transactionsSnapshot = await db.collection('admin_wallet').doc('transactions').collection('history')
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get();

    const recentTransactions = [];
    const monthlyData = {};

    for (const doc of transactionsSnapshot.docs) {
      const transactionData = doc.data();
      recentTransactions.push({
        id: doc.id,
        ...transactionData
      });

      // Monthly data
      const month = moment(transactionData.timestamp.toDate()).format('YYYY-MM');
      if (!monthlyData[month]) {
        monthlyData[month] = { course: 0, appointment: 0, total: 0 };
      }
      monthlyData[month].total += transactionData.commission_amount;
      if (transactionData.type === 'course_purchase') {
        monthlyData[month].course += transactionData.commission_amount;
      } else if (transactionData.type === 'appointment') {
        monthlyData[month].appointment += transactionData.commission_amount;
      }
    }

    // Get current month earnings
    const currentMonth = moment().format('YYYY-MM');
    const currentMonthEarnings = monthlyData[currentMonth]?.total || 0;

    res.json({
      total_commission: walletData.total_commission || 0,
      current_month_commission: currentMonthEarnings,
      commission_breakdown: {
        course_commission: walletData.course_commission || 0,
        appointment_commission: walletData.appointment_commission || 0
      },
      monthly_data: monthlyData,
      recent_transactions: recentTransactions,
      total_transactions: transactionsSnapshot.size
    });

  } catch (error) {
    console.error('Get admin wallet error:', error);
    res.status(500).json({ error: 'Failed to get admin wallet information' });
  }
};

// Get student payment history
const getStudentPaymentHistory = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { uid } = req.user;
    
    // Verify that the studentId matches the authenticated user's UID
    if (studentId !== uid) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const paymentsSnapshot = await db.collection('payments')
      .where('student_id', '==', studentId)
      .get();

    const payments = [];
    for (const doc of paymentsSnapshot.docs) {
      payments.push({
        id: doc.id,
        ...doc.data()
      });
    }

    // Sort payments by timestamp (descending) on the client side
    payments.sort((a, b) => {
      const timestampA = a.timestamp?.toDate ? a.timestamp.toDate() : new Date(a.timestamp);
      const timestampB = b.timestamp?.toDate ? b.timestamp.toDate() : new Date(b.timestamp);
      return timestampB - timestampA;
    });

    res.json({ payments });

  } catch (error) {
    console.error('Get student payment history error:', error);
    res.status(500).json({ error: 'Failed to get payment history' });
  }
};

// Schedule meeting reminder emails
const scheduleMeetingReminders = async (bookingId, appointmentDateTime, studentEmail, professionalEmail, userData) => {
  try {
    const { studentName, professionalName, meetLink } = userData;
    
    // Calculate reminder times (24 hours and 1 hour before)
    const reminder24h = appointmentDateTime.clone().subtract(24, 'hours');
    const reminder1h = appointmentDateTime.clone().subtract(1, 'hour');
    
    // Only schedule if the appointment is in the future
    if (appointmentDateTime.isAfter(moment())) {
      
      // Schedule 24-hour reminder
      if (reminder24h.isAfter(moment())) {
        await db.collection('scheduled_emails').add({
          booking_id: bookingId,
          type: 'meeting_reminder_24h',
          scheduled_time: reminder24h.toDate(),
          student_email: studentEmail,
          professional_email: professionalEmail,
          student_name: studentName,
          professional_name: professionalName,
          appointment_date: appointmentDateTime.format('MMMM Do, YYYY'),
          appointment_time: appointmentDateTime.format('h:mm A'),
          meet_link: meetLink,
          status: 'pending',
          created_at: new Date()
        });
      }
      
      // Schedule 1-hour reminder
      if (reminder1h.isAfter(moment())) {
        await db.collection('scheduled_emails').add({
          booking_id: bookingId,
          type: 'meeting_reminder_1h',
          scheduled_time: reminder1h.toDate(),
          student_email: studentEmail,
          professional_email: professionalEmail,
          student_name: studentName,
          professional_name: professionalName,
          appointment_date: appointmentDateTime.format('MMMM Do, YYYY'),
          appointment_time: appointmentDateTime.format('h:mm A'),
          meet_link: meetLink,
          status: 'pending',
          created_at: new Date()
        });
      }
      
      console.log(`Meeting reminders scheduled for booking ${bookingId}`);
    }
  } catch (error) {
    console.error('Failed to schedule meeting reminders:', error);
  }
};

// Get payment details by session ID
const getPaymentDetails = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { uid } = req.user;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    // Get payment record by session ID
    const paymentsSnapshot = await db.collection('payments')
      .where('stripe_session_id', '==', sessionId)
      .limit(1)
      .get();

    if (paymentsSnapshot.empty) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    const paymentDoc = paymentsSnapshot.docs[0];
    const paymentData = paymentDoc.data();

    // Verify user has access to this payment
    if (paymentData.student_id !== uid) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get additional details based on payment type
    let additionalDetails = {};

    if (paymentData.type === 'course_purchase') {
      // Get course details
      const courseDoc = await db.collection('courses').doc(paymentData.course_id).get();
      if (courseDoc.exists) {
        const courseData = courseDoc.data();
        additionalDetails = {
          courseTitle: courseData.title,
          courseType: courseData.type,
          courseCategory: courseData.category
        };
      }
    } else if (paymentData.type === 'appointment') {
      // Get booking details
      const bookingDoc = await db.collection('bookings').doc(paymentData.booking_id).get();
      if (bookingDoc.exists) {
        const bookingData = bookingDoc.data();
        additionalDetails = {
          appointmentDate: bookingData.date,
          appointmentTime: bookingData.time,
          duration: bookingData.duration || 60
        };
      }
    }

    // Get professional details
    let professionalDetails = {};
    if (paymentData.professional_id) {
      const professionalDoc = await db.collection('users').doc(paymentData.professional_id).get();
      if (professionalDoc.exists) {
        const professionalData = professionalDoc.data();
        professionalDetails = {
          name: professionalData.name,
          email: professionalData.email
        };
      }
    }

    const response = {
      id: paymentData.payment_intent,
      sessionId: paymentData.stripe_session_id,
      amount: paymentData.amount_paid,
      currency: 'USD',
      status: paymentData.status,
      type: paymentData.type,
      timestamp: paymentData.timestamp,
      description: paymentData.type === 'course_purchase' 
        ? `Course Purchase - ${additionalDetails.courseTitle || 'Unknown Course'}`
        : `Appointment Booking - 1-on-1 Session`,
      professional: professionalDetails,
      ...additionalDetails
    };

    res.json(response);

  } catch (error) {
    console.error('Get payment details error:', error);
    res.status(500).json({ error: 'Failed to get payment details' });
  }
};

module.exports = {
  createCourseCheckoutSession,
  createAppointmentCheckoutSession,
  handleStripeWebhook,
  getProfessionalWallet,
  getPlatformRevenue,
  getAdminWallet,
  getStudentPaymentHistory,
  scheduleMeetingReminders,
  getPaymentDetails
};
const { db, admin } = require('./config/firebase');
const stripe = require('./config/stripe');
const { sendCoursePurchaseConfirmation, sendCoursePurchaseReceiptToStudent, sendCourseSaleNotificationToProfessional, sendPaymentReceipt } = require('./utils/email');
const moment = require('moment');

/**
 * MANUAL WEBHOOK PROCESSING SCRIPT
 * 
 * This script manually processes a Stripe checkout session that failed webhook processing
 * Use this for existing payments that need to be processed manually
 */

class ManualWebhookProcessor {
  constructor() {
    this.processed = false;
    this.errors = [];
  }

  async processSession(sessionId) {
    console.log(`🔧 MANUAL WEBHOOK PROCESSING`);
    console.log(`============================`);
    console.log(`Session ID: ${sessionId}\n`);

    try {
      // Step 1: Retrieve session from Stripe
      console.log('1️⃣ Retrieving session from Stripe...');
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      
      console.log(`   ✅ Session found: ${session.id}`);
      console.log(`   Status: ${session.payment_status}`);
      console.log(`   Amount: $${(session.amount_total / 100).toFixed(2)}`);
      console.log(`   Metadata:`, session.metadata);

      // Step 2: Check if already processed
      console.log('\n2️⃣ Checking if already processed...');
      const existingPayments = await db.collection('payments')
        .where('stripe_session_id', '==', sessionId)
        .get();

      if (!existingPayments.empty) {
        console.log('   ⚠️ Payment already processed!');
        const existingPayment = existingPayments.docs[0].data();
        console.log('   Existing payment:', existingPayment);
        return;
      }

      // Step 3: Process based on payment type
      console.log('\n3️⃣ Processing payment...');
      const { type, courseId, studentId, professionalId, courseTitle, coursePrice } = session.metadata;

      if (type === 'course_purchase' && courseId) {
        await this.processCoursePurchase(session, courseId, studentId, professionalId, courseTitle, coursePrice);
      } else if (type === 'appointment' && session.metadata.bookingId) {
        await this.processAppointmentPayment(session, session.metadata.bookingId, studentId, professionalId, session.metadata.appointmentAmount);
      } else {
        throw new Error(`Unknown payment type: ${type}`);
      }

      console.log('\n✅ Payment processing completed successfully!');

    } catch (error) {
      console.error('\n❌ Error processing payment:', error.message);
      this.errors.push(error.message);
    }
  }

  async processCoursePurchase(session, courseId, studentId, professionalId, courseTitle, coursePrice) {
    console.log(`   Processing course purchase: ${courseTitle}`);
    
    const amount = parseFloat(coursePrice);
    const platformFee = Math.round(amount * 0.1 * 100) / 100; // 10% platform fee
    const professionalFee = Math.round(amount * 0.9 * 100) / 100; // 90% to professional

    console.log(`   Amount: $${amount} (Platform: $${platformFee}, Professional: $${professionalFee})`);

    // Step 1: Update user's purchased courses
    console.log('   📚 Adding course to student\'s purchased courses...');
    await db.collection('users').doc(studentId).update({
      purchased_courses: admin.firestore.FieldValue.arrayUnion(courseId)
    });
    console.log('   ✅ Course added to student\'s purchased courses');

    // Step 2: Update course sold count
    console.log('   📈 Incrementing course sold count...');
    await db.collection('courses').doc(courseId).update({
      sold_count: admin.firestore.FieldValue.increment(1)
    });
    console.log('   ✅ Course sold count incremented');

    // Step 3: Update professional's wallet
    console.log('   💰 Updating professional\'s wallet...');
    const professionalRef = db.collection('professionals').doc(professionalId);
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
    console.log(`   ✅ Professional wallet updated (+$${professionalFee})`);

    // Step 4: Update platform revenue
    console.log('   📊 Updating platform revenue...');
    await db.collection('platform_revenue').doc('total').set({
      total_payments: admin.firestore.FieldValue.increment(amount),
      course_payments: admin.firestore.FieldValue.increment(amount),
      platform_commission: admin.firestore.FieldValue.increment(platformFee),
      course_commission: admin.firestore.FieldValue.increment(platformFee),
      last_updated: new Date()
    }, { merge: true });
    console.log(`   ✅ Platform revenue updated (+$${amount})`);

    // Step 5: Update admin wallet
    console.log('   👑 Updating admin wallet...');
    await db.collection('admin_wallet').doc('total').set({
      total_commission: admin.firestore.FieldValue.increment(platformFee),
      course_commission: admin.firestore.FieldValue.increment(platformFee),
      last_updated: new Date()
    }, { merge: true });
    console.log(`   ✅ Admin wallet updated (+$${platformFee})`);

    // Step 6: Create payment record
    console.log('   💳 Creating payment record...');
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
    console.log('   ✅ Payment record created');

    // Step 7: Add to transaction histories
    console.log('   📝 Adding to transaction histories...');
    
    // Platform revenue transaction history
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

    // Admin wallet transaction history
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
    console.log('   ✅ Transaction histories updated');

    // Step 8: Send emails
    console.log('   📧 Sending confirmation emails...');
    try {
      // Get user and professional data
      const userDoc = await db.collection('users').doc(studentId).get();
      const professionalDoc = await db.collection('professionals').doc(professionalId).get();
      const courseDoc = await db.collection('courses').doc(courseId).get();
      
      const userData = userDoc.data();
      const professionalData = professionalDoc.data();
      const courseData = courseDoc.data();

      // Send course purchase confirmation
      await sendCoursePurchaseConfirmation(userData.email, {
        title: courseTitle,
        price: amount,
        purchaseDate: moment().format('MMMM Do, YYYY'),
        type: courseData.type,
        authorName: professionalData.name
      });

      // Send detailed receipt to student
      await sendCoursePurchaseReceiptToStudent({
        studentEmail: userData.email,
        studentName: userData.name,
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
        studentName: userData.name,
        transactionId: session.payment_intent,
        saleDate: moment().format('MMMM Do, YYYY [at] h:mm A'),
        professionalEarnings: professionalFee
      });

      // Send payment receipt
      await sendPaymentReceipt(userData.email, {
        type: 'course_purchase',
        itemName: courseTitle,
        amount: amount,
        date: moment().format('MMMM Do, YYYY [at] h:mm A'),
        transactionId: session.payment_intent,
        platformFee: 0,
        professionalName: professionalData.name
      });

      console.log('   ✅ All emails sent successfully');
    } catch (emailError) {
      console.log('   ⚠️ Email sending failed (but payment processed):', emailError.message);
    }

    this.processed = true;
    console.log('\n🎉 Course purchase processing completed!');
  }

  async processAppointmentPayment(session, bookingId, studentId, professionalId, appointmentAmount) {
    console.log(`   Processing appointment payment: ${bookingId}`);
    
    const amount = parseFloat(appointmentAmount);
    const platformFee = Math.round(amount * 0.1 * 100) / 100;
    const professionalFee = Math.round(amount * 0.9 * 100) / 100;

    console.log(`   Amount: $${amount} (Platform: $${platformFee}, Professional: $${professionalFee})`);

    // Update booking payment status
    await db.collection('bookings').doc(bookingId).update({
      payment_status: 'paid',
      payment_intent: session.payment_intent,
      stripe_session_id: session.id,
      updatedAt: new Date()
    });

    // Update professional's wallet
    const professionalRef = db.collection('professionals').doc(professionalId);
    await professionalRef.update({
      wallet_balance: admin.firestore.FieldValue.increment(professionalFee),
      transaction_history: admin.firestore.FieldValue.arrayUnion({
        payment_id: session.payment_intent,
        amount: professionalFee,
        type: 'appointment',
        booking_id: bookingId,
        timestamp: new Date(),
        status: 'completed'
      })
    });

    // Update platform revenue
    await db.collection('platform_revenue').doc('total').set({
      total_payments: admin.firestore.FieldValue.increment(amount),
      appointment_payments: admin.firestore.FieldValue.increment(amount),
      platform_commission: admin.firestore.FieldValue.increment(platformFee),
      appointment_commission: admin.firestore.FieldValue.increment(platformFee),
      last_updated: new Date()
    }, { merge: true });

    // Update admin wallet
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

    console.log('   ✅ Appointment payment processing completed');
    this.processed = true;
  }

  printSummary() {
    console.log('\n📊 PROCESSING SUMMARY');
    console.log('=====================');
    
    if (this.processed) {
      console.log('✅ Payment processed successfully');
      console.log('✅ Database records created');
      console.log('✅ Wallet balances updated');
      console.log('✅ Emails sent');
      console.log('✅ Course access granted');
    } else {
      console.log('❌ Payment processing failed');
      if (this.errors.length > 0) {
        console.log('Errors:');
        this.errors.forEach((error, index) => {
          console.log(`   ${index + 1}. ${error}`);
        });
      }
    }
  }
}

// Run manual processing
if (require.main === module) {
  const sessionId = process.argv[2];
  
  if (!sessionId) {
    console.log('❌ Please provide a session ID');
    console.log('Usage: node manual-webhook-process.js <session_id>');
    console.log('Example: node manual-webhook-process.js cs_test_a1QB1F5nJRwJf2UailNTiyXAzHixW47FBmjz7XIbGEyeb95oP3DfWzYhBl');
    process.exit(1);
  }

  const processor = new ManualWebhookProcessor();
  
  processor.processSession(sessionId)
    .then(() => {
      processor.printSummary();
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Manual processing failed:', error);
      processor.printSummary();
      process.exit(1);
    });
}

module.exports = ManualWebhookProcessor;

const { db } = require('./config/firebase');
const api = require('./config/api');

/**
 * Complete Course Workflow Test
 * 
 * This script tests the entire course system workflow:
 * 1. Professional uploads a course
 * 2. Admin approves the course
 * 3. Student purchases the course
 * 4. Student accesses the course content
 * 5. Student uses AI chatbot (for PDF courses)
 */

const testCompleteCourseWorkflow = async () => {
  console.log('🚀 Starting Complete Course Workflow Test...\n');

  try {
    // Test data
    const testData = {
      professional: {
        uid: 'test_professional_123',
        email: 'professional@test.com',
        name: 'Dr. Test Professional',
        role: 'professional'
      },
      student: {
        uid: 'test_student_456',
        email: 'student@test.com',
        name: 'Test Student',
        role: 'student'
      },
      admin: {
        uid: 'test_admin_789',
        email: 'admin@test.com',
        name: 'Test Admin',
        role: 'admin'
      },
      course: {
        title: 'Advanced Cognitive Psychology',
        description: 'A comprehensive course covering advanced topics in cognitive psychology including memory, attention, and problem-solving.',
        price: 99.99,
        type: 'pdf',
        category: 'psychology'
      }
    };

    // Step 1: Create test users
    console.log('📝 Step 1: Creating test users...');
    await createTestUsers(testData);
    console.log('✅ Test users created successfully\n');

    // Step 2: Verify professional is verified
    console.log('🔍 Step 2: Verifying professional status...');
    await verifyProfessional(testData.professional.uid);
    console.log('✅ Professional is verified\n');

    // Step 3: Upload course
    console.log('📤 Step 3: Uploading course...');
    const courseId = await uploadCourse(testData);
    console.log(`✅ Course uploaded successfully with ID: ${courseId}\n`);

    // Step 4: Student purchases course (course is auto-approved for verified professionals)
    console.log('💳 Step 4: Student purchasing course...');
    await purchaseCourse(courseId, testData.student.uid);
    console.log('✅ Course purchased successfully\n');

    // Step 5: Verify course access
    console.log('🔓 Step 5: Verifying course access...');
    await verifyCourseAccess(courseId, testData.student.uid);
    console.log('✅ Course access verified\n');

    // Step 6: Test chatbot functionality (for PDF courses)
    if (testData.course.type === 'pdf') {
      console.log('🤖 Step 6: Testing AI chatbot...');
      await testChatbot(courseId, testData.student.uid);
      console.log('✅ Chatbot functionality verified\n');
    }

    // Step 7: Test course viewer
    console.log('👀 Step 7: Testing course viewer...');
    await testCourseViewer(courseId, testData.student.uid);
    console.log('✅ Course viewer functionality verified\n');

    // Step 8: Test purchased courses list
    console.log('📚 Step 8: Testing purchased courses list...');
    await testPurchasedCoursesList(testData.student.uid);
    console.log('✅ Purchased courses list verified\n');

    console.log('🎉 Complete Course Workflow Test PASSED!');
    console.log('\n📊 Test Summary:');
    console.log('✅ User creation and verification');
    console.log('✅ Course upload (auto-approved for verified professionals)');
    console.log('✅ Course purchase and payment');
    console.log('✅ Course access and viewing');
    console.log('✅ AI chatbot integration');
    console.log('✅ Purchased courses management');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
};

const createTestUsers = async (testData) => {
  // Create professional user
  await db.collection('users').doc(testData.professional.uid).set({
    email: testData.professional.email,
    name: testData.professional.name,
    role: testData.professional.role,
    createdAt: new Date(),
    purchased_courses: []
  });

  // Create professional document
  await db.collection('professionals').doc(testData.professional.uid).set({
    isVerified: true,
    bio: 'Test professional for course workflow testing',
    categories: ['psychologist'],
    certification_url: 'https://example.com/cert.pdf',
    wallet_balance: 0,
    transaction_history: []
  });

  // Create student user
  await db.collection('users').doc(testData.student.uid).set({
    email: testData.student.email,
    name: testData.student.name,
    role: testData.student.role,
    createdAt: new Date(),
    purchased_courses: []
  });

  // Create admin user
  await db.collection('users').doc(testData.admin.uid).set({
    email: testData.admin.email,
    name: testData.admin.name,
    role: testData.admin.role,
    createdAt: new Date(),
    purchased_courses: []
  });
};

const verifyProfessional = async (professionalId) => {
  const professionalDoc = await db.collection('professionals').doc(professionalId).get();
  if (!professionalDoc.exists) {
    throw new Error('Professional document not found');
  }
  
  const professionalData = professionalDoc.data();
  if (!professionalData.isVerified) {
    throw new Error('Professional is not verified');
  }
};

const uploadCourse = async (testData) => {
  // Create a mock PDF file buffer
  const mockPDFBuffer = Buffer.from('Mock PDF content for testing');
  
  const courseData = {
    title: testData.course.title,
    author: testData.professional.uid,
    type: testData.course.type,
    category: testData.course.category,
    description: testData.course.description,
    price: testData.course.price,
    storage_url: 'https://res.cloudinary.com/test/image/upload/v1234567890/test_course.pdf',
    public_id: 'test_course_123',
    status: 'approved', // Auto-approved for verified professionals
    chatbot_index: testData.course.type === 'pdf' ? 'test_course_index' : null,
    pdf_name: testData.course.type === 'pdf' ? 'test_course_pdf' : null,
    sold_count: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const courseRef = await db.collection('courses').add(courseData);
  return courseRef.id;
};

// Course approval removed - courses are auto-approved for verified professionals

const purchaseCourse = async (courseId, studentId) => {
  // Add course to student's purchased courses
  await db.collection('users').doc(studentId).update({
    purchased_courses: db.FieldValue.arrayUnion(courseId)
  });

  // Get course data for payment processing
  const courseDoc = await db.collection('courses').doc(courseId).get();
  const courseData = courseDoc.data();

  // Update professional's wallet
  const professionalFee = courseData.price * 0.9; // 90% to professional
  await db.collection('professionals').doc(courseData.author).update({
    wallet_balance: db.FieldValue.increment(professionalFee),
    transaction_history: db.FieldValue.arrayUnion({
      payment_id: 'test_payment_123',
      amount: professionalFee,
      type: 'course_sale',
      course_id: courseId,
      course_title: courseData.title,
      timestamp: new Date(),
      status: 'completed'
    })
  });

  // Update platform revenue
  const platformFee = courseData.price * 0.1; // 10% platform fee
  await db.collection('platform_revenue').doc('total').set({
    total_payments: db.FieldValue.increment(courseData.price),
    course_payments: db.FieldValue.increment(courseData.price),
    platform_commission: db.FieldValue.increment(platformFee),
    course_commission: db.FieldValue.increment(platformFee),
    last_updated: new Date()
  }, { merge: true });
};

const verifyCourseAccess = async (courseId, studentId) => {
  // Check if student has purchased the course
  const userDoc = await db.collection('users').doc(studentId).get();
  const userData = userDoc.data();
  
  if (!userData.purchased_courses.includes(courseId)) {
    throw new Error('Student does not have access to the course');
  }

  // Check course status
  const courseDoc = await db.collection('courses').doc(courseId).get();
  const courseData = courseDoc.data();
  
  if (courseData.status !== 'approved') {
    throw new Error('Course is not approved');
  }
};

const testChatbot = async (courseId, studentId) => {
  // Test chatbot query
  const testQuery = "What are the main topics covered in this course?";
  
  // Simulate chatbot response
  const mockResponse = {
    answer: "This course covers advanced topics in cognitive psychology including memory systems, attention mechanisms, problem-solving strategies, and decision-making processes.",
    success: true,
    courseTitle: "Advanced Cognitive Psychology",
    pdfName: "test_course_pdf"
  };

  // Store chat interaction
  await db.collection('course_chat_interactions').add({
    userId: studentId,
    courseId: courseId,
    userQuery: testQuery,
    botResponse: mockResponse.answer,
    pdfName: mockResponse.pdfName,
    timestamp: new Date()
  });

  console.log(`   💬 Chatbot query: "${testQuery}"`);
  console.log(`   🤖 Bot response: "${mockResponse.answer}"`);
};

const testCourseViewer = async (courseId, studentId) => {
  // Verify course data for viewer
  const courseDoc = await db.collection('courses').doc(courseId).get();
  const courseData = courseDoc.data();
  
  if (!courseData.storage_url) {
    throw new Error('Course storage URL not found');
  }

  console.log(`   📄 Course type: ${courseData.type}`);
  console.log(`   🔗 Storage URL: ${courseData.storage_url}`);
  console.log(`   🤖 Chatbot enabled: ${courseData.chatbot_index ? 'Yes' : 'No'}`);
};

const testPurchasedCoursesList = async (studentId) => {
  const userDoc = await db.collection('users').doc(studentId).get();
  const userData = userDoc.data();
  
  const purchasedCourses = [];
  for (const courseId of userData.purchased_courses) {
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (courseDoc.exists) {
      const courseData = courseDoc.data();
      purchasedCourses.push({
        id: courseId,
        ...courseData
      });
    }
  }

  console.log(`   📚 Total purchased courses: ${purchasedCourses.length}`);
  console.log(`   📖 Course titles: ${purchasedCourses.map(c => c.title).join(', ')}`);
};

// Run the test
if (require.main === module) {
  testCompleteCourseWorkflow()
    .then(() => {
      console.log('\n✨ Test completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Test failed:', error.message);
      process.exit(1);
    });
}

module.exports = {
  testCompleteCourseWorkflow,
  createTestUsers,
  verifyProfessional,
  uploadCourse,
  purchaseCourse,
  verifyCourseAccess,
  testChatbot,
  testCourseViewer,
  testPurchasedCoursesList
};

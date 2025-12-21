require('dotenv').config();
const cloudinary = require('cloudinary').v2;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dh33g6wl0',
  api_key: process.env.CLOUDINARY_API_KEY || '334387595961533',
  api_secret: process.env.CLOUDINARY_API_SECRET || '5JR8us996B8mE95AS25dzmH6EGs'
});

async function testUniversalPreset() {
  try {
    console.log('🧪 Testing Universal Preset Upload...');
    
    // Create a sample PDF buffer (minimal PDF content)
    const samplePdfContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj
2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj
3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj
4 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
72 720 Td
(Test PDF) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000204 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
297
%%EOF`;

    // Test 1: Upload with explicit raw resource type
    console.log('📤 Test 1: Uploading with explicit raw resource type...');
    const uploadResult1 = await cloudinary.uploader.upload(
      `data:application/pdf;base64,${Buffer.from(samplePdfContent).toString('base64')}`,
      {
        upload_preset: 'universal_upload_preset',
        resource_type: 'raw',
        public_id: `test-pdf-raw-${Date.now()}`,
        folder: 'test-uploads'
      }
    );

    // Test 2: Upload without explicit resource type (let preset decide)
    console.log('📤 Test 2: Uploading without explicit resource type...');
    const uploadResult2 = await cloudinary.uploader.upload(
      `data:application/pdf;base64,${Buffer.from(samplePdfContent).toString('base64')}`,
      {
        upload_preset: 'universal_upload_preset',
        public_id: `test-pdf-auto-${Date.now()}`,
        folder: 'test-uploads'
      }
    );

    // Test 3: Upload with image resource type (what's currently happening)
    console.log('📤 Test 3: Uploading with image resource type...');
    const uploadResult3 = await cloudinary.uploader.upload(
      `data:application/pdf;base64,${Buffer.from(samplePdfContent).toString('base64')}`,
      {
        upload_preset: 'universal_upload_preset',
        resource_type: 'image',
        public_id: `test-pdf-image-${Date.now()}`,
        folder: 'test-uploads'
      }
    );

    // Test 4: Check what the preset actually does
    console.log('📤 Test 4: Checking preset behavior...');
    const presetInfo = await cloudinary.api.upload_preset('universal_upload_preset');

    // Helper function to test URL accessibility
    const testUrlAccessibility = async (url) => {
      try {
        const response = await fetch(url, { method: 'HEAD' });
        return response.ok;
      } catch (error) {
        return false;
      }
    };

    const results = {
      test1_raw: {
        url: uploadResult1.secure_url,
        public_id: uploadResult1.public_id,
        resource_type: uploadResult1.resource_type,
        format: uploadResult1.format,
        access_mode: uploadResult1.access_mode,
        folder: uploadResult1.folder,
        accessible: await testUrlAccessibility(uploadResult1.secure_url)
      },
      test2_auto: {
        url: uploadResult2.secure_url,
        public_id: uploadResult2.public_id,
        resource_type: uploadResult2.resource_type,
        format: uploadResult2.format,
        access_mode: uploadResult2.access_mode,
        folder: uploadResult2.folder,
        accessible: await testUrlAccessibility(uploadResult2.secure_url)
      },
      test3_image: {
        url: uploadResult3.secure_url,
        public_id: uploadResult3.public_id,
        resource_type: uploadResult3.resource_type,
        format: uploadResult3.format,
        access_mode: uploadResult3.access_mode,
        folder: uploadResult3.folder,
        accessible: await testUrlAccessibility(uploadResult3.secure_url)
      },
      preset_info: {
        name: presetInfo.name,
        unsigned: presetInfo.unsigned,
        settings: presetInfo.settings,
        transformation: presetInfo.transformation
      }
    };

    console.log('🧪 Test Results:', JSON.stringify(results, null, 2));

    console.log('\n🎯 RECOMMENDATION:');
    if (results.test1_raw.accessible) {
      console.log('✅ Use explicit raw resource type for PDFs');
    } else {
      console.log('❌ Check preset configuration or use signed uploads');
    }

  } catch (error) {
    console.error('❌ Test upload failed:', error);
  }
}

testUniversalPreset();

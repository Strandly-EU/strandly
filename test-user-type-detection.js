#!/usr/bin/env node

function testUserTypeDetection() {
  console.log('🔍 Testing user type detection logic...');
  
  const testCases = [
    {
      email: 'collinsvictor1010+stylist5@gmail.com',
      first_name: 'Koech',
      last_name: 'Studios',
      expected: 'stylist'
    },
    {
      email: 'client@example.com',
      first_name: 'John',
      last_name: 'Doe',
      expected: 'client'
    },
    {
      email: 'stylist@example.com',
      first_name: 'Jane',
      last_name: 'Smith',
      expected: 'stylist'
    }
  ];
  
  testCases.forEach((testCase, index) => {
    console.log(`\n📋 Test case ${index + 1}:`);
    console.log(`  Email: ${testCase.email}`);
    console.log(`  Name: ${testCase.first_name} ${testCase.last_name}`);
    
    // Simulate the webhook logic
    const emailLower = testCase.email.toLowerCase();
    const firstNameLower = (testCase.first_name || '').toLowerCase();
    const lastNameLower = (testCase.last_name || '').toLowerCase();
    
    let userType = 'client'; // Default
    if (emailLower.includes('stylist') || 
        firstNameLower.includes('stylist') || 
        lastNameLower.includes('stylist')) {
      userType = 'stylist';
    }
    
    console.log(`  Detected: ${userType}`);
    console.log(`  Expected: ${testCase.expected}`);
    console.log(`  Result: ${userType === testCase.expected ? '✅ PASS' : '❌ FAIL'}`);
    
    // Debug the individual checks
    console.log(`  Email contains 'stylist': ${emailLower.includes('stylist')}`);
    console.log(`  First name contains 'stylist': ${firstNameLower.includes('stylist')}`);
    console.log(`  Last name contains 'stylist': ${lastNameLower.includes('stylist')}`);
  });
}

testUserTypeDetection();

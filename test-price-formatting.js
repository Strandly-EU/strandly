#!/usr/bin/env node

/**
 * Test Price Formatting
 * Verifies that price formatting handles both string and number inputs correctly
 */

// Test the formatPrice function logic
function formatPrice(price, currency, isFrom) {
  const prefix = isFrom ? 'From ' : '';
  // Convert price to number and handle invalid values
  let numericPrice;
  if (price === null || price === undefined) {
    numericPrice = 0;
  } else if (typeof price === 'string') {
    numericPrice = parseFloat(price);
  } else {
    numericPrice = price;
  }
  const validPrice = isNaN(numericPrice) ? 0 : numericPrice;
  return `${prefix}${currency}${validPrice.toFixed(2)}`;
}

console.log('🧪 Testing price formatting...\n');

// Test cases
const testCases = [
  { price: 100, currency: '€', isFrom: false, expected: '€100.00' },
  { price: '100', currency: '€', isFrom: false, expected: '€100.00' },
  { price: '100.50', currency: '€', isFrom: true, expected: 'From €100.50' },
  { price: 0, currency: '€', isFrom: false, expected: '€0.00' },
  { price: 'invalid', currency: '€', isFrom: false, expected: '€0.00' },
  { price: null, currency: '€', isFrom: false, expected: '€0.00' },
  { price: undefined, currency: '€', isFrom: false, expected: '€0.00' },
  { price: '60.00', currency: '€', isFrom: false, expected: '€60.00' },
];

testCases.forEach((testCase, index) => {
  const result = formatPrice(testCase.price, testCase.currency, testCase.isFrom);
  const passed = result === testCase.expected;
  
  console.log(`Test ${index + 1}: ${passed ? '✅' : '❌'}`);
  console.log(`  Input: price=${JSON.stringify(testCase.price)}, currency="${testCase.currency}", isFrom=${testCase.isFrom}`);
  console.log(`  Expected: "${testCase.expected}"`);
  console.log(`  Got: "${result}"`);
  console.log('');
});

console.log('🎉 Price formatting test completed!');

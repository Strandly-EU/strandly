#!/usr/bin/env node

/**
 * Simple Sync Test Runner
 * Basic test to verify sync system components
 */

import dotenv from 'dotenv';

dotenv.config({ path: './.env.local' });

class SimpleSyncTester {
  constructor() {
    this.testResults = [];
    this.startTime = Date.now();
  }

  async runAllTests() {
    console.log('🚀 SIMPLE SYNC TEST SUITE');
    console.log('=========================\n');
    
    try {
      // Test 1: Environment Configuration
      await this.testEnvironmentConfig();
      
      // Test 2: File System Check
      await this.testFileSystem();
      
      // Test 3: Basic Connectivity
      await this.testBasicConnectivity();
      
      // Test 4: Component Availability
      await this.testComponentAvailability();
      
      // Print results
      this.printResults();
      
    } catch (error) {
      console.error('❌ Simple test suite failed:', error);
      process.exit(1);
    }
  }

  async testEnvironmentConfig() {
    console.log('🔄 Testing Environment Configuration...');
    
    try {
      const requiredEnvVars = [
        'VITE_DIRECTUS_URL',
        'CLERK_WEBHOOK_SECRET'
      ];
      
      const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
      
      if (missingVars.length === 0) {
        this.recordTest('Environment Configuration', true, null);
        console.log('  ✅ All required environment variables configured');
      } else {
        this.recordTest('Environment Configuration', false, `Missing: ${missingVars.join(', ')}`);
        console.log(`  ❌ Missing environment variables: ${missingVars.join(', ')}`);
      }
      
    } catch (error) {
      this.recordTest('Environment Configuration', false, error.message);
    }
  }

  async testFileSystem() {
    console.log('🔄 Testing File System...');
    
    try {
      const requiredFiles = [
        'src/lib/clerk-directus-sync.ts',
        'src/lib/sync-error-handler.ts',
        'api/enhanced-clerk-webhook.js',
        'src/components/admin/SyncMonitoringDashboard.tsx'
      ];
      
      const fs = await import('fs');
      const path = await import('path');
      
      const missingFiles = requiredFiles.filter(filePath => {
        try {
          return !fs.existsSync(path.resolve(filePath));
        } catch {
          return true;
        }
      });
      
      if (missingFiles.length === 0) {
        this.recordTest('File System', true, null);
        console.log('  ✅ All required files present');
      } else {
        this.recordTest('File System', false, `Missing: ${missingFiles.join(', ')}`);
        console.log(`  ❌ Missing files: ${missingFiles.join(', ')}`);
      }
      
    } catch (error) {
      this.recordTest('File System', false, error.message);
    }
  }

  async testBasicConnectivity() {
    console.log('🔄 Testing Basic Connectivity...');
    
    try {
      const directusUrl = process.env.VITE_DIRECTUS_URL || 'http://localhost:8055';
      
      // Test basic HTTP connectivity
      const response = await fetch(`${directusUrl}/server/ping`, {
        method: 'GET',
        timeout: 5000
      });
      
      if (response.ok) {
        this.recordTest('Basic Connectivity', true, null);
        console.log('  ✅ Directus server accessible');
      } else {
        this.recordTest('Basic Connectivity', false, `HTTP ${response.status}`);
        console.log(`  ❌ Directus server returned ${response.status}`);
      }
      
    } catch (error) {
      this.recordTest('Basic Connectivity', false, error.message);
      console.log(`  ❌ Connectivity test failed: ${error.message}`);
    }
  }

  async testComponentAvailability() {
    console.log('🔄 Testing Component Availability...');
    
    try {
      // Check if TypeScript files can be imported
      const fs = await import('fs');
      const path = await import('path');
      
      const componentFiles = [
        'src/lib/clerk-directus-sync.ts',
        'src/lib/sync-error-handler.ts'
      ];
      
      let allAvailable = true;
      const issues = [];
      
      for (const file of componentFiles) {
        try {
          if (fs.existsSync(path.resolve(file))) {
            console.log(`  ✅ ${file} available`);
          } else {
            allAvailable = false;
            issues.push(`${file} not found`);
          }
        } catch (error) {
          allAvailable = false;
          issues.push(`${file} error: ${error.message}`);
        }
      }
      
      if (allAvailable) {
        this.recordTest('Component Availability', true, null);
        console.log('  ✅ All sync components available');
      } else {
        this.recordTest('Component Availability', false, issues.join(', '));
        console.log(`  ❌ Component issues: ${issues.join(', ')}`);
      }
      
    } catch (error) {
      this.recordTest('Component Availability', false, error.message);
    }
  }

  recordTest(testName, success, error) {
    this.testResults.push({
      name: testName,
      success,
      error: error || null
    });
    
    const status = success ? '✅' : '❌';
    console.log(`  ${status} ${testName}`);
    if (error) {
      console.log(`    Error: ${error}`);
    }
  }

  printResults() {
    const endTime = Date.now();
    const totalDuration = endTime - this.startTime;
    
    console.log('\n📊 SIMPLE SYNC TEST RESULTS');
    console.log('============================');
    
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests} ✅`);
    console.log(`Failed: ${failedTests} ❌`);
    console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
    console.log(`Total Duration: ${(totalDuration / 1000).toFixed(2)}s`);
    
    if (failedTests > 0) {
      console.log('\n❌ FAILED TESTS:');
      this.testResults
        .filter(r => !r.success)
        .forEach(r => {
          console.log(`  - ${r.name}: ${r.error || 'Unknown error'}`);
        });
    }
    
    console.log('\n🎯 SIMPLE SYNC SYSTEM STATUS:');
    if (passedTests === totalTests) {
      console.log('🟢 ALL BASIC SYSTEMS OPERATIONAL');
      console.log('✅ Environment configured correctly');
      console.log('✅ Required files present');
      console.log('✅ Basic connectivity working');
      console.log('✅ Sync components available');
    } else {
      console.log('🟡 SOME BASIC ISSUES DETECTED');
      console.log('⚠️ Please review failed tests and fix issues');
    }
    
    console.log('\n🚀 BASIC SYNC SYSTEM READY FOR TESTING!');
  }
}

// Run simple test suite
async function main() {
  const tester = new SimpleSyncTester();
  await tester.runAllTests();
}

// Run if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { SimpleSyncTester };

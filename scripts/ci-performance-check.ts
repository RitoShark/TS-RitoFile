#!/usr/bin/env node
/**
 * CI Performance Check Script
 * 
 * Runs performance regression tests and fails the build if:
 * - Performance degrades by >10%
 * - Memory usage increases by >20%
 * 
 * Usage:
 *   npm run ci:performance
 *   node scripts/ci-performance-check.js
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

interface TestResult {
  success: boolean;
  numFailedTests: number;
  numPassedTests: number;
  numTotalTests: number;
  testResults: Array<{
    name: string;
    status: 'passed' | 'failed';
    failureMessages: string[];
  }>;
}

/**
 * Run Jest tests and capture results
 */
function runPerformanceTests(): TestResult {
  console.log('Running performance regression tests...\n');
  
  try {
    // Run performance regression tests
    const output = execSync(
      'npm test -- --testPathPattern=performance-regression --json --verbose',
      {
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe']
      }
    );
    
    // Parse JSON output
    const result = JSON.parse(output);
    
    return {
      success: result.success,
      numFailedTests: result.numFailedTests,
      numPassedTests: result.numPassedTests,
      numTotalTests: result.numTotalTests,
      testResults: result.testResults.map((tr: any) => ({
        name: tr.name,
        status: tr.status,
        failureMessages: tr.failureMessages || []
      }))
    };
  } catch (error: any) {
    // Jest exits with non-zero code on test failures
    // Try to parse the output anyway
    if (error.stdout) {
      try {
        const result = JSON.parse(error.stdout);
        return {
          success: false,
          numFailedTests: result.numFailedTests,
          numPassedTests: result.numPassedTests,
          numTotalTests: result.numTotalTests,
          testResults: result.testResults.map((tr: any) => ({
            name: tr.name,
            status: tr.status,
            failureMessages: tr.failureMessages || []
          }))
        };
      } catch {
        // Could not parse output
      }
    }
    
    console.error('Failed to run performance tests:', error.message);
    return {
      success: false,
      numFailedTests: 1,
      numPassedTests: 0,
      numTotalTests: 1,
      testResults: [{
        name: 'Performance Tests',
        status: 'failed',
        failureMessages: [error.message]
      }]
    };
  }
}

/**
 * Print test results summary
 */
function printSummary(result: TestResult): void {
  console.log('\n' + '='.repeat(60));
  console.log('Performance Regression Test Results');
  console.log('='.repeat(60));
  
  console.log(`\nTotal Tests:  ${result.numTotalTests}`);
  console.log(`Passed:       ${result.numPassedTests}`);
  console.log(`Failed:       ${result.numFailedTests}`);
  
  if (result.numFailedTests > 0) {
    console.log('\n❌ FAILED TESTS:');
    console.log('-'.repeat(60));
    
    for (const test of result.testResults) {
      if (test.status === 'failed') {
        console.log(`\n${test.name}`);
        for (const message of test.failureMessages) {
          console.log(message);
        }
      }
    }
  }
  
  console.log('\n' + '='.repeat(60));
  
  if (result.success) {
    console.log('✓ All performance tests passed!');
  } else {
    console.log('✗ Performance regression detected!');
    console.log('\nPerformance has degraded beyond acceptable thresholds.');
    console.log('Please review the failed tests and optimize the code.');
  }
  
  console.log('='.repeat(60) + '\n');
}

/**
 * Save results to file for CI artifacts
 */
function saveResults(result: TestResult): void {
  const outputDir = path.join(__dirname, '../test-results');
  
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  const outputPath = path.join(outputDir, 'performance-results.json');
  
  fs.writeFileSync(
    outputPath,
    JSON.stringify({
      timestamp: new Date().toISOString(),
      ...result
    }, null, 2)
  );
  
  console.log(`Results saved to: ${outputPath}`);
}

/**
 * Main execution
 */
function main(): void {
  console.log('CI Performance Check');
  console.log('='.repeat(60));
  console.log('Checking for performance regressions...\n');
  
  // Run tests
  const result = runPerformanceTests();
  
  // Print summary
  printSummary(result);
  
  // Save results
  saveResults(result);
  
  // Exit with appropriate code
  if (result.success) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { runPerformanceTests, printSummary, saveResults };

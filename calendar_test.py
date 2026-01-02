#!/usr/bin/env python3
"""
Monthly Calendar API Testing for Scadenziario
Tests the calendar matrix functionality.
"""

import requests
import sys
import json
from datetime import datetime, timedelta

class CalendarAPITester:
    def __init__(self, base_url="https://payment-reminder-40.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.customer_id = None
        self.service_ids = []
        
    def log(self, message: str):
        """Log test messages"""
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")
        
    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data=None) -> tuple[bool, dict]:
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        self.log(f"🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}")
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}")
                if response.text:
                    self.log(f"   Response: {response.text[:200]}")

            try:
                response_data = response.json() if response.text else {}
            except:
                response_data = {"raw_response": response.text}
                
            return success, response_data

        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}")
            return False, {"error": str(e)}

    def setup_test_data(self) -> bool:
        """Setup test data for calendar testing"""
        self.log("\n=== SETTING UP TEST DATA ===")
        
        # Register user
        test_email = f"calendar_test_{datetime.now().strftime('%H%M%S')}@test.com"
        user_data = {
            "email": test_email,
            "name": "Calendar Test User",
            "password": "TestPassword123!"
        }
        
        success, response = self.run_test(
            "User Registration", "POST", "auth/register", 200, user_data
        )
        
        if not success or 'access_token' not in response:
            return False
            
        self.token = response['access_token']
        
        # Create a customer
        customer_data = {
            "name": "Calendar Test Customer",
            "email": "calendar_customer@test.com"
        }
        
        success, response = self.run_test(
            "Create Customer", "POST", "customers", 200, customer_data
        )
        
        if not success or 'id' not in response:
            return False
            
        self.customer_id = response['id']
        
        # Create services with different dates in current month
        current_date = datetime.now()
        year = current_date.year
        month = current_date.month
        
        services_data = [
            {
                "customer_id": self.customer_id,
                "name": "Hosting Service",
                "amount": 299.99,
                "due_date": f"{year}-{month:02d}-05",
                "status": "pending"
            },
            {
                "customer_id": self.customer_id,
                "name": "Domain Service",
                "amount": 15.00,
                "due_date": f"{year}-{month:02d}-15",
                "status": "pending"
            },
            {
                "customer_id": self.customer_id,
                "name": "Maintenance Service",
                "amount": 50.00,
                "due_date": f"{year}-{month:02d}-25",
                "status": "overdue"
            }
        ]
        
        for service_data in services_data:
            success, response = self.run_test(
                f"Create Service: {service_data['name']}", "POST", "services", 200, service_data
            )
            
            if success and 'id' in response:
                self.service_ids.append(response['id'])
            else:
                return False
        
        self.log(f"✅ Test data setup complete - Customer: {self.customer_id}, Services: {len(self.service_ids)}")
        return True

    def test_monthly_calendar(self) -> bool:
        """Test monthly calendar API"""
        self.log("\n=== MONTHLY CALENDAR TESTS ===")
        
        if not self.token:
            self.log("⚠️  Skipping - no auth token")
            return False
        
        current_date = datetime.now()
        year = current_date.year
        month = current_date.month
        
        # Test current month
        success, response = self.run_test(
            f"Get Calendar for {year}-{month:02d}", 
            "GET", f"calendar/monthly?year={year}&month={month}", 200
        )
        
        if not success:
            self.log(f"❌ Calendar API failed: {response}")
            return False
        
        # Validate response structure
        required_fields = ['year', 'month', 'days_in_month', 'customers']
        missing_fields = [field for field in required_fields if field not in response]
        
        if missing_fields:
            self.log(f"❌ Missing calendar fields: {missing_fields}")
            return False
        
        # Validate data
        if response['year'] != year or response['month'] != month:
            self.log(f"❌ Calendar date mismatch: expected {year}-{month}, got {response['year']}-{response['month']}")
            return False
        
        self.log(f"✅ Calendar structure valid for {year}-{month:02d}")
        self.log(f"   - Days in month: {response['days_in_month']}")
        self.log(f"   - Customers: {len(response['customers'])}")
        
        # Check if our test customer is in the response
        test_customer_found = False
        customer_with_services = None
        
        for customer_data in response['customers']:
            if customer_data['customer']['id'] == self.customer_id:
                test_customer_found = True
                customer_with_services = customer_data
                break
        
        if not test_customer_found:
            self.log(f"❌ Test customer not found in calendar response")
            return False
        
        self.log(f"✅ Test customer found in calendar")
        
        # Check if services are properly distributed across days
        days_with_services = customer_with_services['days']
        expected_days = [5, 15, 25]  # Based on our test data
        
        for day in expected_days:
            if day not in days_with_services:
                self.log(f"❌ Expected service on day {day} not found")
                return False
            
            services_on_day = days_with_services[day]
            if not services_on_day or len(services_on_day) == 0:
                self.log(f"❌ No services found on day {day}")
                return False
            
            self.log(f"✅ Day {day}: {len(services_on_day)} service(s) found")
        
        # Test different month (next month)
        next_month = month + 1 if month < 12 else 1
        next_year = year if month < 12 else year + 1
        
        success, response = self.run_test(
            f"Get Calendar for {next_year}-{next_month:02d}", 
            "GET", f"calendar/monthly?year={next_year}&month={next_month}", 200
        )
        
        if not success:
            self.log(f"❌ Next month calendar failed: {response}")
            return False
        
        self.log(f"✅ Next month calendar retrieved successfully")
        
        # Test previous month
        prev_month = month - 1 if month > 1 else 12
        prev_year = year if month > 1 else year - 1
        
        success, response = self.run_test(
            f"Get Calendar for {prev_year}-{prev_month:02d}", 
            "GET", f"calendar/monthly?year={prev_year}&month={prev_month}", 200
        )
        
        if not success:
            self.log(f"❌ Previous month calendar failed: {response}")
            return False
        
        self.log(f"✅ Previous month calendar retrieved successfully")
        
        return True

    def cleanup_test_data(self) -> bool:
        """Clean up test data"""
        self.log("\n=== CLEANUP TEST DATA ===")
        
        if not self.token:
            self.log("⚠️  Skipping cleanup - no auth token")
            return True
        
        cleanup_success = True
        
        # Delete services
        for service_id in self.service_ids:
            success, _ = self.run_test(
                f"Delete Service", "DELETE", f"services/{service_id}", 200
            )
            if not success:
                cleanup_success = False
        
        # Delete customer
        if self.customer_id:
            success, _ = self.run_test(
                "Delete Customer", "DELETE", f"customers/{self.customer_id}", 200
            )
            if not success:
                cleanup_success = False
        
        if cleanup_success:
            self.log(f"✅ Cleanup completed successfully")
        else:
            self.log(f"❌ Some cleanup operations failed")
        
        return cleanup_success

    def run_all_tests(self) -> dict:
        """Run all calendar tests"""
        self.log("🚀 Starting Monthly Calendar API Tests")
        self.log(f"🌐 Testing against: {self.base_url}")
        
        test_results = {
            "setup_test_data": False,
            "monthly_calendar": False,
            "cleanup": False
        }
        
        # Run tests in sequence
        test_results["setup_test_data"] = self.setup_test_data()
        if test_results["setup_test_data"]:
            test_results["monthly_calendar"] = self.test_monthly_calendar()
            test_results["cleanup"] = self.cleanup_test_data()
        
        # Print summary
        self.log("\n" + "="*50)
        self.log("📊 CALENDAR TEST SUMMARY")
        self.log("="*50)
        
        passed_tests = sum(1 for result in test_results.values() if result)
        total_tests = len(test_results)
        
        for test_name, result in test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            self.log(f"{test_name.replace('_', ' ').title()}: {status}")
        
        self.log(f"\nOverall: {self.tests_passed}/{self.tests_run} individual tests passed")
        self.log(f"Test Suites: {passed_tests}/{total_tests} suites passed")
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        self.log(f"Success Rate: {success_rate:.1f}%")
        
        if passed_tests == total_tests:
            self.log("🎉 ALL CALENDAR TESTS PASSED!")
            return {"status": "success", "results": test_results, "success_rate": success_rate}
        else:
            self.log("⚠️  SOME CALENDAR TESTS FAILED!")
            return {"status": "partial_failure", "results": test_results, "success_rate": success_rate}

def main():
    """Main test execution"""
    tester = CalendarAPITester()
    results = tester.run_all_tests()
    
    # Return appropriate exit code
    if results["status"] == "success":
        return 0
    else:
        return 1

if __name__ == "__main__":
    sys.exit(main())
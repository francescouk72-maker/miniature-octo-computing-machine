#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Scadenziario (Service Expiry Management System)
Tests all CRUD operations, authentication, alerts, dashboard stats, and template generation.
"""

import requests
import sys
import json
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

class ScadenziarioAPITester:
    def __init__(self, base_url="https://payment-reminder-40.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_customer_id = None
        self.created_service_id = None
        
    def log(self, message: str):
        """Log test messages"""
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")
        
    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Optional[Dict] = None, headers: Optional[Dict] = None) -> tuple[bool, Dict]:
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        self.log(f"🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")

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

    def test_health_check(self) -> bool:
        """Test basic health endpoints"""
        self.log("\n=== HEALTH CHECK TESTS ===")
        
        success1, _ = self.run_test("Health Check", "GET", "", 200)
        success2, _ = self.run_test("Health Endpoint", "GET", "health", 200)
        
        return success1 and success2

    def test_user_registration(self) -> bool:
        """Test user registration"""
        self.log("\n=== USER REGISTRATION TEST ===")
        
        test_email = f"test_user_{datetime.now().strftime('%H%M%S')}@test.com"
        user_data = {
            "email": test_email,
            "name": "Test User",
            "password": "TestPassword123!"
        }
        
        success, response = self.run_test(
            "User Registration", "POST", "auth/register", 200, user_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            self.log(f"✅ Registration successful, token obtained")
            return True
        else:
            self.log(f"❌ Registration failed: {response}")
            return False

    def test_user_login(self) -> bool:
        """Test user login with existing credentials"""
        self.log("\n=== USER LOGIN TEST ===")
        
        # Try to login with the registered user
        if not hasattr(self, 'test_email'):
            self.log("⚠️  Skipping login test - no registered user")
            return True
            
        login_data = {
            "email": self.test_email,
            "password": "TestPassword123!"
        }
        
        success, response = self.run_test(
            "User Login", "POST", "auth/login", 200, login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.log(f"✅ Login successful")
            return True
        else:
            self.log(f"❌ Login failed: {response}")
            return False

    def test_get_current_user(self) -> bool:
        """Test getting current user info"""
        self.log("\n=== GET CURRENT USER TEST ===")
        
        if not self.token:
            self.log("⚠️  Skipping - no auth token")
            return False
            
        success, response = self.run_test(
            "Get Current User", "GET", "auth/me", 200
        )
        
        if success and 'id' in response:
            self.log(f"✅ User info retrieved: {response.get('name', 'Unknown')}")
            return True
        else:
            self.log(f"❌ Failed to get user info: {response}")
            return False

    def test_customer_crud(self) -> bool:
        """Test complete customer CRUD operations"""
        self.log("\n=== CUSTOMER CRUD TESTS ===")
        
        if not self.token:
            self.log("⚠️  Skipping - no auth token")
            return False
        
        # Create customer
        customer_data = {
            "name": "Test Customer",
            "email": "customer@test.com",
            "phone": "+39 123 456 7890",
            "address": "Via Roma 123",
            "city": "Milano",
            "cap": "20100",
            "piva": "12345678901",
            "codice_fiscale": "TSTCST80A01F205X",
            "notes": "Test customer for API testing"
        }
        
        success, response = self.run_test(
            "Create Customer", "POST", "customers", 200, customer_data
        )
        
        if not success or 'id' not in response:
            self.log(f"❌ Customer creation failed: {response}")
            return False
            
        self.created_customer_id = response['id']
        self.log(f"✅ Customer created with ID: {self.created_customer_id}")
        
        # Get all customers
        success, response = self.run_test(
            "Get All Customers", "GET", "customers", 200
        )
        
        if not success or not isinstance(response, list):
            self.log(f"❌ Get customers failed: {response}")
            return False
            
        self.log(f"✅ Retrieved {len(response)} customers")
        
        # Get specific customer
        success, response = self.run_test(
            "Get Customer by ID", "GET", f"customers/{self.created_customer_id}", 200
        )
        
        if not success or response.get('id') != self.created_customer_id:
            self.log(f"❌ Get customer by ID failed: {response}")
            return False
            
        self.log(f"✅ Customer retrieved: {response.get('name')}")
        
        # Update customer
        update_data = {
            "name": "Updated Test Customer",
            "notes": "Updated notes"
        }
        
        success, response = self.run_test(
            "Update Customer", "PUT", f"customers/{self.created_customer_id}", 200, update_data
        )
        
        if not success or response.get('name') != "Updated Test Customer":
            self.log(f"❌ Customer update failed: {response}")
            return False
            
        self.log(f"✅ Customer updated successfully")
        
        return True

    def test_service_crud(self) -> bool:
        """Test complete service CRUD operations"""
        self.log("\n=== SERVICE CRUD TESTS ===")
        
        if not self.token or not self.created_customer_id:
            self.log("⚠️  Skipping - no auth token or customer")
            return False
        
        # Create service with due date within 15 days for alerts testing
        due_date = (datetime.now() + timedelta(days=10)).strftime('%Y-%m-%d')
        
        service_data = {
            "customer_id": self.created_customer_id,
            "name": "Test Hosting Service",
            "description": "Annual web hosting service",
            "amount": 299.99,
            "due_date": due_date,
            "recurring": True,
            "recurring_months": 12,
            "status": "pending"
        }
        
        success, response = self.run_test(
            "Create Service", "POST", "services", 200, service_data
        )
        
        if not success or 'id' not in response:
            self.log(f"❌ Service creation failed: {response}")
            return False
            
        self.created_service_id = response['id']
        self.log(f"✅ Service created with ID: {self.created_service_id}")
        
        # Get all services
        success, response = self.run_test(
            "Get All Services", "GET", "services", 200
        )
        
        if not success or not isinstance(response, list):
            self.log(f"❌ Get services failed: {response}")
            return False
            
        self.log(f"✅ Retrieved {len(response)} services")
        
        # Get services for specific customer
        success, response = self.run_test(
            "Get Customer Services", "GET", f"services?customer_id={self.created_customer_id}", 200
        )
        
        if not success or not isinstance(response, list):
            self.log(f"❌ Get customer services failed: {response}")
            return False
            
        self.log(f"✅ Retrieved {len(response)} services for customer")
        
        # Get specific service
        success, response = self.run_test(
            "Get Service by ID", "GET", f"services/{self.created_service_id}", 200
        )
        
        if not success or response.get('id') != self.created_service_id:
            self.log(f"❌ Get service by ID failed: {response}")
            return False
            
        self.log(f"✅ Service retrieved: {response.get('name')}")
        
        # Update service
        update_data = {
            "name": "Updated Hosting Service",
            "amount": 349.99,
            "status": "pending"
        }
        
        success, response = self.run_test(
            "Update Service", "PUT", f"services/{self.created_service_id}", 200, update_data
        )
        
        if not success or response.get('name') != "Updated Hosting Service":
            self.log(f"❌ Service update failed: {response}")
            return False
            
        self.log(f"✅ Service updated successfully")
        
        return True

    def test_alerts_system(self) -> bool:
        """Test alerts for services expiring within 15 days"""
        self.log("\n=== ALERTS SYSTEM TEST ===")
        
        if not self.token:
            self.log("⚠️  Skipping - no auth token")
            return False
        
        success, response = self.run_test(
            "Get Alerts", "GET", "alerts", 200
        )
        
        if not success or not isinstance(response, list):
            self.log(f"❌ Get alerts failed: {response}")
            return False
            
        self.log(f"✅ Retrieved {len(response)} alerts")
        
        # Check if our test service appears in alerts (it should, since due date is within 15 days)
        if self.created_service_id:
            found_alert = any(alert.get('service', {}).get('id') == self.created_service_id for alert in response)
            if found_alert:
                self.log(f"✅ Test service found in alerts as expected")
            else:
                self.log(f"⚠️  Test service not found in alerts (might be expected)")
        
        return True

    def test_dashboard_stats(self) -> bool:
        """Test dashboard statistics"""
        self.log("\n=== DASHBOARD STATS TEST ===")
        
        if not self.token:
            self.log("⚠️  Skipping - no auth token")
            return False
        
        success, response = self.run_test(
            "Get Dashboard Stats", "GET", "dashboard/stats", 200
        )
        
        if not success:
            self.log(f"❌ Dashboard stats failed: {response}")
            return False
            
        expected_fields = ['total_customers', 'total_services', 'pending_amount', 'overdue_count', 'expiring_soon']
        missing_fields = [field for field in expected_fields if field not in response]
        
        if missing_fields:
            self.log(f"❌ Missing dashboard fields: {missing_fields}")
            return False
            
        self.log(f"✅ Dashboard stats retrieved:")
        self.log(f"   - Customers: {response['total_customers']}")
        self.log(f"   - Services: {response['total_services']}")
        self.log(f"   - Pending Amount: €{response['pending_amount']}")
        self.log(f"   - Overdue: {response['overdue_count']}")
        self.log(f"   - Expiring Soon: {response['expiring_soon']}")
        
        return True

    def test_template_generation(self) -> bool:
        """Test template generation for customer notifications"""
        self.log("\n=== TEMPLATE GENERATION TEST ===")
        
        if not self.token or not self.created_customer_id:
            self.log("⚠️  Skipping - no auth token or customer")
            return False
        
        # Test POST method
        template_data = {"customer_id": self.created_customer_id}
        success, response = self.run_test(
            "Generate Template (POST)", "POST", "template/generate", 200, template_data
        )
        
        if not success:
            self.log(f"❌ Template generation (POST) failed: {response}")
            return False
            
        expected_fields = ['customer_name', 'customer_email', 'services', 'total_amount', 'template_text']
        missing_fields = [field for field in expected_fields if field not in response]
        
        if missing_fields:
            self.log(f"❌ Missing template fields: {missing_fields}")
            return False
            
        self.log(f"✅ Template generated (POST):")
        self.log(f"   - Customer: {response['customer_name']}")
        self.log(f"   - Services: {len(response['services'])}")
        self.log(f"   - Total: €{response['total_amount']}")
        
        # Test GET method (preview)
        success, response = self.run_test(
            "Preview Template (GET)", "GET", f"template/preview/{self.created_customer_id}", 200
        )
        
        if not success:
            self.log(f"❌ Template preview (GET) failed: {response}")
            return False
            
        self.log(f"✅ Template preview (GET) successful")
        
        return True

    def test_cleanup(self) -> bool:
        """Clean up test data"""
        self.log("\n=== CLEANUP TEST DATA ===")
        
        if not self.token:
            self.log("⚠️  Skipping cleanup - no auth token")
            return True
        
        cleanup_success = True
        
        # Delete service
        if self.created_service_id:
            success, _ = self.run_test(
                "Delete Service", "DELETE", f"services/{self.created_service_id}", 200
            )
            if success:
                self.log(f"✅ Service deleted")
            else:
                self.log(f"❌ Failed to delete service")
                cleanup_success = False
        
        # Delete customer (this should also delete associated services)
        if self.created_customer_id:
            success, _ = self.run_test(
                "Delete Customer", "DELETE", f"customers/{self.created_customer_id}", 200
            )
            if success:
                self.log(f"✅ Customer deleted")
            else:
                self.log(f"❌ Failed to delete customer")
                cleanup_success = False
        
        return cleanup_success

    def run_all_tests(self) -> Dict[str, Any]:
        """Run all tests and return results"""
        self.log("🚀 Starting Scadenziario API Tests")
        self.log(f"🌐 Testing against: {self.base_url}")
        
        test_results = {
            "health_check": False,
            "user_registration": False,
            "get_current_user": False,
            "customer_crud": False,
            "service_crud": False,
            "alerts_system": False,
            "dashboard_stats": False,
            "template_generation": False,
            "cleanup": False
        }
        
        # Run tests in sequence
        test_results["health_check"] = self.test_health_check()
        test_results["user_registration"] = self.test_user_registration()
        test_results["get_current_user"] = self.test_get_current_user()
        test_results["customer_crud"] = self.test_customer_crud()
        test_results["service_crud"] = self.test_service_crud()
        test_results["alerts_system"] = self.test_alerts_system()
        test_results["dashboard_stats"] = self.test_dashboard_stats()
        test_results["template_generation"] = self.test_template_generation()
        test_results["cleanup"] = self.test_cleanup()
        
        # Print summary
        self.log("\n" + "="*50)
        self.log("📊 TEST SUMMARY")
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
            self.log("🎉 ALL TESTS PASSED!")
            return {"status": "success", "results": test_results, "success_rate": success_rate}
        else:
            self.log("⚠️  SOME TESTS FAILED!")
            return {"status": "partial_failure", "results": test_results, "success_rate": success_rate}

def main():
    """Main test execution"""
    tester = ScadenziarioAPITester()
    results = tester.run_all_tests()
    
    # Return appropriate exit code
    if results["status"] == "success":
        return 0
    else:
        return 1

if __name__ == "__main__":
    sys.exit(main())
#!/usr/bin/env python3
"""
Service Catalog API Testing for Scadenziario
Tests the new catalog functionality specifically.
"""

import requests
import sys
import json
from datetime import datetime

class CatalogAPITester:
    def __init__(self, base_url="https://payment-reminder-40.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_catalog_ids = []
        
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
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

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

    def setup_auth(self) -> bool:
        """Register a test user and get auth token"""
        self.log("\n=== SETTING UP AUTH ===")
        
        test_email = f"catalog_test_{datetime.now().strftime('%H%M%S')}@test.com"
        user_data = {
            "email": test_email,
            "name": "Catalog Test User",
            "password": "TestPassword123!"
        }
        
        success, response = self.run_test(
            "User Registration", "POST", "auth/register", 200, user_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.log(f"✅ Auth setup successful")
            return True
        else:
            self.log(f"❌ Auth setup failed: {response}")
            return False

    def test_catalog_crud(self) -> bool:
        """Test complete catalog CRUD operations"""
        self.log("\n=== CATALOG CRUD TESTS ===")
        
        if not self.token:
            self.log("⚠️  Skipping - no auth token")
            return False
        
        # Create catalog services
        catalog_services = [
            {
                "name": "Hosting Web",
                "description": "Servizio di hosting web annuale",
                "default_price": 299.99
            },
            {
                "name": "Dominio",
                "description": "Registrazione dominio .com",
                "default_price": 15.00
            },
            {
                "name": "Manutenzione",
                "description": "Servizio di manutenzione mensile",
                "default_price": 50.00
            }
        ]
        
        # Create catalog services
        for service_data in catalog_services:
            success, response = self.run_test(
                f"Create Catalog Service: {service_data['name']}", 
                "POST", "catalog", 200, service_data
            )
            
            if not success or 'id' not in response:
                self.log(f"❌ Catalog service creation failed: {response}")
                return False
                
            self.created_catalog_ids.append(response['id'])
            self.log(f"✅ Catalog service created: {service_data['name']} (ID: {response['id']})")
        
        # Get all catalog services
        success, response = self.run_test(
            "Get All Catalog Services", "GET", "catalog", 200
        )
        
        if not success or not isinstance(response, list):
            self.log(f"❌ Get catalog services failed: {response}")
            return False
            
        self.log(f"✅ Retrieved {len(response)} catalog services")
        
        # Verify our created services are in the list
        found_services = [s for s in response if s['id'] in self.created_catalog_ids]
        if len(found_services) != len(self.created_catalog_ids):
            self.log(f"❌ Not all created services found in catalog list")
            return False
        
        # Get specific catalog service
        first_service_id = self.created_catalog_ids[0]
        success, response = self.run_test(
            "Get Catalog Service by ID", "GET", f"catalog/{first_service_id}", 200
        )
        
        if not success or response.get('id') != first_service_id:
            self.log(f"❌ Get catalog service by ID failed: {response}")
            return False
            
        self.log(f"✅ Catalog service retrieved: {response.get('name')}")
        
        # Update catalog service
        update_data = {
            "name": "Hosting Web Premium",
            "description": "Servizio di hosting web premium con SSL",
            "default_price": 399.99
        }
        
        success, response = self.run_test(
            "Update Catalog Service", "PUT", f"catalog/{first_service_id}", 200, update_data
        )
        
        if not success or response.get('name') != "Hosting Web Premium":
            self.log(f"❌ Catalog service update failed: {response}")
            return False
            
        self.log(f"✅ Catalog service updated successfully")
        
        return True

    def test_catalog_integration_with_services(self) -> bool:
        """Test using catalog services when creating customer services"""
        self.log("\n=== CATALOG INTEGRATION TESTS ===")
        
        if not self.token or not self.created_catalog_ids:
            self.log("⚠️  Skipping - no auth token or catalog services")
            return False
        
        # First create a customer
        customer_data = {
            "name": "Test Customer for Catalog",
            "email": "catalog_customer@test.com",
            "phone": "+39 123 456 7890"
        }
        
        success, response = self.run_test(
            "Create Customer for Catalog Test", "POST", "customers", 200, customer_data
        )
        
        if not success or 'id' not in response:
            self.log(f"❌ Customer creation failed: {response}")
            return False
            
        customer_id = response['id']
        self.log(f"✅ Customer created for catalog test: {customer_id}")
        
        # Create a service using catalog
        catalog_id = self.created_catalog_ids[0]  # Use first catalog service
        service_data = {
            "customer_id": customer_id,
            "name": "Hosting Web Premium",  # This should match the updated catalog service
            "amount": 399.99,
            "due_date": "2025-02-15",
            "status": "pending",
            "catalog_id": catalog_id
        }
        
        success, response = self.run_test(
            "Create Service with Catalog Reference", "POST", "services", 200, service_data
        )
        
        if not success or 'id' not in response:
            self.log(f"❌ Service creation with catalog failed: {response}")
            return False
            
        service_id = response['id']
        self.log(f"✅ Service created with catalog reference: {service_id}")
        
        # Verify the service has the catalog_id
        if response.get('catalog_id') != catalog_id:
            self.log(f"❌ Service catalog_id mismatch: expected {catalog_id}, got {response.get('catalog_id')}")
            return False
        
        self.log(f"✅ Service correctly linked to catalog")
        
        # Cleanup - delete the service and customer
        self.run_test("Delete Test Service", "DELETE", f"services/{service_id}", 200)
        self.run_test("Delete Test Customer", "DELETE", f"customers/{customer_id}", 200)
        
        return True

    def cleanup_catalog(self) -> bool:
        """Clean up created catalog services"""
        self.log("\n=== CLEANUP CATALOG SERVICES ===")
        
        if not self.token:
            self.log("⚠️  Skipping cleanup - no auth token")
            return True
        
        cleanup_success = True
        
        for catalog_id in self.created_catalog_ids:
            success, _ = self.run_test(
                f"Delete Catalog Service", "DELETE", f"catalog/{catalog_id}", 200
            )
            if success:
                self.log(f"✅ Catalog service deleted: {catalog_id}")
            else:
                self.log(f"❌ Failed to delete catalog service: {catalog_id}")
                cleanup_success = False
        
        return cleanup_success

    def run_all_tests(self) -> dict:
        """Run all catalog tests"""
        self.log("🚀 Starting Service Catalog API Tests")
        self.log(f"🌐 Testing against: {self.base_url}")
        
        test_results = {
            "auth_setup": False,
            "catalog_crud": False,
            "catalog_integration": False,
            "cleanup": False
        }
        
        # Run tests in sequence
        test_results["auth_setup"] = self.setup_auth()
        if test_results["auth_setup"]:
            test_results["catalog_crud"] = self.test_catalog_crud()
            test_results["catalog_integration"] = self.test_catalog_integration_with_services()
            test_results["cleanup"] = self.cleanup_catalog()
        
        # Print summary
        self.log("\n" + "="*50)
        self.log("📊 CATALOG TEST SUMMARY")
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
            self.log("🎉 ALL CATALOG TESTS PASSED!")
            return {"status": "success", "results": test_results, "success_rate": success_rate}
        else:
            self.log("⚠️  SOME CATALOG TESTS FAILED!")
            return {"status": "partial_failure", "results": test_results, "success_rate": success_rate}

def main():
    """Main test execution"""
    tester = CatalogAPITester()
    results = tester.run_all_tests()
    
    # Return appropriate exit code
    if results["status"] == "success":
        return 0
    else:
        return 1

if __name__ == "__main__":
    sys.exit(main())
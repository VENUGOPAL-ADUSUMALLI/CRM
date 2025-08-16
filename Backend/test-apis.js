const express = require('express');
const mongoose = require('mongoose');
const UserModel = require('./models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');

// Load environment variables
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Test database connection
const testDBConnection = async () => {
    try {
        const dbURL = process.env.MONGODB_URI || 'mongodb://localhost:27017/crm';
        await mongoose.connect(dbURL);
        console.log('✅ Database connection successful');
        return true;
    } catch (error) {
        console.log('❌ Database connection failed:', error.message);
        return false;
    }
};

// Test user creation
const testUserCreation = async () => {
    try {
        const testUser = {
            name: 'Test User',
            email: 'test@example.com',
            password: await bcrypt.hash('password123', 10)
        };
        
        // Delete existing test user if exists
        await UserModel.deleteOne({ email: testUser.email });
        
        const user = await UserModel.create(testUser);
        console.log('✅ User creation successful');
        return user;
    } catch (error) {
        console.log('❌ User creation failed:', error.message);
        return null;
    }
};

// Test JWT token generation
const testJWT = (user) => {
    try {
        const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';
        const token = jwt.sign(
            { userId: user._id, email: user.email },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        console.log('✅ JWT token generation successful');
        return token;
    } catch (error) {
        console.log('❌ JWT token generation failed:', error.message);
        return null;
    }
};

// Test all routes
const testRoutes = async () => {
    console.log('\n🔍 Testing API Routes...');
    
    // Test user signup
    try {
        const signupResponse = await fetch('http://localhost:3000/api/user/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'API Test User',
                email: 'apitest@example.com',
                password: 'password123',
                confirmPassword: 'password123'
            })
        });
        
        if (signupResponse.ok) {
            console.log('✅ User signup API working');
        } else {
            console.log('❌ User signup API failed');
        }
    } catch (error) {
        console.log('❌ User signup API error:', error.message);
    }
    
    // Test user login
    try {
        const loginResponse = await fetch('http://localhost:3000/api/user/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'apitest@example.com',
                password: 'password123'
            })
        });
        
        if (loginResponse.ok) {
            const data = await loginResponse.json();
            console.log('✅ User login API working');
            
            // Test protected routes with token
            const token = data.token;
            
            // Test profile API
            const profileResponse = await fetch('http://localhost:3000/api/user/profile', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (profileResponse.ok) {
                console.log('✅ User profile API working');
            } else {
                console.log('❌ User profile API failed');
            }
            
            // Test contacts API
            const contactsResponse = await fetch('http://localhost:3000/api/contacts', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (contactsResponse.ok) {
                console.log('✅ Contacts API working');
            } else {
                console.log('❌ Contacts API failed');
            }
            
            // Test tags API
            const tagsResponse = await fetch('http://localhost:3000/api/tags', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (tagsResponse.ok) {
                console.log('✅ Tags API working');
            } else {
                console.log('❌ Tags API failed');
            }
            
            // Test activities API
            const activitiesResponse = await fetch('http://localhost:3000/api/activities', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (activitiesResponse.ok) {
                console.log('✅ Activities API working');
            } else {
                console.log('❌ Activities API failed');
            }
            
            // Test dashboard API
            const dashboardResponse = await fetch('http://localhost:3000/api/dashboard/stats', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (dashboardResponse.ok) {
                console.log('✅ Dashboard API working');
            } else {
                console.log('❌ Dashboard API failed');
            }
            
        } else {
            console.log('❌ User login API failed');
        }
    } catch (error) {
        console.log('❌ User login API error:', error.message);
    }
};

// Main test function
const runTests = async () => {
    console.log('🚀 Starting API Tests...\n');
    
    // Test database connection
    const dbConnected = await testDBConnection();
    if (!dbConnected) {
        console.log('❌ Cannot proceed without database connection');
        process.exit(1);
    }
    
    // Test user creation
    const user = await testUserCreation();
    if (!user) {
        console.log('❌ Cannot proceed without user creation');
        process.exit(1);
    }
    
    // Test JWT
    const token = testJWT(user);
    if (!token) {
        console.log('❌ Cannot proceed without JWT generation');
        process.exit(1);
    }
    
    // Test routes (only if server is running)
    await testRoutes();
    
    console.log('\n✅ All basic tests completed!');
    process.exit(0);
};

// Run tests
runTests().catch(console.error);

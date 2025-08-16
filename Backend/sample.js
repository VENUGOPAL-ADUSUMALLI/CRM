const express = require('express');
const mongoose = require('mongoose');
const UserModel = require('./models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const contactRoutes = require('./routes/contacts');
const dashboardRoutes = require('./routes/dashboard');
const tagRoutes = require('./routes/tags');
const activityRoutes = require('./routes/activities');

// Load environment variables
require('dotenv').config();

const app = express();

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/contacts', contactRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/activities', activityRoutes);

const JWT_SECRET = process.env.JWT_SECRET
const dbURL = process.env.MONGODB_URI;
mongoose.connect(dbURL).then(function(connection){
    console.log("Connection Successfull");
}).catch(err => console.log(err));


const createUser = async function (req,res) {
    try {
        const {email, password, confirmPassword, name} = req.body;
        
        if (!email || !password || !confirmPassword || !name) {
            return res.status(400).json({
                status: "error",
                message: "All fields are required"
            });
        }

        if(password !== confirmPassword){
            return res.status(400).json({
                status: "error",
                message: "Passwords do not match"
            });
        }

        const existingUser = await UserModel.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                status: "error",
                message: "Email already registered"
            });
        }

        const hashed_password = await bcrypt.hash(password, 10)
        const UserDetails = {
            email: email,
            password: hashed_password,
            name: name
        }

        const user = await UserModel.create(UserDetails)
        const token = jwt.sign(
            {userId: user._id, email: user.email},
            JWT_SECRET,
            {expiresIn: '24h'}
        )

        res.status(201).json({
            status: "success",
            message: "User created successfully",
            token: token,
            user: {id: user._id, email: user.email, name: user.name}
        })
    }
    catch(e){
        console.error('Signup error:', e);
        res.status(500).json({
            status: "error",
            message: e.message || "An error occurred during signup"
    });
  }
    
}
const getUser = async function (req,res) {
    try{
        const {email, password} = req.body;
        const user = await UserModel.findOne({ email });
        
        if (!user) {
            return res.status(404).json({
                status: "error",
                message: "User not found,please signup to continue"
            });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (passwordMatch) {
                     const token = jwt.sign(
            { userId: user._id, email: user.email },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        // Log user login activity
        const { logUserLogin } = require('./controllers/activityController');
        await logUserLogin(user._id);
        
        return res.status(200).json({
            status: "success",
            message: user,
            token:token,
            user:{id:user._id,email:user.email,name:user.name}
        });
        } else {
            return res.status(401).json({
                status: "error",
                message: "Invalid password"
            });
        }
    }
    catch(e){
        return res.status(500).json({
            status: "error",
            message: e.message
        });
    }
}

const getUserProfile = async (req, res) => {
    try {
        const userId = req.user.userId;
        const user = await UserModel.findById(userId).select('-password'); 
        
        if (!user) {
            return res.status(404).json({
                status: "error",
                message: "User not found"
            });
        }

        res.status(200).json({
            status: "success",
            user: user
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
};

const updateUserProfile = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { name, email } = req.body;
        
        // Check if email is being changed and if it's already taken
        if (email) {
            const existingUser = await UserModel.findOne({ email, _id: { $ne: userId } });
            if (existingUser) {
                return res.status(400).json({
                    status: "error",
                    message: "Email already in use by another account"
                });
            }
        }

        const updatedUser = await UserModel.findByIdAndUpdate(
            userId,
            { name, email },
            { new: true, runValidators: true }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({
                status: "error",
                message: "User not found"
            });
        }

        res.status(200).json({
            status: "success",
            message: "Profile updated successfully",
            user: updatedUser
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
};

const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
        
        if (!token) {
            return res.status(401).json({
                status: "error",
                message: "Access denied. No token provided."
            });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(403).json({
            status: "error",
            message: "Invalid token."
        });
    }
};

app.post("/api/user/signup", createUser);
app.post("/api/user/login", getUser);
app.get("/api/user/profile", authenticateToken, getUserProfile);
app.put("/api/user/profile", authenticateToken, updateUserProfile);

const port = process.env.PORT || 3000 ;
app.listen(port, function(req,res){
    console.log(`Server is running at this port ${port}`);
})
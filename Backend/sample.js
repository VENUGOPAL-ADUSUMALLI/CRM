import express from 'express'
import mongoose from 'mongoose'
import UserModel from './UserModel.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

const app = express();
const JWT_SECRET = process.env.JWT_SECRET
const dbURL = process.env.MONGODB_URI;
mongoose.connect(dbURL).then(function(connection){
    console.log("Connection Successfull");
}).catch(err => console.log(err));
app.use(express.json());

const createUser = async function (req,res) {
    try{
    const {email,password,confirmPassword,name} = req.body;
    if(password !== confirmPassword){
        return res.status(400).json({
            status: "error",
            message: "Passwords do not match"
        });
    }
    const hashed_password  = await bcrypt.hash(password, 10)
    const UserDetails = {
        email : email,
        password : hashed_password,
        name:name
    }
    const user = await  UserModel.create(UserDetails)
    const token = jwt.sign(
        {userId:user._id,email:user.email},
        JWT_SECRET,
        {expiresIn:'24h'}
    )
    res.status(200).json({
        status: "success",
        message:user,
        token : token,
        user : {id:user._id,email:user.email}
    })
}
  catch(e){
    res.status(500).json({
        status : "error",
        message : e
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
                message: "User not found"
            });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (passwordMatch) {
             const token = jwt.sign(
                { userId: user._id, email: user.email },
                JWT_SECRET,
                { expiresIn: '24h' }
            );
            return res.status(200).json({
                status: "success",
                message: user,
                token:token,
                user:{id:user._id,email:user.email}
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


app.post("/api/user/signup", createUser);
app.post("/api/user/login", getUser)
const port = process.env.PORT || 3000 ;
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
app.listen(port, function(req,res){
    console.log(`Server is running at this port ${port}`);
})
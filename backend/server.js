const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();
 
const app = express();
 
app.use(cors({
     origin: [
        "http://localhost:5173",
        "https://jwt-student-app.vercel.app"
    ]
}));
app.use(express.json());
 
// Demo user store. In a real application, use a database.
let users = [];
let students = [
    { id: 1, name: "Ravi", course: "Java Full Stack" },
    { id: 2, name: "Kiran", course: "ReactJS" },
    { id: 3, name: "Suresh", course: "Angular" }
];
 
async function initializeUser() {
    const hashedPassword = await bcrypt.hash("admin123", 10);
    users.push({
        id: 1,
        username: "admin",
        password: hashedPassword
    });
}
 
// POST /api/login - public login endpoint
// POST /api/students - protected endpoint
app.post("/api/students", verifyToken, (req, res) => {
    const { name, course } = req.body;

    if (!name || !course) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    // Remove extra spaces
    const studentName = name.trim();
    const studentCourse = course.trim();

    // Check for duplicate name and course combination
    const duplicate = students.some(student =>
        student.name.toLowerCase() === studentName.toLowerCase() &&
        student.course.toLowerCase() === studentCourse.toLowerCase()
    );

    if (duplicate) {
        return res.status(409).json({
            message: "Student already exists. Duplicate entries are not allowed."
        });
    }

    // Add new student
    const newStudent = {
        id: Date.now(),
        name: studentName,
        course: studentCourse
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });
}); 
// JWT authentication middleware
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;
 
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token missing."
        });
    }
 
    const token = authHeader.split(" ")[1];
 
    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );
 
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(403).json({
            message: "Invalid or expired token"
        });
    }
}
 
// GET /api/students - protected endpoint
app.get("/api/students", verifyToken, (req, res) => {
    res.json({
        message: "Students retrieved successfully",
        user: req.user.username,
        students: students
    });
});
 
// POST /api/students - protected endpoint
app.post("/api/students", verifyToken, (req, res) => {
    const { name, course } = req.body;
 
    if (!name || !course) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }
 
    const newStudent = {
        id: Date.now(),
        name,
        course
    };
 
    students.push(newStudent);
 
    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });
});
 
// DELETE /api/students/:id - protected endpoint
app.delete("/api/students/:id", verifyToken, (req, res) => {
    const id = Number(req.params.id);
    const initialLength = students.length;
 
    students = students.filter(s => s.id !== id);
 
    if (students.length === initialLength) {
        return res.status(404).json({
            message: "Student not found"
        });
    }
 
    res.json({
        message: "Student deleted successfully"
    });
});
 
const PORT = process.env.PORT || 5000;
 
initializeUser().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});

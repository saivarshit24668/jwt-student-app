
import React, { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = import.meta.env.VITE_API_URL;

function App() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");
    const [message, setMessage] = useState("");

    const [editId, setEditId] = useState(null);

    const [popup, setPopup] = useState({
        open: false,
        title: "",
        text: ""
    });

    // SHOW POPUP
    const showPopup = (title, text) => {
        setPopup({
            open: true,
            title,
            text
        });
    };

    // CLOSE POPUP
    const closePopup = () => {
        setPopup({
            open: false,
            title: "",
            text: ""
        });
    };

    // FETCH STUDENTS
    const fetchStudents = async (jwtToken = token) => {
        try {
            const response = await axios.get(
                `${API}/students`,
                {
                    headers: {
                        Authorization: `Bearer ${jwtToken}`
                    }
                }
            );

            setStudents(response.data.students || []);

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to fetch students"
            );
        }
    };

    // FETCH STUDENTS WHEN TOKEN EXISTS
    useEffect(() => {
        if (token) {
            fetchStudents(token);
        }
    }, [token]);

    // LOGIN
    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(
                `${API}/login`,
                {
                    username,
                    password
                }
            );

            const receivedToken = response.data.token;

            localStorage.setItem("token", receivedToken);
            setToken(receivedToken);
            setMessage("");

            showPopup(
                "Login Successful",
                "Welcome to Student Management!"
            );

        } catch (error) {
            showPopup(
                "Login Failed",
                error.response?.data?.message ||
                "Unable to login. Please try again."
            );
        }
    };

    // ADD OR UPDATE STUDENT
    const addStudent = async (e) => {
        e.preventDefault();

        const normalizedName = name.trim().toLowerCase();
        const normalizedCourse = course.trim().toLowerCase();

        // CHECK DUPLICATE STUDENT
        const alreadyExists = students.some(
            (s) =>
                s.id !== editId &&
                s.name.trim().toLowerCase() === normalizedName &&
                s.course.trim().toLowerCase() === normalizedCourse
        );

        if (alreadyExists) {
            showPopup(
                "Duplicate Record",
                "Student already exists!"
            );
            return;
        }

        try {
            if (editId !== null) {

                // UPDATE EXISTING STUDENT
                await axios.put(
                    `${API}/students/${editId}`,
                    {
                        name: name.trim(),
                        course: course.trim()
                    },
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                showPopup(
                    "Success",
                    "Student updated successfully!"
                );

            } else {

                // ADD NEW STUDENT
                await axios.post(
                    `${API}/students`,
                    {
                        name: name.trim(),
                        course: course.trim()
                    },
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                showPopup(
                    "Success",
                    "Student added successfully!"
                );
            }

            setName("");
            setCourse("");
            setEditId(null);
            setMessage("");

            await fetchStudents();

        } catch (error) {
            const status = error.response?.status;

            const backendMsg =
                error.response?.data?.message || "";

            if (status === 409) {
                showPopup(
                    "Duplicate Record",
                    "Student already exists!"
                );
            } else {
                showPopup(
                    "Error",
                    backendMsg || "Unable to save student"
                );
            }
        }
    };

    // EDIT STUDENT
    const editStudent = (student) => {
        setEditId(student.id);
        setName(student.name);
        setCourse(student.course);

        setMessage("");
    };

    // CANCEL EDIT
    const cancelEdit = () => {
        setEditId(null);
        setName("");
        setCourse("");
    };

    // DELETE STUDENT
    const deleteStudent = async (id) => {
        try {
            await axios.delete(
                `${API}/students/${id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            await fetchStudents();

            showPopup(
                "Success",
                "Student deleted successfully!"
            );

        } catch (error) {
            showPopup(
                "Delete Failed",
                error.response?.data?.message ||
                "Unable to delete student"
            );
        }
    };

    // LOGOUT
    const logout = () => {
        localStorage.removeItem("token");

        setToken("");
        setStudents([]);
        setName("");
        setCourse("");
        setEditId(null);
        setMessage("");

        showPopup(
            "Logout Successful",
            "You have logged out successfully!"
        );
    };

    return (
        <div className="container">

            <h1>Secure Student Management</h1>

            <p className="message">{message}</p>

            {/* CUSTOM POPUP */}
            {popup.open && (
                <div
                    className="modal-backdrop"
                    onClick={closePopup}
                >
                    <div
                        className="modal-card"
                        role="dialog"
                        aria-modal="true"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3>{popup.title}</h3>

                        <p>{popup.text}</p>

                        <button
                            type="button"
                            onClick={closePopup}
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}

            {!token ? (

                // LOGIN FORM
                <form
                    onSubmit={handleLogin}
                    className="login"
                >
                    <h2>User Login</h2>

                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) =>
                            setUsername(e.target.value)
                        }
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) =>
                            setPassword(e.target.value)
                        }
                        required
                    />

                    <button type="submit">
                        Login
                    </button>
                </form>

            ) : (

                // STUDENT DASHBOARD
                <div>

                    <h2>Student Dashboard</h2>

                    <p>JWT Authentication Successful!</p>

                    <button onClick={logout}>
                        Logout
                    </button>

                    <button onClick={() => fetchStudents()}>
                        Get Students
                    </button>

                    {/* ADD / EDIT FORM */}
                    <form
                        onSubmit={addStudent}
                        className="add-form"
                    >

                        <h3>
                            {editId !== null
                                ? "Edit Student"
                                : "Add New Student"}
                        </h3>

                        <input
                            type="text"
                            placeholder="Student Name"
                            value={name}
                            onChange={(e) =>
                                setName(e.target.value)
                            }
                            required
                        />

                        <input
                            type="text"
                            placeholder="Course"
                            value={course}
                            onChange={(e) =>
                                setCourse(e.target.value)
                            }
                            required
                        />

                        <button type="submit">
                            {editId !== null
                                ? "Update Student"
                                : "Add Student"}
                        </button>

                        {editId !== null && (
                            <button
                                type="button"
                                onClick={cancelEdit}
                            >
                                Cancel
                            </button>
                        )}

                    </form>

                    {/* STUDENT LIST */}
                    <h3>Student List</h3>

                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Course</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {students.map((student) => (
                                <tr key={student.id}>

                                    <td>{student.id}</td>

                                    <td>{student.name}</td>

                                    <td>{student.course}</td>

                                    <td>
                                        <button
                                            onClick={() =>
                                                editStudent(student)
                                            }
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() =>
                                                deleteStudent(student.id)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </td>

                                </tr>
                            ))}
                        </tbody>
                    </table>

                </div>
            )}

        </div>
    );
}

export default App;

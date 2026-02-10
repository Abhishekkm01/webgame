import React, { useState } from "react";
import axios from "axios";

const Login = () => {
    const [mobile, setMobile] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(""); // Reset error message before a new attempt
        setIsLoading(true); // Start loading

        try {
            // Check internet connectivity first
            if (!navigator.onLine) {
                throw new Error("You are currently offline. Please check your internet connection.");
            }

            // Define the location (latitude and longitude)
            const location = "12.91004,77.48185";  // Example coordinates
        
            // Define headers, including Authorization (Bearer token)
            const headers = {
                'Content-Type': 'application/json', 
                'location': location
            };
        
            // Make POST request to the login endpoint with the user's credentials and location
            const response = await axios.post("http://65.2.184.124:3020/auth/login", {
                mobile: mobile,  // User's mobile number
                password: password,
                loginFrom:"2",
                deviceId:"ea8662faf5f5a2c45851817c7ee38630"
                  // User's password
                 // Adding location data (latitude,longitude)
            }, {
                headers: headers  // Pass the headers here
            });
        
            // "mobile":"782245872","password":"123456","loginFrom":"2","deviceId":"ea8662faf5f5a2c45851817c7ee38630"
            console.log("Result:", response);
        
            // Check the success value in the response
            if (response.data.success === 1 && response.data.status) {
                // If login is successful, store the token and other relevant data
                console.log("Login successful:", response.data);
                console.log(response.data);
                console.log(response.data.data.playerId);
                localStorage.setItem("token", response.data.token); // Store token in local storage
                localStorage.setItem("playerId", response.data.data.playerId); // Store playerId in local storage
                alert("Login successful!"); // Alert the user that login was successful
              window.location.href = '/home'

        
                // You can redirect to another page or perform other actions here
                // Example: window.location.href = '/home';  // Redirect to the home page
            } else {
                // If the server response indicates failure, set the error message
                setError(response.data.message || "Login failed. Please try again.");
            }
        
            // Check for Location header in the response (used in redirects or other purposes)
            const locationHeader = response.headers['location'];
            if (locationHeader) {
                console.log("Location header:", locationHeader);
                // Handle redirection logic based on the Location header (if necessary)
                // For example, redirecting the user
                window.location.href = locationHeader;
            }
        } catch (err) {
            // Catch any errors that occur during the request (network errors, unexpected issues)
            console.error("Error logging in:", err);
            
            // Improved error handling
            if (err.message === "You are currently offline. Please check your internet connection.") {
                setError(err.message);
            } else if (err.response) {
                // If there is a response from the server (e.g., 4xx or 5xx error)
                setError(`Error: ${err.response.status} - ${err.response.data.message || 'Something went wrong.'}`);
            } else if (err.request || err.code === 'ERR_NETWORK') {
                // If the request was made but no response was received (e.g., network error)
                setError("Unable to reach the server. Please check your internet connection and try again.");
            } else {
                // General error message for other types of issues (e.g., programming error)
                setError("An unexpected error occurred. Please try again later.");
            }
        } finally {
            setIsLoading(false); // End loading regardless of outcome
        }
    };

    return (
        <div style={{ 
            maxWidth: "1000px", 
            margin: "50px auto",
            padding: "30px",
            boxShadow: "0 0 10px rgba(0,0,0,0.1)",
            borderRadius: "8px",
            backgroundColor: "white"
        }}>
            <h2 style={{ 
                textAlign: "center", 
                marginBottom: "30px",
                color: "#333"
            }}>Login</h2>
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: "20px" }}>
                    <label style={{ 
                        display: "block", 
                        marginBottom: "8px",
                        color: "#555",
                        fontSize: "14px"
                    }}>Mobile:</label>
                    <input
                        type="text"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        required
                        style={{ 
                            width: "100%", 
                            padding: "12px",
                            border: "1px solid #ddd",
                            borderRadius: "4px",
                            fontSize: "16px"
                        }}
                    />
                </div>
                <div style={{ marginBottom: "20px" }}>
                    <label style={{ 
                        display: "block", 
                        marginBottom: "8px",
                        color: "#555",
                        fontSize: "14px"
                    }}>Password:</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        style={{ 
                            width: "100%", 
                            padding: "12px",
                            border: "1px solid #ddd",
                            borderRadius: "4px",
                            fontSize: "16px"
                        }}
                    />
                </div>
                {error && <p style={{ 
                    color: "#dc3545", 
                    fontSize: "14px",
                    marginBottom: "20px",
                    textAlign: "center"
                }}>{error}</p>}
                <button 
                    type="submit" 
                    style={{ 
                        width: "100%",
                        padding: "14px",
                        backgroundColor: "#007bff",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        fontSize: "16px",
                        fontWeight: "500",
                        opacity: isLoading ? 0.7 : 1,
                        cursor: isLoading ? "not-allowed" : "pointer",
                        transition: "opacity 0.2s ease"
                    }}
                    disabled={isLoading}
                >
                    {isLoading ? "Logging in..." : "Login"}
                </button>
            </form>
        </div>
    );
};

export default Login;

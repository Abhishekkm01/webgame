import React from "react";
import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";
import Login from "./components/Login";
import Home from "./components/Home";
import GameRoom from "./components/GameRoom";
import RummyGrouping from "./components/RummyGrouping";
const App = () => {
    return (
        <Router>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/home" element={<Home />} />
                <Route path="/game/:roomId" element={<GameRoom />} />
                <Route path="*" element={<Navigate to="/login" />} />
                <Route path="/rummyGrouping" element={<RummyGrouping />} />
            </Routes>
        </Router>
    );
};

export default App;



